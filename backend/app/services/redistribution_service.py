"""
Redistribution engine — identifies deficits, finds nearest surplus donors,
and generates transfer recommendations.
"""
import os
import logging
import uuid
from functools import lru_cache
from pathlib import Path
from typing import List, Dict, Tuple
from datetime import datetime
import pandas as pd
from sqlalchemy.orm import Session
from ..models.schemas import TransferRecommendation
from .inventory_service import get_inventory_dict, get_stock, update_stock
from .model_service import model_service
from ..models.db_models import TransferHistory

log = logging.getLogger(__name__)

ROOT = Path(__file__).resolve().parent.parent.parent.parent  # services/ → app/ → backend/ → Blood_Inventory/
DATA_PATH = Path(os.getenv("DATA_PATH", str(ROOT / "data" / "blood_demand_data.csv")))

# ── Hospital configuration ────────────────────────────────────────────────────
DISTANCES: Dict[Tuple[str, str], float] = {
    ("City General Hospital", "Sunrise Blood Center"): 4.0,
    ("Sunrise Blood Center", "City General Hospital"): 4.0,
    ("Sunrise Blood Center", "Apex Care Hospital"): 6.0,
    ("Apex Care Hospital", "Sunrise Blood Center"): 6.0,
    ("City General Hospital", "Apex Care Hospital"): 9.0,
    ("Apex Care Hospital", "City General Hospital"): 9.0,
}

HOSPITALS = ["City General Hospital", "Sunrise Blood Center", "Apex Care Hospital"]
BLOOD_GROUPS = ["O+", "B+", "A+", "O-"]

# Thresholds
SAFETY_BUFFER = 5          # Minimum units donor must retain above demand and in stock
SURPLUS_THRESHOLD = 5      # Net gap > SURPLUS_THRESHOLD → SURPLUS
DEFICIT_THRESHOLD = 0      # Net gap < 0 → DEFICIT


def classify_status(net_gap: float) -> str:
    if net_gap < DEFICIT_THRESHOLD:
        return "DEFICIT"
    elif net_gap > SURPLUS_THRESHOLD:
        return "SURPLUS"
    else:
        return "HEALTHY"


@lru_cache(maxsize=1)
def _load_historical_avg_last_7_days() -> Dict[Tuple[str, str], float]:
    """
    Load the most recent historical avg_last_7_days per (hospital, blood_group)
    from data/blood_demand_data.csv (read-only).
    """
    if not DATA_PATH.exists():
        log.warning("Demand dataset not found at %s; falling back to stock proxy.", DATA_PATH)
        return {}

    df = pd.read_csv(DATA_PATH, usecols=["date", "hospital_name", "blood_group", "avg_last_7_days"])
    df = df.dropna(subset=["date", "hospital_name", "blood_group", "avg_last_7_days"])
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df = df.dropna(subset=["date"]).sort_values("date")
    latest = df.groupby(["hospital_name", "blood_group"])["avg_last_7_days"].last()
    return {(str(h), str(bg)): round(float(val), 2) for (h, bg), val in latest.items()}


def get_avg_last_7_days(db: Session, hospital_name: str, blood_group: str) -> float:
    """
    Return the latest historical 7-day rolling average daily demand for
    (hospital_name, blood_group) from data/blood_demand_data.csv.
    Falls back to a stock-based estimate only if the pair is absent from the CSV.
    """
    historical = _load_historical_avg_last_7_days()
    if (hospital_name, blood_group) in historical:
        return historical[(hospital_name, blood_group)]

    stock = get_stock(db, hospital_name, blood_group)
    return max(1.0, round(stock / 7, 2))


def predict_demand(
    hospital_name: str,
    blood_group: str,
    avg_last_7: float,
    day_of_week: int | None = None,
) -> float:
    """Call model service. Raises RuntimeError if model not loaded."""
    dow = day_of_week if day_of_week is not None else datetime.utcnow().weekday()
    return model_service.predict(
        hospital_name=hospital_name,
        blood_group=blood_group,
        day_of_week=dow,
        avg_last_7_days=avg_last_7,
    )


def get_distance(h1: str, h2: str) -> float:
    return DISTANCES.get((h1, h2), DISTANCES.get((h2, h1), 999.0))


def generate_recommendations(db: Session) -> List[TransferRecommendation]:
    if not model_service.is_loaded:
        raise RuntimeError(model_service.error_message or "ML model not loaded.")

    inventory = get_inventory_dict(db)
    recommendations: List[TransferRecommendation] = []
    dow = datetime.utcnow().weekday()

    for blood_group in BLOOD_GROUPS:
        gaps: Dict[str, dict] = {}
        for hospital in HOSPITALS:
            stock = inventory.get(hospital, {}).get(blood_group, 0)
            avg7 = get_avg_last_7_days(db, hospital, blood_group)
            predicted = predict_demand(hospital, blood_group, avg7, day_of_week=dow)
            net_gap = stock - predicted
            status = classify_status(net_gap)
            gaps[hospital] = {
                "stock": stock,
                "predicted": predicted,
                "net_gap": net_gap,
                "status": status,
                "avg7": avg7,
            }

        # Process largest deficits first for deterministic allocation
        deficits = sorted(
            [(h, g) for h, g in gaps.items() if g["status"] == "DEFICIT"],
            key=lambda item: item[1]["net_gap"],
        )

        # Track remaining transferable surplus above the 5-unit safety buffer
        # and ensuring donor physical stock never drops below 5 units
        remaining_surplus: Dict[str, int] = {}
        running_donor_stock: Dict[str, int] = {}
        for h, g in gaps.items():
            if g["status"] == "SURPLUS":
                above_buffer = int(g["net_gap"] - SAFETY_BUFFER)
                above_min_stock = g["stock"] - SAFETY_BUFFER
                transferable = min(above_buffer, above_min_stock)
                if transferable > 0:
                    remaining_surplus[h] = transferable
                    running_donor_stock[h] = g["stock"]

        for deficit_hosp, deficit_info in deficits:
            needed = max(1, round(abs(deficit_info["net_gap"])))

            # Find eligible same-blood-group surplus donors sorted by ascending distance
            eligible = []
            for surplus_hosp, available_to_give in remaining_surplus.items():
                if surplus_hosp == deficit_hosp or available_to_give <= 0:
                    continue
                dist = get_distance(deficit_hosp, surplus_hosp)
                eligible.append((dist, surplus_hosp, available_to_give))

            if not eligible:
                continue

            eligible.sort(key=lambda x: (x[0], x[1]))
            dist, donor_hosp, available = eligible[0]

            units = min(needed, available)
            if units <= 0:
                continue

            donor_stock_before = running_donor_stock[donor_hosp]
            remaining_surplus[donor_hosp] -= units
            running_donor_stock[donor_hosp] -= units

            rec = TransferRecommendation(
                id=str(uuid.uuid4()),
                donor_hospital=donor_hosp,
                receiver_hospital=deficit_hosp,
                blood_group=blood_group,
                units_to_transfer=units,
                distance_km=dist,
                donor_current_stock=donor_stock_before,
                receiver_current_stock=deficit_info["stock"],
                predicted_demand=round(deficit_info["predicted"], 2),
                net_gap=round(deficit_info["net_gap"], 2),
            )
            recommendations.append(rec)

    return recommendations


def approve_transfer(
    db: Session,
    donor_hospital: str,
    receiver_hospital: str,
    blood_group: str,
    units_to_transfer: int,
) -> dict:
    """
    Atomically deduct from donor and add to receiver.
    Re-validates stock availability and safety buffer before committing.
    """
    if donor_hospital not in HOSPITALS or receiver_hospital not in HOSPITALS:
        raise ValueError("Invalid donor or receiver hospital.")
    if donor_hospital == receiver_hospital:
        raise ValueError("Donor and receiver hospitals must be different.")
    if blood_group not in BLOOD_GROUPS:
        raise ValueError(f"Unsupported blood group: {blood_group}")
    if units_to_transfer <= 0:
        raise ValueError("Transfer quantity must be positive.")

    # Re-check donor stock (guard against stale recommendations)
    donor_stock = get_stock(db, donor_hospital, blood_group)
    if donor_stock - units_to_transfer < SAFETY_BUFFER:
        raise ValueError(
            f"Transfer rejected: {donor_hospital} only has {donor_stock} units of {blood_group}. "
            f"Cannot transfer {units_to_transfer} and maintain safety buffer of {SAFETY_BUFFER}."
        )

    if model_service.is_loaded:
        avg7 = get_avg_last_7_days(db, donor_hospital, blood_group)
        donor_predicted = predict_demand(donor_hospital, blood_group, avg7)
        donor_net_gap_after = (donor_stock - units_to_transfer) - donor_predicted
        if donor_net_gap_after < SAFETY_BUFFER:
            raise ValueError(
                f"Transfer rejected: {donor_hospital} ({blood_group}) would drop below the "
                f"{SAFETY_BUFFER}-unit safety buffer above predicted 7-day demand "
                f"(predicted={round(donor_predicted, 2)}, stock={donor_stock})."
            )

    receiver_stock = get_stock(db, receiver_hospital, blood_group)
    dist = get_distance(donor_hospital, receiver_hospital)

    try:
        update_stock(db, donor_hospital, blood_group, donor_stock - units_to_transfer, commit=False)
        update_stock(db, receiver_hospital, blood_group, receiver_stock + units_to_transfer, commit=False)

        record = TransferHistory(
            donor_hospital=donor_hospital,
            receiver_hospital=receiver_hospital,
            blood_group=blood_group,
            units_transferred=units_to_transfer,
            distance_km=dist,
            status="completed",
            timestamp=datetime.utcnow(),
            notes=f"Approved via dashboard. Donor had {donor_stock} units before transfer.",
        )
        db.add(record)
        db.commit()
    except Exception:
        db.rollback()
        raise

    return {
        "success": True,
        "donor_hospital": donor_hospital,
        "receiver_hospital": receiver_hospital,
        "blood_group": blood_group,
        "units_transferred": units_to_transfer,
        "donor_new_stock": donor_stock - units_to_transfer,
        "receiver_new_stock": receiver_stock + units_to_transfer,
    }

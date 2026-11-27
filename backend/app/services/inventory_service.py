"""
Inventory service — CRUD operations for blood stock.
"""
import os
import json
import logging
from datetime import datetime
from pathlib import Path
from typing import List, Dict
from sqlalchemy.orm import Session
from ..models.db_models import Inventory, Hospital

log = logging.getLogger(__name__)

ROOT = Path(__file__).resolve().parent.parent.parent.parent  # services/ → app/ → backend/ → Blood_Inventory/
INITIAL_INVENTORY_PATH = Path(os.getenv("INITIAL_INVENTORY_PATH", str(ROOT / "data" / "initial_inventory.json")))

BLOOD_GROUPS = ["O+", "B+", "A+", "O-"]
HOSPITALS = ["City General Hospital", "Sunrise Blood Center", "Apex Care Hospital"]


def seed_inventory(db: Session) -> None:
    """Seed inventory from initial_inventory.json if the table is empty."""
    existing = db.query(Inventory).count()
    if existing > 0:
        log.info("Inventory already seeded (%d records). Skipping.", existing)
        return

    if not INITIAL_INVENTORY_PATH.exists():
        raise FileNotFoundError(f"Initial inventory file not found: {INITIAL_INVENTORY_PATH}")

    with open(INITIAL_INVENTORY_PATH) as f:
        data = json.load(f)

    for entry in data["hospitals"]:
        # Ensure hospital row exists
        hospital = db.query(Hospital).filter_by(name=entry["name"]).first()
        if not hospital:
            hospital = Hospital(name=entry["name"])
            db.add(hospital)

        for bg, units in entry["inventory"].items():
            inv = Inventory(
                hospital_name=entry["name"],
                blood_group=bg,
                available_units=units,
                last_updated=datetime.utcnow(),
            )
            db.add(inv)

    db.commit()
    log.info("Inventory seeded from %s", INITIAL_INVENTORY_PATH)


def get_all_inventory(db: Session) -> List[Inventory]:
    return db.query(Inventory).order_by(Inventory.hospital_name, Inventory.blood_group).all()


def get_inventory_dict(db: Session) -> Dict[str, Dict[str, int]]:
    rows = get_all_inventory(db)
    result: Dict[str, Dict[str, int]] = {}
    for row in rows:
        result.setdefault(row.hospital_name, {})[row.blood_group] = row.available_units
    return result


def get_stock(db: Session, hospital_name: str, blood_group: str) -> int:
    row = (
        db.query(Inventory)
        .filter_by(hospital_name=hospital_name, blood_group=blood_group)
        .first()
    )
    return row.available_units if row else 0


def update_stock(
    db: Session,
    hospital_name: str,
    blood_group: str,
    new_units: int,
    commit: bool = True,
) -> Inventory:
    row = (
        db.query(Inventory)
        .filter_by(hospital_name=hospital_name, blood_group=blood_group)
        .first()
    )
    if not row:
        row = Inventory(
            hospital_name=hospital_name,
            blood_group=blood_group,
            available_units=max(0, new_units),
            last_updated=datetime.utcnow(),
        )
        db.add(row)
    else:
        row.available_units = max(0, new_units)
        row.last_updated = datetime.utcnow()
    if commit:
        db.commit()
        db.refresh(row)
    return row

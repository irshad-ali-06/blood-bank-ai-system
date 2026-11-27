from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.schemas import DashboardSummary
from ..services.inventory_service import get_inventory_dict, get_stock
from ..services.model_service import model_service
from ..services.redistribution_service import (
    generate_recommendations, classify_status, get_avg_last_7_days, predict_demand, SURPLUS_THRESHOLD
)

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

HOSPITALS = ["City General Hospital", "Sunrise Blood Center", "Apex Care Hospital"]
BLOOD_GROUPS = ["O+", "B+", "A+", "O-"]


@router.get("/summary", response_model=DashboardSummary)
def get_summary(db: Session = Depends(get_db)):
    inventory = get_inventory_dict(db)

    total_units = sum(
        units for hosp in inventory.values() for units in hosp.values()
    )

    shortage_hospitals = set()
    surplus_units = 0
    pending = 0

    if model_service.is_loaded:
        from datetime import datetime
        for hospital in HOSPITALS:
            for bg in BLOOD_GROUPS:
                stock = inventory.get(hospital, {}).get(bg, 0)
                avg7 = get_avg_last_7_days(db, hospital, bg)
                predicted = model_service.predict(hospital, bg, datetime.utcnow().weekday(), avg7)
                net_gap = stock - predicted
                status = classify_status(net_gap)
                if status == "DEFICIT":
                    shortage_hospitals.add(hospital)
                elif status == "SURPLUS":
                    surplus_units += max(0, int(net_gap - SURPLUS_THRESHOLD))

        try:
            recs = generate_recommendations(db)
            pending = len(recs)
        except Exception:
            pending = 0

    return DashboardSummary(
        total_units_available=total_units,
        banks_in_shortage=len(shortage_hospitals),
        surplus_units_ready=surplus_units,
        pending_recommendations=pending,
        model_available=model_service.is_loaded,
        model_mae=model_service.metrics.get("mae"),
        model_r2=model_service.metrics.get("r2"),
    )

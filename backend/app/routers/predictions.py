from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from ..database import get_db
from ..models.schemas import PredictionRequest, PredictionResponse
from ..services.model_service import model_service
from ..services.inventory_service import get_stock
from ..services.redistribution_service import classify_status, get_avg_last_7_days, predict_demand

router = APIRouter(prefix="/api/predictions", tags=["Predictions"])

HOSPITALS = ["City General Hospital", "Sunrise Blood Center", "Apex Care Hospital"]
BLOOD_GROUPS = ["O+", "B+", "A+", "O-"]


@router.post("/predict", response_model=PredictionResponse)
def predict(req: PredictionRequest, db: Session = Depends(get_db)):
    if not model_service.is_loaded:
        raise HTTPException(
            status_code=503,
            detail=model_service.error_message or "ML model not available. Run ml/train_model.py first.",
        )
    dow = req.day_of_week if req.day_of_week is not None else datetime.utcnow().weekday()
    avg7 = req.avg_last_7_days
    if avg7 is None:
        avg7 = get_avg_last_7_days(db, req.hospital_name, req.blood_group)

    predicted = model_service.predict(req.hospital_name, req.blood_group, dow, avg7)
    stock = get_stock(db, req.hospital_name, req.blood_group)
    net_gap = stock - predicted
    return PredictionResponse(
        hospital_name=req.hospital_name,
        blood_group=req.blood_group,
        predicted_demand_7_days=round(predicted, 2),
        current_stock=stock,
        net_gap=round(net_gap, 2),
        status=classify_status(net_gap),
    )


@router.get("", response_model=List[PredictionResponse])
def get_all_predictions(db: Session = Depends(get_db)):
    """Return predictions for all hospital × blood_group combinations."""
    if not model_service.is_loaded:
        raise HTTPException(
            status_code=503,
            detail=model_service.error_message or "ML model not available.",
        )
    results = []
    for hospital in HOSPITALS:
        for bg in BLOOD_GROUPS:
            avg7 = get_avg_last_7_days(db, hospital, bg)
            dow = datetime.utcnow().weekday()
            predicted = model_service.predict(hospital, bg, dow, avg7)
            stock = get_stock(db, hospital, bg)
            net_gap = stock - predicted
            results.append(PredictionResponse(
                hospital_name=hospital,
                blood_group=bg,
                predicted_demand_7_days=round(predicted, 2),
                current_stock=stock,
                net_gap=round(net_gap, 2),
                status=classify_status(net_gap),
            ))
    return results

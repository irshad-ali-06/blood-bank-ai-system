from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.schemas import (
    TransferRecommendation, TransferApproveRequest, TransferHistoryItem, DashboardSummary
)
from ..services.redistribution_service import generate_recommendations, approve_transfer, classify_status, get_avg_last_7_days
from ..services.inventory_service import get_inventory_dict, get_stock
from ..services.model_service import model_service
from ..models.db_models import TransferHistory

router = APIRouter(prefix="/api/transfers", tags=["Transfers"])

HOSPITALS = ["City General Hospital", "Sunrise Blood Center", "Apex Care Hospital"]
BLOOD_GROUPS = ["O+", "B+", "A+", "O-"]


@router.get("/recommendations", response_model=List[TransferRecommendation])
def get_recommendations(db: Session = Depends(get_db)):
    try:
        return generate_recommendations(db)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@router.post("/approve")
def approve(req: TransferApproveRequest, db: Session = Depends(get_db)):
    try:
        result = approve_transfer(
            db,
            req.donor_hospital,
            req.receiver_hospital,
            req.blood_group,
            req.units_to_transfer,
        )
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Transfer failed: {exc}")


@router.get("/history", response_model=List[TransferHistoryItem])
def get_history(db: Session = Depends(get_db)):
    rows = (
        db.query(TransferHistory)
        .order_by(TransferHistory.timestamp.desc())
        .all()
    )
    return rows

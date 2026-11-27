from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.schemas import InventoryItem, InventoryUpdateRequest
from ..services import inventory_service

router = APIRouter(prefix="/api/inventory", tags=["Inventory"])


@router.get("", response_model=List[InventoryItem])
def get_inventory(db: Session = Depends(get_db)):
    rows = inventory_service.get_all_inventory(db)
    return rows


@router.put("/update", response_model=InventoryItem)
def update_inventory(req: InventoryUpdateRequest, db: Session = Depends(get_db)):
    valid_hospitals = ["City General Hospital", "Sunrise Blood Center", "Apex Care Hospital"]
    valid_bgs = ["O+", "B+", "A+", "O-"]
    if req.hospital_name not in valid_hospitals:
        raise HTTPException(status_code=400, detail=f"Unknown hospital: {req.hospital_name}")
    if req.blood_group not in valid_bgs:
        raise HTTPException(status_code=400, detail=f"Unknown blood group: {req.blood_group}")
    updated = inventory_service.update_stock(db, req.hospital_name, req.blood_group, req.available_units)
    return updated

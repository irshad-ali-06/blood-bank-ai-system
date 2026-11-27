"""
Pydantic schemas for request/response validation.
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


# ── Inventory ────────────────────────────────────────────────────────────────

class InventoryItem(BaseModel):
    hospital_name: str
    blood_group: str
    available_units: int
    last_updated: Optional[datetime] = None

    class Config:
        from_attributes = True


class InventoryUpdateRequest(BaseModel):
    hospital_name: str
    blood_group: str
    available_units: int = Field(..., ge=0, description="New stock level (≥ 0)")


class InventoryGrid(BaseModel):
    """Matrix view: hospital → blood_group → units."""
    data: dict  # {hospital_name: {blood_group: units}}


# ── Predictions ──────────────────────────────────────────────────────────────

class PredictionRequest(BaseModel):
    hospital_name: str
    blood_group: str
    day_of_week: Optional[int] = Field(None, ge=0, le=6)
    avg_last_7_days: Optional[float] = Field(None, ge=0)


class PredictionResponse(BaseModel):
    hospital_name: str
    blood_group: str
    predicted_demand_7_days: float
    current_stock: int
    net_gap: float
    status: str  # DEFICIT / HEALTHY / SURPLUS


# ── Redistribution ───────────────────────────────────────────────────────────

class TransferRecommendation(BaseModel):
    id: str
    donor_hospital: str
    receiver_hospital: str
    blood_group: str
    units_to_transfer: int
    distance_km: float
    donor_current_stock: int
    receiver_current_stock: int
    predicted_demand: float
    net_gap: float


class TransferApproveRequest(BaseModel):
    donor_hospital: str
    receiver_hospital: str
    blood_group: str
    units_to_transfer: int


class TransferHistoryItem(BaseModel):
    id: int
    donor_hospital: str
    receiver_hospital: str
    blood_group: str
    units_transferred: int
    distance_km: float
    status: str
    timestamp: datetime
    notes: Optional[str] = None

    class Config:
        from_attributes = True


# ── Dashboard ────────────────────────────────────────────────────────────────

class DashboardSummary(BaseModel):
    total_units_available: int
    banks_in_shortage: int
    surplus_units_ready: int
    pending_recommendations: int
    model_available: bool
    model_mae: Optional[float] = None
    model_r2: Optional[float] = None


# ── Health ───────────────────────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    database_connected: bool
    version: str = "1.0.0"

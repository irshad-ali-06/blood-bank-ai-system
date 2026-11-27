"""
SQLAlchemy ORM models.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from ..database import Base


class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), unique=True, nullable=False, index=True)


class Inventory(Base):
    __tablename__ = "inventory"

    id = Column(Integer, primary_key=True, index=True)
    hospital_name = Column(String(120), nullable=False, index=True)
    blood_group = Column(String(10), nullable=False)
    available_units = Column(Integer, nullable=False, default=0)
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    class Config:
        from_attributes = True


class TransferHistory(Base):
    __tablename__ = "transfer_history"

    id = Column(Integer, primary_key=True, index=True)
    donor_hospital = Column(String(120), nullable=False)
    receiver_hospital = Column(String(120), nullable=False)
    blood_group = Column(String(10), nullable=False)
    units_transferred = Column(Integer, nullable=False)
    distance_km = Column(Float, nullable=False)
    status = Column(String(20), default="completed")
    timestamp = Column(DateTime, default=datetime.utcnow)
    notes = Column(Text, nullable=True)

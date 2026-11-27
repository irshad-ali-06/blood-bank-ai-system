"""
Model loading service — loads the trained ML pipeline once at startup.
"""
import os
import json
import logging
from pathlib import Path
from typing import Optional
import joblib
import numpy as np
import pandas as pd

log = logging.getLogger(__name__)

ROOT = Path(__file__).resolve().parent.parent.parent.parent  # services/ → app/ → backend/ → Blood_Inventory/
MODEL_PATH = Path(os.getenv("MODEL_PATH", str(ROOT / "ml" / "artifacts" / "blood_model.pkl")))
METRICS_PATH = Path(os.getenv("METRICS_PATH", str(ROOT / "ml" / "artifacts" / "model_metrics.json")))

FEATURE_COLS = ["hospital_name", "blood_group", "day_of_week", "avg_last_7_days"]


class ModelService:
    def __init__(self):
        self._pipeline = None
        self._metrics: dict = {}
        self._loaded: bool = False
        self._error: Optional[str] = None

    def load(self) -> bool:
        if not MODEL_PATH.exists():
            self._error = (
                f"Model artifact not found at {MODEL_PATH}. "
                "Run `python ml/train_model.py` to train and save the model."
            )
            log.error(self._error)
            return False
        try:
            self._pipeline = joblib.load(MODEL_PATH)
            if METRICS_PATH.exists():
                with open(METRICS_PATH) as f:
                    self._metrics = json.load(f)
            self._loaded = True
            log.info(
                "ML model loaded. MAE=%.4f R²=%.4f",
                self._metrics.get("mae", -1),
                self._metrics.get("r2", -1),
            )
            return True
        except Exception as exc:
            self._error = f"Failed to load model: {exc}"
            log.error(self._error)
            return False

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @property
    def metrics(self) -> dict:
        return self._metrics

    @property
    def error_message(self) -> Optional[str]:
        return self._error

    def predict(
        self,
        hospital_name: str,
        blood_group: str,
        day_of_week: int,
        avg_last_7_days: float,
    ) -> float:
        if not self._loaded:
            raise RuntimeError(
                self._error or "Model not loaded. Train first with ml/train_model.py"
            )
        X = pd.DataFrame(
            [{
                "hospital_name": hospital_name,
                "blood_group": blood_group,
                "day_of_week": day_of_week,
                "avg_last_7_days": avg_last_7_days,
            }]
        )
        pred = self._pipeline.predict(X)[0]
        return float(max(0.0, round(pred, 2)))


# Global singleton
model_service = ModelService()

"""
ML Training Pipeline for Blood Demand Prediction.
Trains a RandomForestRegressor using historical demand data.
Saves the fitted pipeline and metrics to ml/artifacts/.
"""

import os
import sys
import json
import logging
import pandas as pd
import numpy as np
from pathlib import Path
from sklearn.ensemble import RandomForestRegressor
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.metrics import mean_absolute_error, r2_score
import joblib

# ── Paths ────────────────────────────────────────────────────────────────────
ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "blood_demand_data.csv"
ARTIFACTS_DIR = ROOT / "ml" / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "blood_model.pkl"
METRICS_PATH = ARTIFACTS_DIR / "model_metrics.json"

REQUIRED_COLUMNS = {
    "date", "hospital_name", "blood_group",
    "day_of_week", "avg_last_7_days", "units_needed_next_7_days"
}
FEATURE_COLS = ["hospital_name", "blood_group", "day_of_week", "avg_last_7_days"]
TARGET_COL = "units_needed_next_7_days"
CATEGORICAL_FEATURES = ["hospital_name", "blood_group"]
NUMERIC_FEATURES = ["day_of_week", "avg_last_7_days"]

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
log = logging.getLogger(__name__)


def load_and_validate(path: Path) -> pd.DataFrame:
    log.info("Loading dataset from %s", path)
    if not path.exists():
        raise FileNotFoundError(f"Dataset not found: {path}")

    df = pd.read_csv(path)
    missing = REQUIRED_COLUMNS - set(df.columns)
    if missing:
        raise ValueError(f"Missing required columns: {missing}")

    before = len(df)
    df = df.dropna(subset=list(REQUIRED_COLUMNS))
    df = df[pd.to_numeric(df[TARGET_COL], errors="coerce").notna()]
    df[TARGET_COL] = df[TARGET_COL].astype(float)
    df["avg_last_7_days"] = pd.to_numeric(df["avg_last_7_days"], errors="coerce")
    df["day_of_week"] = pd.to_numeric(df["day_of_week"], errors="coerce")
    df = df.dropna(subset=["avg_last_7_days", "day_of_week"])
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df = df.dropna(subset=["date"])
    after = len(df)
    if before != after:
        log.warning("Dropped %d invalid records (kept %d)", before - after, after)
    log.info("Dataset loaded: %d valid records", after)
    return df


def chronological_split(df: pd.DataFrame, train_ratio: float = 0.80):
    df_sorted = df.sort_values("date").reset_index(drop=True)
    split_idx = int(len(df_sorted) * train_ratio)
    train = df_sorted.iloc[:split_idx]
    test = df_sorted.iloc[split_idx:]
    log.info(
        "Chronological split — train: %d rows (up to %s), test: %d rows",
        len(train), train["date"].max().date(), len(test)
    )
    return train, test


def build_pipeline() -> Pipeline:
    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL_FEATURES),
            ("num", "passthrough", NUMERIC_FEATURES),
        ]
    )
    regressor = RandomForestRegressor(
        n_estimators=200,
        max_depth=12,
        min_samples_leaf=3,
        random_state=42,
        n_jobs=-1,
    )
    return Pipeline(steps=[("preprocessor", preprocessor), ("regressor", regressor)])


def train(df_train: pd.DataFrame, pipeline: Pipeline) -> Pipeline:
    X_train = df_train[FEATURE_COLS]
    y_train = df_train[TARGET_COL]
    log.info("Training model on %d samples …", len(X_train))
    pipeline.fit(X_train, y_train)
    log.info("Training complete.")
    return pipeline


def evaluate(pipeline: Pipeline, df_test: pd.DataFrame) -> dict:
    X_test = df_test[FEATURE_COLS]
    y_test = df_test[TARGET_COL]
    y_pred = pipeline.predict(X_test)
    mae = float(mean_absolute_error(y_test, y_pred))
    r2 = float(r2_score(y_test, y_pred))
    log.info("Test MAE: %.4f | Test R²: %.4f", mae, r2)
    return {
        "mae": round(mae, 4),
        "r2": round(r2, 4),
        "test_samples": len(y_test),
        "feature_columns": FEATURE_COLS,
        "target_column": TARGET_COL,
        "model": "RandomForestRegressor",
        "train_ratio": 0.80,
    }


def save_artifacts(pipeline: Pipeline, metrics: dict) -> None:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, MODEL_PATH)
    with open(METRICS_PATH, "w") as f:
        json.dump(metrics, f, indent=2)
    log.info("Model saved → %s", MODEL_PATH)
    log.info("Metrics saved → %s", METRICS_PATH)


def main():
    log.info("=" * 60)
    log.info("Blood Demand Prediction — ML Training Pipeline")
    log.info("=" * 60)

    df = load_and_validate(DATA_PATH)
    df_train, df_test = chronological_split(df, train_ratio=0.80)
    pipeline = build_pipeline()
    pipeline = train(df_train, pipeline)
    metrics = evaluate(pipeline, df_test)
    save_artifacts(pipeline, metrics)

    log.info("=" * 60)
    log.info("Pipeline complete.")
    log.info("  MAE : %.4f units", metrics["mae"])
    log.info("  R²  : %.4f", metrics["r2"])
    log.info("=" * 60)


if __name__ == "__main__":
    main()

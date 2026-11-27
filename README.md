# AI-Based Multi-Bank Blood Inventory Prediction and Redistribution Optimisation System

> **Educational Simulation** — This project is a college demonstration. It is not clinically validated and must not be used for real medical decisions.

---

## Problem Statement

Blood banks often face critical shortages or wasteful surpluses due to poor inventory visibility and unpredictable demand. This system simulates three independent blood banks, predicts 7-day blood demand using ML, identifies imbalances, and recommends optimal inter-bank transfers.

---

## System Architecture

```
┌─────────────────────────────────────────────────────┐
│               React Frontend (Vite + TS)            │
│  Dashboard │ Inventory │ Predictions │ Transfers     │
└────────────────────────┬────────────────────────────┘
                         │ REST API (fetch)
┌────────────────────────▼────────────────────────────┐
│              FastAPI Backend (Python)                │
│  /api/health  /api/inventory  /api/predictions       │
│  /api/transfers  /api/dashboard                      │
└──────┬──────────────────────────┬───────────────────┘
       │                          │
┌──────▼──────┐          ┌────────▼──────────┐
│  SQLite DB  │          │   ML Pipeline     │
│  Inventory  │          │ RandomForest      │
│  Hospitals  │          │ blood_model.pkl   │
│  Transfers  │          │ MAE: 2.38, R²:    │
└─────────────┘          │ 0.9684            │
                         └───────────────────┘
```

---

## Technologies

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React |
| Backend | Python, FastAPI, Pydantic, SQLAlchemy |
| Database | SQLite (MVP), persistent via Render disk |
| ML | Scikit-learn RandomForestRegressor, Pandas, NumPy, Joblib |
| Deployment | GitHub + Render |

---

## Folder Structure

```
Blood_Inventory/
├── data/
│   ├── blood_demand_data.csv        ← NEVER modify
│   └── initial_inventory.json
├── ml/
│   ├── train_model.py
│   └── artifacts/
│       ├── blood_model.pkl
│       └── model_metrics.json
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── main.py
│       ├── database.py
│       ├── models/
│       │   ├── db_models.py
│       │   └── schemas.py
│       ├── routers/
│       │   ├── health.py
│       │   ├── inventory.py
│       │   ├── predictions.py
│       │   ├── transfers.py
│       │   └── dashboard.py
│       └── services/
│           ├── model_service.py
│           ├── inventory_service.py
│           └── redistribution_service.py
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       ├── types/index.ts
│       ├── services/api.ts
│       └── components/
│           ├── Header.tsx
│           ├── Sidebar.tsx
│           ├── SummaryCards.tsx
│           ├── InventoryTable.tsx
│           ├── PredictionPanel.tsx
│           ├── Recommendations.tsx
│           ├── TransferHistory.tsx
│           ├── Toast.tsx
│           └── ui.tsx
├── database/              ← SQLite DB (auto-created)
├── docs/
│   └── PROJECT_CONTEXT.md
├── .env.example
├── .gitignore
└── README.md
```

---

## Dataset

- **File:** `data/blood_demand_data.csv`
- **Rows:** ~4,224 (one year of synthetic daily demand records)
- **Columns:** `date`, `hospital_name`, `blood_group`, `day_of_week`, `daily_units_used`, `avg_last_7_days`, `units_needed_next_7_days`
- **Hospitals:** City General Hospital, Sunrise Blood Center, Apex Care Hospital
- **Blood Groups:** O+, B+, A+, O-

> ⚠️ **Never regenerate or overwrite this file.**

---

## ML Training

### Features
- `hospital_name` (OneHotEncoded)
- `blood_group` (OneHotEncoded)
- `day_of_week` (numeric)
- `avg_last_7_days` (numeric)

### Target
- `units_needed_next_7_days`

### Model
- RandomForestRegressor (200 estimators, max_depth=12)
- Chronological 80/20 train/test split (no data leakage)

### Results
- **MAE:** 2.38 units
- **R²:** 0.9684

---

## Setup & Running

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Install Python dependencies

```bash
pip install -r backend/requirements.txt
```

### 2. Train the ML model (one-time)

```bash
python ml/train_model.py
```

Outputs: `ml/artifacts/blood_model.pkl` and `ml/artifacts/model_metrics.json`

### 3. Start the backend

```bash
cd Blood_Inventory
python -m uvicorn backend.app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### 4. Install frontend dependencies

```bash
cd frontend
npm install
```

### 5. Start the frontend (development)

```bash
npm run dev
```

Frontend: http://localhost:5173

### 6. Build frontend for production

```bash
npm run build
```

Then run only the backend — it serves the React build automatically:

```bash
python -m uvicorn backend.app.main:app --port 8000
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Backend health + model status |
| GET | `/api/dashboard/summary` | Summary metrics |
| GET | `/api/inventory` | All inventory records |
| PUT | `/api/inventory/update` | Update stock level |
| GET | `/api/predictions` | All hospital×blood_group predictions |
| POST | `/api/predictions/predict` | Single prediction |
| GET | `/api/transfers/recommendations` | AI transfer recommendations |
| POST | `/api/transfers/approve` | Approve a transfer |
| GET | `/api/transfers/history` | Completed transfer log |

---

## Redistribution Logic

```
Net Gap = Current Stock − Predicted 7-Day Demand
```

| Net Gap | Status | Action |
|---------|--------|--------|
| < 0 | DEFICIT | Receive transfer |
| 0–5 | HEALTHY | No action |
| > 5 | SURPLUS | Donate excess |

- Nearest eligible donor selected by ascending distance.
- Donor retains minimum 5 units (safety buffer).
- Same blood group only.

---

## Deployment (Render — Free Web Service)

### `render.yaml` (Single Free Web Service Deployment)

The repository includes a `render.yaml` Blueprint configured for **one Render Free Web Service**, where FastAPI serves both `/api/*` endpoints and the React production build (`frontend/dist`) under the same domain:

```yaml
services:
  - type: web
    name: blood-inventory-ai
    runtime: python
    plan: free
    healthCheckPath: /api/health
    buildCommand: |
      pip install --no-cache-dir -r backend/requirements.txt
      if [ ! -f ml/artifacts/blood_model.pkl ]; then python ml/train_model.py; fi
      if ! command -v node >/dev/null 2>&1; then
        curl -fsSL https://nodejs.org/dist/v20.18.0/node-v20.18.0-linux-x64.tar.gz | tar -xz -C /tmp/
        export PATH="/tmp/node-v20.18.0-linux-x64/bin:$PATH"
      fi
      cd frontend && npm ci && VITE_API_BASE_URL="" npm run build
    startCommand: python -m uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT
    envVars:
      - key: PYTHON_VERSION
        value: "3.11.9"
      - key: DATABASE_URL
        value: sqlite:///./database/blood_inventory.db
      - key: PYTHONUNBUFFERED
        value: "1"
```

### Render Free Deployment Notes
- **Same-Domain Serving:** `VITE_API_BASE_URL` is set to `""` during the Vite build so React calls relative `/api/*` routes on the same Render domain, and FastAPI serves `frontend/dist/index.html` with SPA fallback (while returning JSON `404` for unknown `/api/*` paths).
- **ML Model:** `ml/artifacts/blood_model.pkl` and `ml/artifacts/model_metrics.json` are tracked in Git (`!` exceptions in `.gitignore`) and loaded once at startup without unnecessary retraining.
- **Ephemeral SQLite Storage Warning:** Render's **Free** plan uses an **ephemeral filesystem** (persistent disks are not available on the Free tier). Any stock edits or approved transfers saved to SQLite will be lost when the Render service sleeps, restarts, or redeploys, at which point the app cleanly recreates and re-seeds demo inventory from `data/initial_inventory.json`.
- **Never commit:** `.env`, `*.db`, `node_modules/`, `backend/.venv/`, `.venv/`, `__pycache__/`, `frontend/dist/`.

---

## Hospital Distances

| Pair | Distance |
|------|---------|
| City General ↔ Sunrise | 4 km |
| Sunrise ↔ Apex | 6 km |
| City General ↔ Apex | 9 km |

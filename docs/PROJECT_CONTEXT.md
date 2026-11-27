# PROJECT CONTEXT — Blood Inventory AI System

**Last Updated:** Phase 7 complete (all phases done)

---

## Architecture Summary

- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS + Recharts + Lucide
- **Backend:** FastAPI (Python) + SQLAlchemy + SQLite
- **ML:** Scikit-learn RandomForestRegressor, trained on `data/blood_demand_data.csv`
- **Model performance:** MAE=2.3816, R²=0.9684 (chronological 80/20 split)

---

## Hospitals & Blood Groups

- **Hospitals:** City General Hospital, Sunrise Blood Center, Apex Care Hospital
- **Blood Groups:** O+, B+, A+, O-
- **Distances:** CGH↔SBC=4km, SBC↔AC=6km, CGH↔AC=9km

---

## Key Files

| File | Purpose |
|------|---------|
| `ml/train_model.py` | ML training pipeline |
| `ml/artifacts/blood_model.pkl` | Trained model (DO NOT delete) |
| `data/blood_demand_data.csv` | Source dataset (DO NOT modify) |
| `data/initial_inventory.json` | Seed inventory data |
| `backend/app/main.py` | FastAPI app entry point |
| `backend/app/services/redistribution_service.py` | Transfer recommendation engine |
| `frontend/src/App.tsx` | Main React dashboard |
| `frontend/src/services/api.ts` | Centralised API client |

---

## Redistribution Rules

- Net Gap = Stock − Predicted 7-day demand
- DEFICIT: gap < 0 | HEALTHY: 0–5 | SURPLUS: gap > 5
- Safety buffer: 5 units minimum retained by donor
- Nearest surplus donor selected by ascending distance

---

## Completed Phases

- ✅ Phase 1: Folder structure, .gitignore, .env.example, initial_inventory.json
- ✅ Phase 2: ML pipeline — train_model.py, blood_model.pkl, model_metrics.json
- ✅ Phase 3: SQLite DB, SQLAlchemy models, inventory seeding
- ✅ Phase 4: FastAPI backend — all 9 endpoints, redistribution engine
- ✅ Phase 5: React frontend — all 7 components
- ✅ Phase 6: Frontend-backend integration via api.ts
- ✅ Phase 7: README, PROJECT_CONTEXT, render.yaml, deployment docs
- ✅ Redistribution Fix: Fixed `get_avg_last_7_days` to read historical `avg_last_7_days` from `data/blood_demand_data.csv` (instead of `stock / 7`), enforced donor surplus safety buffer & sequential donor capacity tracking in `redistribution_service.py`, made `approve_transfer` atomic, and updated `Recommendations.tsx` + `App.tsx` to distinguish eligible transfers, shortage-with-no-donor warnings, and balanced states while refreshing recommendations after stock edits or transfers.
- ✅ Deployment Audit: Updated `render.yaml` (added `PYTHON_VERSION=3.11.9`, `healthCheckPath: /api/health`, `python ml/train_model.py` in `buildCommand`, `npm ci`, and `VITE_API_BASE_URL=""`), made `CORS_ORIGINS` and artifact/data paths configurable via env vars, guarded `/api/*` 404s and SPA path resolution in `main.py`, and updated `.env.example`, `.gitignore`, and `README.md`.
- ✅ Final Pre-Deploy Readiness Check: Confirmed running servers (`:5173`, `:8000`) healthy, `npm run build` (`tsc && vite build`) passing, isolated backend/redistribution tests passing, `.gitignore` excluding `.venv/`, `backend/.venv/`, `node_modules/`, `.env`, `__pycache__/`, `*.db`, `frontend/dist/` while preserving `data/blood_demand_data.csv`, `ml/artifacts/blood_model.pkl`, and `ml/artifacts/model_metrics.json`. Status: READY.
- ✅ Render Free Preparation: Updated `render.yaml` (`plan: free`, removed paid `disk:`, `DATABASE_URL=sqlite:///./database/blood_inventory.db`, only trains model if artifact missing) and documented ephemeral SQLite behavior on Render Free in `README.md`.

---

## Running Commands

```bash
# Backend
python -m uvicorn backend.app.main:app --reload --port 8000

# ML training
python ml/train_model.py

# Frontend dev
cd frontend && npm run dev

# Frontend build
cd frontend && npm run build
```

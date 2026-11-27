#!/usr/bin/env bash
# start.sh — Start both backend and frontend for development

set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "🩸 Starting Blood Inventory AI System..."

# Check for model
if [ ! -f "$ROOT/ml/artifacts/blood_model.pkl" ]; then
    echo "⚠️  ML model not found. Training now..."
    python3 "$ROOT/ml/train_model.py"
fi

# Start backend
echo "🚀 Starting FastAPI backend on :8000"
python3 -m uvicorn backend.app.main:app --reload --port 8000 --host 0.0.0.0 &
BACKEND_PID=$!

# Start frontend
echo "⚡ Starting Vite frontend on :5173"
cd "$ROOT/frontend" && npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Both servers running:"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop both."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT
wait

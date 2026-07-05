@echo off
echo ==============================================================
echo                 STARTING CONTEXTGUARD AI MVP                  
echo ==============================================================
echo.
echo Make sure you have entered your GEMINI_API_KEY inside:
echo backend\.env
echo.
echo Launching Backend (FastAPI on http://127.0.0.1:8085)...
start cmd /k "echo Starting Backend... && cd backend && venv\Scripts\python -m uvicorn main:app --reload --port 8085"

echo Launching Frontend (Vite + React on http://localhost:5173)...
start cmd /k "echo Starting Frontend... && cd frontend && npm run dev"

echo.
echo --------------------------------------------------------------
echo ContextGuard AI is spin-up! Check the new windows.
echo --------------------------------------------------------------
pause

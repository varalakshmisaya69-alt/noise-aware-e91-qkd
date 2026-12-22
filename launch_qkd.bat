@echo off
setlocal
set "ROOT=%~dp0"

echo ============================================================
echo   Noise-Aware E91 QKD - Local Launcher (No Antigravity)
echo ============================================================
echo.
echo [1/2] Starting FastAPI + Qiskit Aer Backend on http://127.0.0.1:8000 ...
start "E91 QKD Backend (FastAPI + Qiskit Aer)" /D "%ROOT%backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

echo [2/2] Starting React + TypeScript Frontend on http://localhost:5173 ...
start "E91 QKD Frontend (React + Vite)" /D "%ROOT%frontend" cmd /k "npm run dev"

echo Waiting for servers to initialize...
timeout /t 4 /nobreak >nul

echo Opening http://localhost:5173 in your default browser...
start "" "http://localhost:5173"
echo Done! Bookmark http://localhost:5173 for quick access whenever servers are running.

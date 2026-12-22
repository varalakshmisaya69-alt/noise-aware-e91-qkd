# Noise-Aware Entanglement-Based Quantum Key Distribution with Adaptive Eavesdropper Detection

A final-year B.Tech CSE project implementing an authentic **E91 entanglement-based Quantum Key Distribution (QKD)** simulation system using **Qiskit**, **Qiskit Aer**, **FastAPI**, **React**, **TypeScript**, and **Recharts**.

> **Quantum Hardware Disclaimer:** All quantum circuits and noisy quantum channels are simulated locally using `qiskit_aer.AerSimulator`. This project does not claim to execute on physical quantum hardware.

---

## Project Architecture

```text
noise-aware-e91-qkd/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI REST endpoints & CORS
│   │   ├── schemas.py             # Pydantic v2 request/response models
│   │   ├── quantum_circuit.py     # E91 |Phi+> Bell pair & XZ-plane measurement circuits
│   │   ├── noise_model.py         # Qiskit Aer depolarizing NoiseModel & baseline calibration
│   │   ├── attack_model.py        # Qiskit dynamic-circuit intercept-resend attack model
│   │   ├── measurement_engine.py  # Batched AerSimulator shot execution (memory=True)
│   │   ├── qber.py                # Basis sifting & Quantum Bit Error Rate (QBER) metrics
│   │   ├── chsh.py                # 4-term CHSH Bell parameter S & 9-basis correlations
│   │   ├── adaptive_detector.py   # Fixed 11% vs Adaptive noise-aware detector
│   │   └── simulation_runner.py   # Single runs, parameter sweeps, and multi-run benchmarks
│   ├── tests/
│   │   └── test_qkd_backend.py    # Pytest physics & FastAPI verification suite
│   ├── pytest.ini
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/            # Navy-blue dashboard Layout, StatCard, StatusBadge
    │   ├── pages/                 # All 7 interactive project pages
    │   ├── services/api.ts        # Typed FastAPI client
    │   └── types/qkd.ts           # TypeScript interfaces matching backend schemas
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js / vite.config.ts
```

---

## Default Experimental Configuration

| Parameter | Default Value |
| :--- | :--- |
| Entangled Pairs | `5000` |
| Random Seed | `2026` |
| Depolarizing Channel Noise | `4%` (`0.04`) |
| Intercept-Resend Attack Probability | `30%` (`0.30`) |
| Fixed QBER Threshold | `11%` (`0.11`) |
| Adaptive Threshold | Derived from Qiskit Aer measured noise baseline + finite-sample statistical margin & CHSH Bell degradation |

---

## Application Pages

1. **Home Dashboard** — Live Qiskit Aer KPI readout, architecture pipeline, and backend health status.
2. **E91 Quantum Simulator** — Interactive sliders/inputs for pairs, noise, attack probability, seed, presets, sifted key bit comparison, and live Qiskit circuit inspection.
3. **Simulation Results & Graphs** — Interactive Recharts graphs for 9-basis correlations, CHSH terms, noise sweep (0%–20%), and attack sweep (0%–100%).
4. **Fixed vs Adaptive Detection Comparison** — Head-to-head comparison demonstrating false-positive elimination under high noise and false-negative elimination under subtle attacks.
5. **Benchmark & Performance Analysis** — Multi-trial benchmark across 8 scenarios with Confusion Matrices, Accuracy, Precision, Recall, F1-Score, FPR, and FNR.
6. **Methodology & Algorithm** — Mathematical derivations, Qiskit circuit diagrams, and OpenQASM 3 export.
7. **Assumptions & Limitations** — Hardware disclaimer, channel/detector assumptions, and future extensions.

---

## Setup Instructions

### 1. Backend (Python + Qiskit + FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Run backend verification tests:
```powershell
.\.venv\Scripts\pytest.exe -v
```

### 2. Frontend (React + TypeScript + Recharts)

In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests to `http://127.0.0.1:8000`.
For Lovable / external hosting, set `VITE_API_BASE_URL` to your deployed FastAPI URL.

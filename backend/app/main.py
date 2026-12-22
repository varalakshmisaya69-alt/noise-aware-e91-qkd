"""FastAPI application exposing Qiskit-based E91 QKD simulation endpoints."""

from __future__ import annotations

import logging
import qiskit
import qiskit_aer
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

logger = logging.getLogger("e91_qkd_api")

from app.schemas import (
    BenchmarkRequest,
    BenchmarkResponse,
    CircuitPreviewResponse,
    SimulationRequest,
    SimulationSummary,
    SweepRequest,
    SweepResponse,
)
from app.simulation_runner import (
    get_circuit_preview,
    run_benchmark_suite,
    run_parameter_sweep,
    run_single_simulation,
)

app = FastAPI(
    title="Noise-Aware E91 QKD Adaptive Eavesdropper Detection API",
    description=(
        "Qiskit & Qiskit Aer backend for entanglement-based E91 Quantum Key Distribution "
        "with depolarizing channel noise, intercept-resend attack modelling, CHSH Bell "
        "inequality verification, and adaptive noise-aware eavesdropper detection."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict:
    """Report backend readiness and Qiskit / Qiskit Aer runtime versions."""
    return {
        "status": "ok",
        "project": "Noise-Aware Entanglement-Based Quantum Key Distribution with Adaptive Eavesdropper Detection",
        "qiskit_version": qiskit.__version__,
        "qiskit_aer_version": qiskit_aer.__version__,
        "hardware_claim": "Simulated locally via Qiskit Aer (no real quantum hardware).",
    }


@app.get("/api/defaults", response_model=SimulationRequest)
def get_default_config() -> SimulationRequest:
    """Return the standard experimental configuration."""
    return SimulationRequest()


@app.get("/api/circuit-preview", response_model=CircuitPreviewResponse)
def circuit_preview() -> CircuitPreviewResponse:
    """Return representative Qiskit E91 circuits and OpenQASM 3 export."""
    return get_circuit_preview()


@app.post("/api/simulate", response_model=SimulationSummary)
def simulate_e91(request: SimulationRequest) -> SimulationSummary:
    """Run a single reproducible Qiskit Aer E91 QKD simulation."""
    try:
        return run_single_simulation(request)
    except Exception:
        logger.exception("Error in /api/simulate for request=%s", request.model_dump())
        raise


@app.post("/api/sweep", response_model=SweepResponse)
def sweep_e91(request: SweepRequest) -> SweepResponse:
    """Run a parameter sweep over channel noise or intercept-resend attack probability."""
    try:
        return run_parameter_sweep(request)
    except Exception:
        logger.exception("Error in /api/sweep for request=%s", request.model_dump())
        raise


@app.post("/api/benchmark", response_model=BenchmarkResponse)
def benchmark_e91(request: BenchmarkRequest) -> BenchmarkResponse:
    """Run multi-trial comparative benchmarking of Fixed vs Adaptive detection."""
    try:
        return run_benchmark_suite(request)
    except Exception:
        logger.exception("Error in /api/benchmark for request=%s", request.model_dump())
        raise

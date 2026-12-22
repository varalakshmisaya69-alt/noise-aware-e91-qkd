"""Comprehensive unit and integration tests for the E91 QKD Qiskit backend."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app
from app.schemas import BenchmarkRequest, SimulationRequest, SweepRequest
from app.simulation_runner import (
    run_benchmark_suite,
    run_parameter_sweep,
    run_single_simulation,
)

client = TestClient(app)


def test_health_and_defaults():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert "qiskit_version" in data
    assert "qiskit_aer_version" in data

    def_resp = client.get("/api/defaults")
    assert def_resp.status_code == 200
    defaults = def_resp.json()
    assert defaults["num_pairs"] == 5000
    assert defaults["seed"] == 2026
    assert defaults["noise_level"] == 0.04
    assert defaults["attack_probability"] == 0.30
    assert defaults["fixed_threshold"] == 0.11


def test_noiseless_no_attack_bell_violation_and_zero_qber():
    res = run_single_simulation(
        SimulationRequest(
            num_pairs=3000,
            noise_level=0.0,
            attack_probability=0.0,
            seed=2026,
            calibration_pairs=800,
        )
    )
    assert res.qber_metrics.qber < 0.005
    assert res.chsh_metrics.s_value > 2.65
    assert res.chsh_metrics.bell_violated is True
    assert res.fixed_detection.attack_detected is False
    assert res.adaptive_detection.attack_detected is False


def test_reproducibility_with_fixed_seed():
    req = SimulationRequest(num_pairs=1500, noise_level=0.04, attack_probability=0.30, seed=2026)
    res1 = run_single_simulation(req)
    res2 = run_single_simulation(req)
    assert res1.qber_metrics.qber == res2.qber_metrics.qber
    assert res1.chsh_metrics.s_value == res2.chsh_metrics.s_value
    assert res1.attacked_pairs_count == res2.attacked_pairs_count
    assert res1.sample_sifted_bits == res2.sample_sifted_bits


def test_high_noise_no_attack_adaptive_avoids_false_positive():
    res = run_single_simulation(
        SimulationRequest(
            num_pairs=3000,
            noise_level=0.14,
            attack_probability=0.0,
            seed=2026,
            calibration_pairs=1000,
        )
    )
    # 14% depolarizing noise induces ~16-17% QBER -> Fixed 11% falsely flags attack
    assert res.qber_metrics.qber > 0.11
    assert res.fixed_detection.attack_detected is True
    assert res.adaptive_detection.attack_detected is False


def test_low_noise_subtle_attack_adaptive_catches_eve():
    res = run_single_simulation(
        SimulationRequest(
            num_pairs=3500,
            noise_level=0.01,
            attack_probability=0.25,
            seed=2026,
            calibration_pairs=1000,
        )
    )
    # 1% noise + 25% intercept-resend induces ~7-9% QBER -> below 11% fixed limit
    assert res.qber_metrics.qber < 0.11
    assert res.fixed_detection.attack_detected is False
    assert res.adaptive_detection.attack_detected is True


def test_default_experimental_configuration_api():
    resp = client.post(
        "/api/simulate",
        json={
            "num_pairs": 5000,
            "noise_level": 0.04,
            "attack_probability": 0.30,
            "seed": 2026,
            "fixed_threshold": 0.11,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_pairs"] == 5000
    assert data["adaptive_detection"]["attack_detected"] is True
    assert data["chsh_metrics"]["s_value"] < data["noise_baseline"]["measured_baseline_chsh"]


def test_sweep_and_benchmark_endpoints():
    sweep_resp = client.post(
        "/api/sweep",
        json={
            "sweep_type": "attack",
            "num_pairs": 1200,
            "fixed_noise_level": 0.04,
            "fixed_attack_probability": 0.30,
            "seed": 2026,
            "points": 5,
        },
    )
    assert sweep_resp.status_code == 200
    sweep_data = sweep_resp.json()
    assert len(sweep_data["points"]) == 5
    # QBER rises and CHSH falls as attack increases from 0% to 100%
    assert sweep_data["points"][-1]["qber_percent"] > sweep_data["points"][0]["qber_percent"]
    assert sweep_data["points"][-1]["chsh_s"] < sweep_data["points"][0]["chsh_s"]

    bench_resp = client.post(
        "/api/benchmark",
        json={"runs_per_scenario": 2, "num_pairs": 1500, "base_seed": 2026},
    )
    assert bench_resp.status_code == 200
    bench_data = bench_resp.json()
    assert bench_data["total_runs"] == 16
    assert bench_data["adaptive_metrics"]["accuracy"] >= bench_data["fixed_metrics"]["accuracy"]


def test_circuit_preview_endpoint():
    resp = client.get("/api/circuit-preview")
    assert resp.status_code == 200
    data = resp.json()
    assert "OPENQASM" in data["openqasm3_entangled"]
    assert "q_0" in data["entangled_circuit_diagram"]
    assert "eve" in data["intercept_resend_circuit_diagram"]

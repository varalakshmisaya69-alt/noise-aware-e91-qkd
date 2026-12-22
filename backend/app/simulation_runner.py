"""Orchestration for single E91 runs, parameter sweeps, and multi-run benchmarks."""

from __future__ import annotations

import math
import time
from typing import Dict, List
import numpy as np

from app.adaptive_detector import (
    compute_adaptive_threshold_params,
    evaluate_adaptive_detector,
    evaluate_fixed_threshold_detector,
)
from app.attack_model import EVE_BASES, create_intercept_resend_circuit
from app.chsh import compute_chsh_and_basis_stats
from app.measurement_engine import run_e91_aer_simulation
from app.noise_model import measure_noise_baseline_with_aer
from app.qber import compute_qber_metrics
from app.quantum_circuit import (
    ALICE_BASES,
    BOB_BASES,
    CHSH_BASIS_PAIRS,
    SIFTED_BASIS_PAIRS,
    create_bell_pair_circuit,
    render_text_diagram,
)
from app.schemas import (
    BenchmarkRequest,
    BenchmarkResponse,
    BenchmarkRunRecord,
    ClassifierMetrics,
    CircuitPreviewResponse,
    ConfusionMatrix,
    SimulationRequest,
    SimulationSummary,
    SweepPoint,
    SweepRequest,
    SweepResponse,
)


def run_single_simulation(req: SimulationRequest) -> SimulationSummary:
    """Execute one full noise-aware E91 QKD simulation via Qiskit Aer."""
    t0 = time.perf_counter()

    baseline = measure_noise_baseline_with_aer(
        noise_level=req.noise_level,
        calibration_pairs=req.calibration_pairs,
        seed=req.seed,
    )
    sim_out = run_e91_aer_simulation(
        num_pairs=req.num_pairs,
        noise_level=req.noise_level,
        attack_probability=req.attack_probability,
        seed=req.seed,
    )
    outcomes = sim_out["outcomes"]

    qber_metrics = compute_qber_metrics(outcomes)
    chsh_bundle = compute_chsh_and_basis_stats(
        outcomes=outcomes,
        expected_noisy_s=baseline["measured_baseline_chsh"],
    )
    chsh_metrics = chsh_bundle["chsh"]

    adaptive_params = compute_adaptive_threshold_params(
        baseline_qber=baseline["measured_baseline_qber"],
        sifted_key_length=qber_metrics["sifted_key_length"],
        calibration_sifted_total=baseline["calibration_sifted_total"],
    )

    fixed_decision = evaluate_fixed_threshold_detector(
        observed_qber=qber_metrics["qber"],
        chsh_s=chsh_metrics["s_value"],
        expected_chsh_s=baseline["measured_baseline_chsh"],
        fixed_threshold=req.fixed_threshold,
    )

    e_map = {
        "A1-B1": chsh_metrics["e_a1_b1"],
        "A1-B3": chsh_metrics["e_a1_b3"],
        "A3-B1": chsh_metrics["e_a3_b1"],
        "A3-B3": chsh_metrics["e_a3_b3"],
    }
    adaptive_decision = evaluate_adaptive_detector(
        observed_qber=qber_metrics["qber"],
        sifted_key_length=qber_metrics["sifted_key_length"],
        baseline_qber=baseline["measured_baseline_qber"],
        baseline_chsh=baseline["measured_baseline_chsh"],
        calibration_sifted_total=baseline["calibration_sifted_total"],
        chsh_s=chsh_metrics["s_value"],
        chsh_counts=chsh_metrics["counts_per_pair"],
        e_values=e_map,
    )

    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    noise_baseline_report = {
        "measured_baseline_qber": baseline["measured_baseline_qber"],
        "measured_baseline_qber_percent": baseline["measured_baseline_qber"] * 100.0,
        "measured_baseline_chsh": baseline["measured_baseline_chsh"],
        "theoretical_baseline_qber": baseline["theoretical_baseline_qber"],
        "statistical_margin": adaptive_params["statistical_margin"],
        "adaptive_threshold": adaptive_params["adaptive_threshold"],
        "adaptive_threshold_percent": adaptive_params["adaptive_threshold"] * 100.0,
        "calibration_pairs_used": req.calibration_pairs,
    }

    return SimulationSummary(
        config=req,
        execution_time_ms=round(elapsed_ms, 2),
        simulator_backend=str(sim_out["simulator_backend"]),
        total_pairs=req.num_pairs,
        attacked_pairs_count=int(sim_out["attacked_pairs_count"]),
        effective_attack_rate=float(sim_out["effective_attack_rate"]),
        qber_metrics={
            k: v
            for k, v in qber_metrics.items()
            if k != "sample_sifted_bits"
        },
        chsh_metrics=chsh_metrics,
        noise_baseline=noise_baseline_report,
        fixed_detection=fixed_decision,
        adaptive_detection=adaptive_decision,
        basis_breakdown=chsh_bundle["basis_breakdown"],
        sample_sifted_bits=qber_metrics["sample_sifted_bits"],
        circuit_summary={
            **sim_out["circuit_summary"],
            "num_circuit_batches": sim_out["num_circuit_batches"],
        },
    )


def run_parameter_sweep(req: SweepRequest) -> SweepResponse:
    """Sweep either depolarizing channel noise or attack probability."""
    t0 = time.perf_counter()
    points: List[SweepPoint] = []

    if req.sweep_type == "noise":
        grid = np.linspace(0.0, 0.20, req.points)
    else:
        grid = np.linspace(0.0, 1.0, req.points)

    for idx, val in enumerate(grid):
        val_f = float(round(float(val), 4))
        noise = val_f if req.sweep_type == "noise" else req.fixed_noise_level
        attack = req.fixed_attack_probability if req.sweep_type == "noise" else val_f

        sim_req = SimulationRequest(
            num_pairs=req.num_pairs,
            noise_level=noise,
            attack_probability=attack,
            seed=req.seed + idx * 17,
            fixed_threshold=req.fixed_threshold,
            calibration_pairs=800,
        )
        res = run_single_simulation(sim_req)
        points.append(
            SweepPoint(
                parameter_value=val_f,
                parameter_percent=round(val_f * 100.0, 2),
                qber_percent=round(res.qber_metrics.qber_percent, 3),
                baseline_qber_percent=round(res.noise_baseline.measured_baseline_qber_percent, 3),
                adaptive_threshold_percent=round(res.noise_baseline.adaptive_threshold_percent, 3),
                fixed_threshold_percent=round(req.fixed_threshold * 100.0, 2),
                chsh_s=round(res.chsh_metrics.s_value, 4),
                expected_chsh_s=round(res.noise_baseline.measured_baseline_chsh, 4),
                fixed_detected=res.fixed_detection.attack_detected,
                adaptive_detected=res.adaptive_detection.attack_detected,
                sifted_key_length=res.qber_metrics.sifted_key_length,
            )
        )

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    return SweepResponse(
        sweep_type=req.sweep_type,
        fixed_noise_level=req.fixed_noise_level,
        fixed_attack_probability=req.fixed_attack_probability,
        num_pairs=req.num_pairs,
        seed=req.seed,
        execution_time_ms=round(elapsed_ms, 2),
        points=points,
    )


def _compute_classifier_metrics(
    method: str,
    truths: List[bool],
    preds: List[bool],
) -> ClassifierMetrics:
    tp = sum(1 for y, p in zip(truths, preds) if y and p)
    fp = sum(1 for y, p in zip(truths, preds) if (not y) and p)
    tn = sum(1 for y, p in zip(truths, preds) if (not y) and (not p))
    fn = sum(1 for y, p in zip(truths, preds) if y and (not p))

    total = len(truths)
    accuracy = (tp + tn) / total if total > 0 else 0.0
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0
    fpr = fp / (fp + tn) if (fp + tn) > 0 else 0.0
    fnr = fn / (fn + tp) if (fn + tp) > 0 else 0.0

    return ClassifierMetrics(
        method="fixed" if method == "fixed" else "adaptive",
        accuracy=round(accuracy * 100.0, 2),
        precision=round(precision * 100.0, 2),
        recall=round(recall * 100.0, 2),
        f1_score=round(f1 * 100.0, 2),
        false_positive_rate=round(fpr * 100.0, 2),
        false_negative_rate=round(fnr * 100.0, 2),
        confusion_matrix=ConfusionMatrix(tp=tp, fp=fp, tn=tn, fn=fn),
    )


def run_benchmark_suite(req: BenchmarkRequest) -> BenchmarkResponse:
    """Benchmark Fixed 11% vs Adaptive detection across diverse noise/attack scenarios."""
    t0 = time.perf_counter()

    scenarios = [
        {"name": "Clean Channel (No Attack)", "noise": 0.00, "attack": 0.00, "truth": False},
        {"name": "Default Noise (No Attack)", "noise": 0.04, "attack": 0.00, "truth": False},
        {"name": "High Noise (No Attack)", "noise": 0.12, "attack": 0.00, "truth": False},
        {"name": "Severe Noise (No Attack)", "noise": 0.16, "attack": 0.00, "truth": False},
        {"name": "Low Noise + Subtle Attack", "noise": 0.01, "attack": 0.25, "truth": True},
        {"name": "Default Noise + 30% Attack", "noise": 0.04, "attack": 0.30, "truth": True},
        {"name": "Moderate Noise + 25% Attack", "noise": 0.05, "attack": 0.25, "truth": True},
        {"name": "Default Noise + 60% Attack", "noise": 0.04, "attack": 0.60, "truth": True},
    ]

    runs: List[BenchmarkRunRecord] = []
    truths: List[bool] = []
    fixed_preds: List[bool] = []
    adaptive_preds: List[bool] = []
    scenario_summary: List[Dict[str, object]] = []

    run_idx = 0
    for s_idx, sc in enumerate(scenarios):
        sc_fixed_ok = 0
        sc_adapt_ok = 0
        sc_qbers: List[float] = []
        sc_chsh: List[float] = []

        for r in range(req.runs_per_scenario):
            run_idx += 1
            seed = req.base_seed + s_idx * 100 + r * 7
            sim_req = SimulationRequest(
                num_pairs=req.num_pairs,
                noise_level=float(sc["noise"]),
                attack_probability=float(sc["attack"]),
                seed=seed,
                fixed_threshold=req.fixed_threshold,
                calibration_pairs=700,
            )
            res = run_single_simulation(sim_req)
            gt = bool(sc["truth"])
            f_det = res.fixed_detection.attack_detected
            a_det = res.adaptive_detection.attack_detected

            truths.append(gt)
            fixed_preds.append(f_det)
            adaptive_preds.append(a_det)

            if f_det == gt:
                sc_fixed_ok += 1
            if a_det == gt:
                sc_adapt_ok += 1

            sc_qbers.append(res.qber_metrics.qber_percent)
            sc_chsh.append(res.chsh_metrics.s_value)

            runs.append(
                BenchmarkRunRecord(
                    run_index=run_idx,
                    scenario_name=str(sc["name"]),
                    noise_level=float(sc["noise"]),
                    attack_probability=float(sc["attack"]),
                    ground_truth_attack=gt,
                    seed=seed,
                    qber_percent=round(res.qber_metrics.qber_percent, 2),
                    baseline_qber_percent=round(res.noise_baseline.measured_baseline_qber_percent, 2),
                    adaptive_threshold_percent=round(res.noise_baseline.adaptive_threshold_percent, 2),
                    chsh_s=round(res.chsh_metrics.s_value, 3),
                    fixed_detected=f_det,
                    adaptive_detected=a_det,
                    fixed_correct=(f_det == gt),
                    adaptive_correct=(a_det == gt),
                )
            )

        scenario_summary.append(
            {
                "scenario_name": sc["name"],
                "noise_percent": round(float(sc["noise"]) * 100.0, 1),
                "attack_percent": round(float(sc["attack"]) * 100.0, 1),
                "ground_truth": "Attack" if sc["truth"] else "Safe",
                "avg_qber_percent": round(float(np.mean(sc_qbers)), 2),
                "avg_chsh_s": round(float(np.mean(sc_chsh)), 3),
                "fixed_accuracy_percent": round(100.0 * sc_fixed_ok / req.runs_per_scenario, 1),
                "adaptive_accuracy_percent": round(100.0 * sc_adapt_ok / req.runs_per_scenario, 1),
            }
        )

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    return BenchmarkResponse(
        total_runs=len(runs),
        num_pairs_per_run=req.num_pairs,
        base_seed=req.base_seed,
        execution_time_ms=round(elapsed_ms, 2),
        fixed_metrics=_compute_classifier_metrics("fixed", truths, fixed_preds),
        adaptive_metrics=_compute_classifier_metrics("adaptive", truths, adaptive_preds),
        scenario_summary=scenario_summary,
        runs=runs,
    )


def get_circuit_preview() -> CircuitPreviewResponse:
    """Return representative Qiskit circuits for the Methodology & Simulator pages."""
    from qiskit.qasm3 import dumps as qasm3_dumps

    bell_qc = create_bell_pair_circuit(ALICE_BASES["A2"], BOB_BASES["B1"], name="e91_A2_B1")
    atk_qc = create_intercept_resend_circuit(
        ALICE_BASES["A2"],
        BOB_BASES["B1"],
        EVE_BASES["E1"],
        name="e91_intercept_resend",
    )

    return CircuitPreviewResponse(
        entangled_circuit_diagram=render_text_diagram(bell_qc),
        intercept_resend_circuit_diagram=render_text_diagram(atk_qc),
        openqasm3_entangled=qasm3_dumps(bell_qc),
        alice_angles_deg={k: round(math.degrees(v), 1) for k, v in ALICE_BASES.items()},
        bob_angles_deg={k: round(math.degrees(v), 1) for k, v in BOB_BASES.items()},
        sifted_basis_pairs=[[a, b] for a, b in SIFTED_BASIS_PAIRS],
        chsh_basis_pairs=[[a, b] for a, b in CHSH_BASIS_PAIRS],
    )

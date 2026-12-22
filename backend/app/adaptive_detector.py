"""Fixed vs. Adaptive Noise-Aware Eavesdropper Detection algorithms."""

from __future__ import annotations

import math
from typing import Dict


def evaluate_fixed_threshold_detector(
    observed_qber: float,
    chsh_s: float,
    expected_chsh_s: float,
    fixed_threshold: float = 0.11,
) -> Dict[str, object]:
    """Standard static threshold detector (e.g. 11% Shor-Preskill QBER bound)."""
    detected = observed_qber > fixed_threshold
    ratio = observed_qber / fixed_threshold if fixed_threshold > 0 else 0.0
    anomaly_score = min(1.0, max(0.0, ratio / 1.5))

    if detected:
        reason = (
            f"Observed QBER ({observed_qber * 100:.2f}%) exceeds static threshold "
            f"({fixed_threshold * 100:.1f}%)."
        )
        confidence = "High" if observed_qber > fixed_threshold + 0.03 else "Moderate"
    else:
        reason = (
            f"Observed QBER ({observed_qber * 100:.2f}%) remains below static threshold "
            f"({fixed_threshold * 100:.1f}%)."
        )
        confidence = "High" if observed_qber < fixed_threshold - 0.03 else "Low"

    return {
        "method": "fixed",
        "attack_detected": bool(detected),
        "key_accepted": bool(not detected),
        "threshold_used": float(fixed_threshold),
        "threshold_percent": float(fixed_threshold * 100.0),
        "observed_qber": float(observed_qber),
        "observed_qber_percent": float(observed_qber * 100.0),
        "baseline_qber": None,
        "baseline_qber_percent": None,
        "excess_qber": None,
        "chsh_s": float(chsh_s),
        "expected_chsh_s": float(expected_chsh_s),
        "anomaly_score": float(round(anomaly_score, 4)),
        "confidence_level": confidence,
        "reason": reason,
    }


def compute_adaptive_threshold_params(
    baseline_qber: float,
    sifted_key_length: int,
    calibration_sifted_total: int,
) -> Dict[str, float]:
    """Derive the adaptive QBER threshold from the measured channel noise baseline
    and finite-sample statistical uncertainty.
    """
    p_eff = max(baseline_qber, 0.004)
    n_sift = max(sifted_key_length, 50)
    n_cal = max(calibration_sifted_total, 50)

    combined_se = math.sqrt((p_eff * (1.0 - p_eff)) / n_sift + (p_eff * (1.0 - p_eff)) / n_cal)
    margin = max(0.015, 2.5 * combined_se + 0.004)
    adaptive_threshold = min(0.45, baseline_qber + margin)

    return {
        "combined_se": float(combined_se),
        "statistical_margin": float(margin),
        "adaptive_threshold": float(adaptive_threshold),
    }


def evaluate_adaptive_detector(
    observed_qber: float,
    sifted_key_length: int,
    baseline_qber: float,
    baseline_chsh: float,
    calibration_sifted_total: int,
    chsh_s: float,
    chsh_counts: Dict[str, int],
    e_values: Dict[str, float],
) -> Dict[str, object]:
    """Noise-aware adaptive eavesdropper detection combining:
    1. Excess QBER relative to the measured depolarizing noise baseline.
    2. Finite-sample z-score of QBER deviation.
    3. CHSH Bell parameter degradation (Delta S) relative to noisy baseline S.
    """
    params = compute_adaptive_threshold_params(
        baseline_qber=baseline_qber,
        sifted_key_length=sifted_key_length,
        calibration_sifted_total=calibration_sifted_total,
    )
    adaptive_threshold = params["adaptive_threshold"]
    combined_se = params["combined_se"]

    excess_qber = observed_qber - baseline_qber
    z_qber = excess_qber / combined_se if combined_se > 0 else 0.0

    # Estimate standard error of observed CHSH S across the 4 correlation terms
    s_var = 0.0
    for label in ("A1-B1", "A1-B3", "A3-B1", "A3-B3"):
        n_k = max(chsh_counts.get(label, 100), 20)
        e_k = e_values.get(label, 0.0)
        s_var += max(0.05, 1.0 - e_k * e_k) / n_k
    # Include calibration CHSH variance contribution
    s_se = math.sqrt(s_var * 1.8)
    delta_s = baseline_chsh - chsh_s
    z_chsh = delta_s / s_se if s_se > 0 else 0.0

    qber_trigger = observed_qber > adaptive_threshold
    joint_trigger = (z_qber > 2.0 and z_chsh > 1.8 and excess_qber > 0.012)
    bell_collapse_trigger = (chsh_s < 2.0 and baseline_chsh > 2.08 and excess_qber > 0.015)

    attack_detected = bool(qber_trigger or joint_trigger or bell_collapse_trigger)

    # Normalized anomaly score in [0, 1]
    raw_score = 0.60 * max(0.0, z_qber / 4.0) + 0.40 * max(0.0, z_chsh / 4.0)
    anomaly_score = float(round(min(1.0, max(0.0, raw_score)), 4))

    if attack_detected:
        triggers = []
        if qber_trigger:
            triggers.append(
                f"QBER ({observed_qber * 100:.2f}%) > adaptive threshold ({adaptive_threshold * 100:.2f}%)"
            )
        if joint_trigger:
            triggers.append(
                f"joint QBER+CHSH anomaly (z_QBER={z_qber:.2f}, z_CHSH={z_chsh:.2f})"
            )
        if bell_collapse_trigger:
            triggers.append(f"CHSH fell below classical bound ({chsh_s:.3f} < 2.000)")
        reason = (
            f"Noise-aware anomaly detected (+{excess_qber * 100:.2f}% excess QBER above "
            f"{baseline_qber * 100:.2f}% baseline; Delta S={delta_s:+.3f}): " + "; ".join(triggers) + "."
        )
        confidence = "High" if (z_qber > 3.2 or (qber_trigger and z_chsh > 2.0)) else "Moderate"
    else:
        reason = (
            f"Observed QBER ({observed_qber * 100:.2f}%) and CHSH S ({chsh_s:.3f}) align with "
            f"the measured noise baseline ({baseline_qber * 100:.2f}%, expected S={baseline_chsh:.3f}); "
            f"no eavesdropper signature."
        )
        confidence = "High" if observed_qber <= adaptive_threshold - 0.015 else "Moderate"

    return {
        "method": "adaptive",
        "attack_detected": attack_detected,
        "key_accepted": bool(not attack_detected),
        "threshold_used": float(adaptive_threshold),
        "threshold_percent": float(adaptive_threshold * 100.0),
        "observed_qber": float(observed_qber),
        "observed_qber_percent": float(observed_qber * 100.0),
        "baseline_qber": float(baseline_qber),
        "baseline_qber_percent": float(baseline_qber * 100.0),
        "excess_qber": float(excess_qber),
        "chsh_s": float(chsh_s),
        "expected_chsh_s": float(baseline_chsh),
        "anomaly_score": anomaly_score,
        "confidence_level": confidence,
        "reason": reason,
    }

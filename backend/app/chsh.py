"""CHSH Bell inequality parameter calculation for E91."""

from __future__ import annotations

import math
from typing import Dict, List

from app.measurement_engine import PairOutcome
from app.quantum_circuit import ALICE_BASES, BOB_BASES


def compute_chsh_and_basis_stats(
    outcomes: List[PairOutcome],
    expected_noisy_s: float,
) -> Dict[str, object]:
    """Compute expectation values E(a_i, b_j) for all 9 basis pairs and evaluate
    the CHSH Bell parameter S = |E(A1,B1) - E(A1,B3) + E(A3,B1) + E(A3,B3)|.
    """
    tallies: Dict[str, Dict[str, int]] = {}
    for a_key in ALICE_BASES:
        for b_key in BOB_BASES:
            tallies[f"{a_key}-{b_key}"] = {"total": 0, "matched": 0, "mismatched": 0}

    for item in outcomes:
        label = f"{item.alice_basis}-{item.bob_basis}"
        tallies[label]["total"] += 1
        if item.alice_bit == item.bob_bit:
            tallies[label]["matched"] += 1
        else:
            tallies[label]["mismatched"] += 1

    correlations: Dict[str, float] = {}
    basis_breakdown: List[Dict[str, object]] = []

    for a_key, a_rad in ALICE_BASES.items():
        for b_key, b_rad in BOB_BASES.items():
            label = f"{a_key}-{b_key}"
            stat = tallies[label]
            tot = stat["total"]
            corr = (stat["matched"] - stat["mismatched"]) / tot if tot > 0 else 0.0
            correlations[label] = float(corr)
            basis_breakdown.append(
                {
                    "pair_label": label,
                    "alice_angle_deg": round(math.degrees(a_rad), 1),
                    "bob_angle_deg": round(math.degrees(b_rad), 1),
                    "total_pairs": tot,
                    "matched_bits": stat["matched"],
                    "mismatched_bits": stat["mismatched"],
                    "correlation": round(float(corr), 4),
                }
            )

    e_a1_b1 = correlations["A1-B1"]
    e_a1_b3 = correlations["A1-B3"]
    e_a3_b1 = correlations["A3-B1"]
    e_a3_b3 = correlations["A3-B3"]

    s_value = abs(e_a1_b1 - e_a1_b3 + e_a3_b1 + e_a3_b3)
    counts_per_pair = {
        "A1-B1": tallies["A1-B1"]["total"],
        "A1-B3": tallies["A1-B3"]["total"],
        "A3-B1": tallies["A3-B1"]["total"],
        "A3-B3": tallies["A3-B3"]["total"],
    }

    return {
        "chsh": {
            "e_a1_b1": float(e_a1_b1),
            "e_a1_b3": float(e_a1_b3),
            "e_a3_b1": float(e_a3_b1),
            "e_a3_b3": float(e_a3_b3),
            "s_value": float(s_value),
            "classical_bound": 2.0,
            "quantum_bound": float(2.0 * math.sqrt(2.0)),
            "expected_noisy_s": float(expected_noisy_s),
            "bell_violated": bool(s_value > 2.0),
            "bell_degradation": float(expected_noisy_s - s_value),
            "counts_per_pair": counts_per_pair,
        },
        "basis_breakdown": basis_breakdown,
    }

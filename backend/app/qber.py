"""Quantum Bit Error Rate (QBER) and sifted key computation for E91."""

from __future__ import annotations

import math
from typing import Dict, List

from app.measurement_engine import PairOutcome
from app.quantum_circuit import SIFTED_BASIS_PAIRS


def compute_qber_metrics(outcomes: List[PairOutcome]) -> Dict[str, object]:
    """Sift matching-basis outcomes ((A2, B1) and (A3, B2)) and compute QBER."""
    sifted_set = set(SIFTED_BASIS_PAIRS)
    alice_sifted: List[int] = []
    bob_sifted: List[int] = []
    pair_counts: Dict[str, int] = {f"{a}-{b}": 0 for a, b in SIFTED_BASIS_PAIRS}
    errors = 0

    for item in outcomes:
        pair = (item.alice_basis, item.bob_basis)
        if pair in sifted_set:
            pair_counts[f"{pair[0]}-{pair[1]}"] += 1
            alice_sifted.append(item.alice_bit)
            bob_sifted.append(item.bob_bit)
            if item.alice_bit != item.bob_bit:
                errors += 1

    sifted_len = len(alice_sifted)
    total_pairs = len(outcomes)
    qber = errors / sifted_len if sifted_len > 0 else 0.0
    std_err = (
        math.sqrt(max(qber * (1.0 - qber), 1e-6) / sifted_len)
        if sifted_len > 0
        else 0.0
    )

    preview_len = min(48, sifted_len)
    alice_preview = "".join(str(b) for b in alice_sifted[:preview_len])
    bob_preview = "".join(str(b) for b in bob_sifted[:preview_len])
    error_mask = "".join(
        "." if alice_sifted[i] == bob_sifted[i] else "X" for i in range(preview_len)
    )

    return {
        "qber": float(qber),
        "qber_percent": float(qber * 100.0),
        "sifted_key_length": int(sifted_len),
        "error_bits": int(errors),
        "raw_key_match_rate": float(1.0 - qber),
        "std_error": float(std_err),
        "key_rate_fraction": float(sifted_len / total_pairs) if total_pairs > 0 else 0.0,
        "sifted_pair_counts": pair_counts,
        "sample_sifted_bits": {
            "alice": alice_preview,
            "bob": bob_preview,
            "mismatch_mask": error_mask,
        },
    }

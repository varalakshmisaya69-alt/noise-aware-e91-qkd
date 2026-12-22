"""Depolarizing quantum channel noise modelling and baseline estimation."""

from __future__ import annotations

import math
from typing import Dict, Tuple
import numpy as np
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

from app.quantum_circuit import ALICE_BASES, BOB_BASES, SIFTED_BASIS_PAIRS, create_bell_pair_circuit


def build_depolarizing_noise_model(noise_level: float) -> NoiseModel:
    """Construct a Qiskit Aer NoiseModel with symmetric single-qubit
    depolarizing noise applied to channel transmission (`id` gates).

    In Qiskit, depolarizing_error(p, 1) leaves the state untouched with
    probability (1 - p) and applies X, Y, or Z each with probability p/3.
    """
    noise_model = NoiseModel()
    if noise_level > 0.0:
        clamped = float(min(max(noise_level, 0.0), 0.75))
        depol_err = depolarizing_error(clamped, 1)
        noise_model.add_quantum_error(depol_err, ["id"], [0])
        noise_model.add_quantum_error(depol_err, ["id"], [1])
    return noise_model


def theoretical_qber_from_depolarizing_noise(noise_level: float) -> float:
    """Analytical QBER for |Phi+> with symmetric depolarizing_error(p, 1) on both channels.

    Each qubit retains correlation with factor (1 - 4p/3), so joint correlation
    E(theta, theta) = (1 - 4p/3)^2 and QBER = (1 - E)/2.
    """
    p = float(min(max(noise_level, 0.0), 0.75))
    correlation = (1.0 - (4.0 / 3.0) * p) ** 2
    return float(max(0.0, min(0.5, (1.0 - correlation) / 2.0)))


def theoretical_chsh_from_depolarizing_noise(noise_level: float) -> float:
    """Analytical CHSH S value for |Phi+> under symmetric depolarizing channel noise."""
    p = float(min(max(noise_level, 0.0), 0.75))
    correlation_factor = (1.0 - (4.0 / 3.0) * p) ** 2
    return float(2.0 * math.sqrt(2.0) * correlation_factor)


def measure_noise_baseline_with_aer(
    noise_level: float,
    calibration_pairs: int = 1000,
    seed: int = 2026,
) -> Dict[str, float]:
    """Measure the channel noise baseline empirically using Qiskit Aer
    on authenticated calibration Bell pairs (no eavesdropper present).
    """
    noise_model = build_depolarizing_noise_model(noise_level)
    simulator = AerSimulator(noise_model=noise_model)
    rng = np.random.default_rng(seed + 104729)

    # Split calibration budget across sifted key bases and CHSH test pairs
    sifted_shots_each = max(50, calibration_pairs // 4)
    chsh_shots_each = max(50, (calibration_pairs - 2 * sifted_shots_each) // 4)

    sifted_errors = 0
    sifted_total = 0

    for idx, (a_key, b_key) in enumerate(SIFTED_BASIS_PAIRS):
        qc = create_bell_pair_circuit(
            ALICE_BASES[a_key],
            BOB_BASES[b_key],
            name=f"calib_{a_key}_{b_key}",
        )
        result = simulator.run(
            qc,
            shots=sifted_shots_each,
            seed_simulator=int(rng.integers(1, 2_000_000_000)),
            optimization_level=0,
        ).result()
        counts = result.get_counts()
        for bitstring, count in counts.items():
            # Bitstring order in Qiskit is c[1]c[0] -> bob, alice
            cleaned = bitstring.replace(" ", "")
            bob_bit = int(cleaned[0])
            alice_bit = int(cleaned[1])
            sifted_total += count
            if alice_bit != bob_bit:
                sifted_errors += count

    chsh_pairs: Tuple[Tuple[str, str, int], ...] = (
        ("A1", "B1", 1),
        ("A1", "B3", -1),
        ("A3", "B1", 1),
        ("A3", "B3", 1),
    )
    chsh_s = 0.0
    for a_key, b_key, sign in chsh_pairs:
        qc = create_bell_pair_circuit(
            ALICE_BASES[a_key],
            BOB_BASES[b_key],
            name=f"calib_chsh_{a_key}_{b_key}",
        )
        result = simulator.run(
            qc,
            shots=chsh_shots_each,
            seed_simulator=int(rng.integers(1, 2_000_000_000)),
            optimization_level=0,
        ).result()
        counts = result.get_counts()
        same = 0
        diff = 0
        for bitstring, count in counts.items():
            cleaned = bitstring.replace(" ", "")
            if cleaned[0] == cleaned[1]:
                same += count
            else:
                diff += count
        total = same + diff
        corr = (same - diff) / total if total > 0 else 0.0
        chsh_s += sign * corr

    measured_qber = sifted_errors / sifted_total if sifted_total > 0 else 0.0
    return {
        "measured_baseline_qber": float(measured_qber),
        "measured_baseline_chsh": float(abs(chsh_s)),
        "theoretical_baseline_qber": theoretical_qber_from_depolarizing_noise(noise_level),
        "theoretical_baseline_chsh": theoretical_chsh_from_depolarizing_noise(noise_level),
        "calibration_sifted_total": int(sifted_total),
    }

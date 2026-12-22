"""Qiskit Aer simulation engine for E91 entangled pair generation and measurement."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from typing import Dict, List, Tuple
import numpy as np
from qiskit_aer import AerSimulator

from app.attack_model import EVE_BASES, create_intercept_resend_circuit
from app.noise_model import build_depolarizing_noise_model
from app.quantum_circuit import ALICE_BASES, BOB_BASES, create_bell_pair_circuit


@dataclass
class PairOutcome:
    pair_index: int
    alice_basis: str
    bob_basis: str
    alice_bit: int
    bob_bit: int
    attacked: bool
    eve_basis: str | None


def run_e91_aer_simulation(
    num_pairs: int,
    noise_level: float,
    attack_probability: float,
    seed: int,
) -> Dict[str, object]:
    """Simulate `num_pairs` E91 entangled pairs using Qiskit Aer.

    To combine genuine per-pair Qiskit circuit execution with high speed for
    5000+ entangled pairs, pairs are assigned random Alice/Bob bases and
    intercept-resend attack flags via a seeded RNG, grouped by identical
    circuit structure, and executed with `AerSimulator(..., memory=True)` so
    individual shot outcomes are mapped back to each pair index.
    """
    rng = np.random.default_rng(seed)
    alice_keys = list(ALICE_BASES.keys())
    bob_keys = list(BOB_BASES.keys())
    eve_keys = list(EVE_BASES.keys())

    alice_choices = rng.choice(alice_keys, size=num_pairs)
    bob_choices = rng.choice(bob_keys, size=num_pairs)
    attack_flags = rng.random(size=num_pairs) < attack_probability
    eve_choices = rng.choice(eve_keys, size=num_pairs)

    # Group pair indices by (alice_basis, bob_basis, attacked, eve_basis)
    groups: Dict[Tuple[str, str, bool, str | None], List[int]] = defaultdict(list)
    for idx in range(num_pairs):
        is_attacked = bool(attack_flags[idx])
        e_key = str(eve_choices[idx]) if is_attacked else None
        key = (str(alice_choices[idx]), str(bob_choices[idx]), is_attacked, e_key)
        groups[key].append(idx)

    noise_model = build_depolarizing_noise_model(noise_level)
    simulator = AerSimulator(noise_model=noise_model)

    outcomes: List[PairOutcome | None] = [None] * num_pairs
    sample_circuit_info: Dict[str, object] = {}

    # Execute each distinct Qiskit circuit batch on AerSimulator
    for (a_key, b_key, is_attacked, e_key), indices in groups.items():
        shots = len(indices)
        a_angle = ALICE_BASES[a_key]
        b_angle = BOB_BASES[b_key]

        if is_attacked and e_key is not None:
            qc = create_intercept_resend_circuit(
                alice_angle=a_angle,
                bob_angle=b_angle,
                eve_angle=EVE_BASES[e_key],
                name=f"e91_atk_{a_key}_{b_key}_{e_key}",
            )
        else:
            qc = create_bell_pair_circuit(
                alice_angle=a_angle,
                bob_angle=b_angle,
                name=f"e91_{a_key}_{b_key}",
            )

        if not sample_circuit_info and not is_attacked:
            sample_circuit_info = {
                "num_qubits": qc.num_qubits,
                "num_clbits": qc.num_clbits,
                "depth": qc.depth(),
                "ops": {str(k): int(v) for k, v in qc.count_ops().items()},
            }

        sim_seed = int(rng.integers(1, 2_000_000_000))
        job = simulator.run(
            qc,
            shots=shots,
            memory=True,
            seed_simulator=sim_seed,
            optimization_level=0,
        )
        memory_list = job.result().get_memory()

        for pair_idx, mem_str in zip(indices, memory_list):
            # When multiple classical registers exist (c and eve), Qiskit separates them by spaces
            # with the most recently added register first; `c` (Alice/Bob) is the last token.
            c_bits = mem_str.strip().split()[-1]
            # Inside register `c`, bitstring is c[1]c[0] -> Bob = c[1], Alice = c[0]
            bob_bit = int(c_bits[0])
            alice_bit = int(c_bits[1])
            outcomes[pair_idx] = PairOutcome(
                pair_index=pair_idx,
                alice_basis=a_key,
                bob_basis=b_key,
                alice_bit=alice_bit,
                bob_bit=bob_bit,
                attacked=is_attacked,
                eve_basis=e_key,
            )

    final_outcomes: List[PairOutcome] = [o for o in outcomes if o is not None]
    attacked_count = int(sum(1 for o in final_outcomes if o.attacked))

    return {
        "outcomes": final_outcomes,
        "attacked_pairs_count": attacked_count,
        "effective_attack_rate": attacked_count / num_pairs if num_pairs > 0 else 0.0,
        "num_circuit_batches": len(groups),
        "simulator_backend": "qiskit_aer.AerSimulator",
        "circuit_summary": sample_circuit_info,
    }

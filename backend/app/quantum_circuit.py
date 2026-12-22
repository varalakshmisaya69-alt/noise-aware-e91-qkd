"""Quantum circuit construction for the E91 entanglement-based QKD protocol."""

from __future__ import annotations

import math
from typing import Dict, List, Tuple
from qiskit import ClassicalRegister, QuantumCircuit, QuantumRegister

ALICE_BASES: Dict[str, float] = {
    "A1": 0.0,
    "A2": math.pi / 4.0,
    "A3": math.pi / 2.0,
}

BOB_BASES: Dict[str, float] = {
    "B1": math.pi / 4.0,
    "B2": math.pi / 2.0,
    "B3": 3.0 * math.pi / 4.0,
}

SIFTED_BASIS_PAIRS: List[Tuple[str, str]] = [
    ("A2", "B1"),
    ("A3", "B2"),
]

CHSH_BASIS_PAIRS: List[Tuple[str, str]] = [
    ("A1", "B1"),
    ("A1", "B3"),
    ("A3", "B1"),
    ("A3", "B3"),
]


def create_bell_pair_circuit(
    alice_angle: float,
    bob_angle: float,
    name: str = "e91_bell_pair",
) -> QuantumCircuit:
    """Create an E91 circuit preparing |Phi+> = (|00> + |11>)/sqrt(2),
    simulating quantum channel transmission with identity gates (where
    depolarizing channel noise acts), and measuring Alice & Bob in rotated bases.
    """
    qreg = QuantumRegister(2, "q")
    creg = ClassicalRegister(2, "c")
    qc = QuantumCircuit(qreg, creg, name=name)

    # Generate Bell state |Phi+>
    qc.h(qreg[0])
    qc.cx(qreg[0], qreg[1])
    qc.barrier(label="entangle")

    # Channel transmission gates (noise model attaches depolarizing errors here)
    qc.id(qreg[0])
    qc.id(qreg[1])
    qc.barrier(label="channel")

    # Basis rotation in the XZ-plane prior to computational Z-basis measurement
    if abs(alice_angle) > 1e-12:
        qc.ry(-alice_angle, qreg[0])
    if abs(bob_angle) > 1e-12:
        qc.ry(-bob_angle, qreg[1])

    qc.measure(qreg[0], creg[0])
    qc.measure(qreg[1], creg[1])
    return qc


def get_circuit_diagnostics(qc: QuantumCircuit) -> Dict[str, object]:
    """Return structural metadata for UI inspection."""
    ops = {str(k): int(v) for k, v in qc.count_ops().items()}
    return {
        "num_qubits": qc.num_qubits,
        "num_clbits": qc.num_clbits,
        "depth": qc.depth(),
        "gate_counts": ops,
        "bell_state": "|Phi+> = (|00> + |11>) / sqrt(2)",
    }


def render_text_diagram(qc: QuantumCircuit) -> str:
    """Render ASCII/UTF-8 circuit diagram string for inspection."""
    return str(qc.draw(output="text", fold=100))

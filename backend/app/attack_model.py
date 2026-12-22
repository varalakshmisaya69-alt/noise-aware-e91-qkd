"""Intercept-resend eavesdropping attack model implemented with Qiskit dynamic circuits."""

from __future__ import annotations

import math
from typing import Dict
from qiskit import ClassicalRegister, QuantumCircuit, QuantumRegister

EVE_BASES: Dict[str, float] = {
    "E1": 0.0,
    "E2": math.pi / 2.0,
}


def create_intercept_resend_circuit(
    alice_angle: float,
    bob_angle: float,
    eve_angle: float,
    name: str = "e91_intercept_resend",
) -> QuantumCircuit:
    """Create a Qiskit quantum circuit modelling Eve's intercept-resend attack.

    Workflow inside the quantum circuit:
    1. Source prepares |Phi+> = (|00> + |11>) / sqrt(2).
    2. First channel segment (`id` on both qubits) applies channel noise.
    3. Eve intercepts qubit 1 (Bob's photon), rotates by -eve_angle, measures
       into classical register `eve`, resets qubit 1, and re-prepares the
       post-measurement eigenstate |0> or |1> rotated by +eve_angle.
       This collapses entanglement and projects Alice's qubit as well.
    4. Bob receives the resent photon and measures in `bob_angle`, while
       Alice measures in `alice_angle`.
    """
    qreg = QuantumRegister(2, "q")
    c_alice_bob = ClassicalRegister(2, "c")
    c_eve = ClassicalRegister(1, "eve")
    qc = QuantumCircuit(qreg, c_alice_bob, c_eve, name=name)

    # 1. Entangled Bell pair generation
    qc.h(qreg[0])
    qc.cx(qreg[0], qreg[1])
    qc.barrier(label="entangle")

    # 2. Quantum channel transmission (noise model attaches here)
    qc.id(qreg[0])
    qc.id(qreg[1])
    qc.barrier(label="eve_intercept")

    # 3. Eve intercepts Bob's qubit, measures in eve_angle, and resends state
    if abs(eve_angle) > 1e-12:
        qc.ry(-eve_angle, qreg[1])
    qc.measure(qreg[1], c_eve[0])
    qc.reset(qreg[1])
    with qc.if_test((c_eve[0], 1)):
        qc.x(qreg[1])
    if abs(eve_angle) > 1e-12:
        qc.ry(eve_angle, qreg[1])
    qc.barrier(label="eve_resend")

    # 4. Alice and Bob perform E91 measurements
    if abs(alice_angle) > 1e-12:
        qc.ry(-alice_angle, qreg[0])
    if abs(bob_angle) > 1e-12:
        qc.ry(-bob_angle, qreg[1])

    qc.measure(qreg[0], c_alice_bob[0])
    qc.measure(qreg[1], c_alice_bob[1])
    return qc

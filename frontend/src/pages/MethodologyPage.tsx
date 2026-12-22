import type { CircuitPreviewResponse } from "../types/qkd";

interface MethodologyPageProps {
  circuitPreview: CircuitPreviewResponse | null;
}

export function MethodologyPage({ circuitPreview }: MethodologyPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Methodology &amp; Algorithm</h2>
        <p className="text-sm text-slate-400">
          Quantum circuit architecture, depolarizing noise characterization, intercept-resend attack modelling, and adaptive noise-aware detection formulation.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5 space-y-3">
          <h3 className="text-base font-semibold text-cyan-300">
            1. E91 Entangled State &amp; Measurement Bases
          </h3>
          <p className="text-xs leading-relaxed text-slate-300">
            The photon source prepares the Bell state{" "}
            <span className="font-mono text-cyan-200">|Phi+&gt; = (|00&gt; + |11&gt;) / sqrt(2)</span>{" "}
            using Hadamard (<span className="font-mono">H</span>) and Controlled-NOT (<span className="font-mono">CX</span>) gates in Qiskit.
          </p>
          <div className="rounded-xl border border-slate-800 bg-[#060d1f] p-3 font-mono text-xs text-slate-200 space-y-1">
            <div>Alice Angles: A1 = 0°, A2 = 45°, A3 = 90°</div>
            <div>Bob Angles  : B1 = 45°, B2 = 90°, B3 = 135°</div>
            <div className="text-cyan-300">Sifted Key  : (A2, B1) and (A3, B2)</div>
            <div className="text-amber-300">CHSH Test   : (A1, B1), (A1, B3), (A3, B1), (A3, B3)</div>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            XZ-plane projective measurements are implemented via{" "}
            <span className="font-mono text-cyan-200">Ry(-theta)</span> followed by computational Z-basis measurement, yielding correlation{" "}
            <span className="font-mono">E(theta_A, theta_B) = cos(theta_A - theta_B)</span>.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5 space-y-3">
          <h3 className="text-base font-semibold text-amber-300">
            2. Depolarizing Noise &amp; Intercept-Resend Attack
          </h3>
          <p className="text-xs leading-relaxed text-slate-300">
            Channel transmission is modelled by symmetric single-qubit depolarizing errors attached to channel identity gates in Qiskit Aer:
          </p>
          <div className="rounded-xl border border-slate-800 bg-[#060d1f] p-3 font-mono text-xs text-slate-200 space-y-1">
            <div>E_p(rho) = (1 - p) rho + (p / 3)(X rho X + Y rho Y + Z rho Z)</div>
            <div>QBER_theory(p) = [1 - (1 - 4p/3)^2] / 2</div>
            <div>S_theory(p)    = 2 * sqrt(2) * (1 - 4p/3)^2</div>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            For attacked pairs (probability <span className="font-mono">p_attack</span>), Eve performs a Qiskit dynamic mid-circuit measurement on Bob&apos;s qubit in a random basis{" "}
            <span className="font-mono">{`{0°, 90°}`}</span>, resets the qubit, and conditionally re-prepares the collapsed eigenstate via <span className="font-mono">if_test</span>.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-cyan-500/30 bg-[#0b1938] p-5 space-y-3">
        <h3 className="text-base font-semibold text-emerald-300">
          3. Adaptive Noise-Aware Eavesdropper Detection Algorithm
        </h3>
        <ol className="list-decimal space-y-2 pl-5 text-xs leading-relaxed text-slate-200">
          <li>
            <strong>Noise Baseline Calibration:</strong> Run authenticated calibration Bell pairs on the noisy Qiskit Aer channel without Eve to measure empirical baseline{" "}
            <span className="font-mono text-amber-300">QBER_base</span> and <span className="font-mono text-amber-300">S_base</span>.
          </li>
          <li>
            <strong>Adaptive Threshold Computation:</strong> Compute combined finite-sample standard error{" "}
            <span className="font-mono">SE = sqrt(p_eff(1 - p_eff)/N_sift + p_eff(1 - p_eff)/N_calib)</span> and set{" "}
            <span className="font-mono text-emerald-300">Threshold_adaptive = QBER_base + max(0.015, 2.5 * SE + 0.004)</span>.
          </li>
          <li>
            <strong>CHSH Bell Degradation Check:</strong> Evaluate{" "}
            <span className="font-mono">Delta_S = S_base - S_obs</span> normalized by the correlation variance <span className="font-mono">z_CHSH = Delta_S / SE_S</span>.
          </li>
          <li>
            <strong>Joint Decision Rule:</strong> Flag an eavesdropper if{" "}
            <span className="font-mono">QBER_obs &gt; Threshold_adaptive</span>, OR both QBER &amp; CHSH shift jointly (<span className="font-mono">z_QBER &gt; 2.0</span> &amp; <span className="font-mono">z_CHSH &gt; 1.8</span>), OR CHSH falls below the classical bound 2.0 while baseline <span className="font-mono">S_base &gt; 2.08</span>.
          </li>
        </ol>
      </div>

      {circuitPreview && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
            <h3 className="text-sm font-semibold text-white">
              Qiskit Entangled Bell Circuit (Unattacked)
            </h3>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-[#050b1a] p-4 font-mono text-xs text-cyan-200">
              {circuitPreview.entangled_circuit_diagram}
            </pre>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
            <h3 className="text-sm font-semibold text-white">
              Qiskit Intercept-Resend Circuit (Dynamic Mid-Circuit Measurement)
            </h3>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-[#050b1a] p-4 font-mono text-xs text-rose-200">
              {circuitPreview.intercept_resend_circuit_diagram}
            </pre>
          </div>
        </div>
      )}

      {circuitPreview && (
        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
          <h3 className="text-sm font-semibold text-white">OpenQASM 3 Circuit Export</h3>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-[#050b1a] p-4 font-mono text-xs text-indigo-200">
            {circuitPreview.openqasm3_entangled}
          </pre>
        </div>
      )}
    </div>
  );
}

import { AlertTriangle, CheckCircle, Cpu, ShieldCheck } from "lucide-react";

export function AssumptionsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Assumptions &amp; Limitations</h2>
        <p className="text-sm text-slate-400">
          Transparent engineering scope, simulation boundaries, and hardware disclaimers for academic evaluation.
        </p>
      </div>

      <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <h3 className="text-sm font-semibold text-amber-200">
              Quantum Hardware Disclaimer
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
              All quantum circuit executions in this project run locally on the{" "}
              <span className="font-mono font-semibold">Qiskit Aer (AerSimulator)</span> classical
              simulation engine. This system does <strong>not</strong> connect to or claim execution
              on physical superconducting, trapped-ion, or photonic quantum hardware.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5 space-y-3">
          <div className="flex items-center gap-2 text-cyan-300">
            <CheckCircle className="h-5 w-5" />
            <h3 className="font-semibold text-white">Key Modeling Assumptions</h3>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-slate-300">
            <li>
              <strong>Authenticated Classical Channel:</strong> Basis reconciliation and CHSH
              correlation announcement occur over an authenticated public classical channel, preventing
              man-in-the-middle impersonation on classical metadata.
            </li>
            <li>
              <strong>Ideal Detectors &amp; Photon-Pair Timing:</strong> Qubit detection efficiency
              is assumed to be 100% without dark counts, multi-photon emission, or fiber-loss
              erasure events; channel impairments are represented via depolarizing noise.
            </li>
            <li>
              <strong>Calibrated Noise Baseline:</strong> The adaptive detector assumes the channel
              noise baseline can be periodically characterized using authenticated calibration pairs
              prior to or interleaved with key exchange.
            </li>
            <li>
              <strong>Independent &amp; Identically Distributed (i.i.d.) Pairs:</strong> Noise and
              eavesdropping events act independently across individual Bell pairs, enabling batched
              Qiskit Aer circuit execution with <span className="font-mono">memory=True</span>.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5 space-y-3">
          <div className="flex items-center gap-2 text-rose-300">
            <Cpu className="h-5 w-5" />
            <h3 className="font-semibold text-white">Current System Limitations</h3>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-slate-300">
            <li>
              <strong>Noise Model Scope:</strong> Only symmetric depolarizing channel noise is
              modelled; amplitude damping, phase damping (T2 dephasing), and asymmetric fiber
              attenuation are not yet included.
            </li>
            <li>
              <strong>Attack Scope:</strong> Evaluates individual intercept-resend attacks in{" "}
              <span className="font-mono">{`{0°, 90°}`}</span> bases. Collective or coherent
              ancilla-entangling attacks are outside the current scope.
            </li>
            <li>
              <strong>Post-Processing Stage:</strong> The system outputs raw sifted bits and
              detection verdicts; classical Cascade error correction and Toeplitz privacy
              amplification are not executed on the bit stream.
            </li>
            <li>
              <strong>High-Noise Security Bound:</strong> While the adaptive detector avoids false
              eavesdropper alarms at high noise (&gt;11% QBER), real QKD deployments cannot extract
              secret keys when total QBER exceeds the Shor-Preskill asymptotic limit without
              advantage distillation.
            </li>
          </ul>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
        <div className="flex items-center gap-2 text-emerald-300">
          <ShieldCheck className="h-5 w-5" />
          <h3 className="font-semibold text-white">Recommended Future Extensions</h3>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs text-slate-300">
          <div className="rounded-xl border border-slate-800 bg-[#060d1f] p-3.5">
            <strong className="text-white">Realistic Noise Profiles</strong>
            <p className="mt-1 text-slate-400">
              Add thermal relaxation, amplitude/phase damping, and photon loss / detector dark count models in Qiskit Aer.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#060d1f] p-3.5">
            <strong className="text-white">Full Post-Processing</strong>
            <p className="mt-1 text-slate-400">
              Integrate LDPC/Cascade information reconciliation and universal hashing privacy amplification.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#060d1f] p-3.5">
            <strong className="text-white">Time-Varying Noise</strong>
            <p className="mt-1 text-slate-400">
              Use sliding-window EWMA baseline tracking to adapt to drifting optical fiber conditions in real time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

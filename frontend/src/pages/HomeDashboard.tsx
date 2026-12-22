import {
  Activity,
  ArrowRight,
  Atom,
  Cpu,
  KeyRound,
  Play,
  ShieldAlert,
  ShieldCheck,
  Waves,
} from "lucide-react";
import { StatCard } from "../components/StatCard";
import { StatusBadge } from "../components/StatusBadge";
import type { HealthInfo, PageId, SimulationRequest, SimulationSummary } from "../types/qkd";

interface HomeDashboardProps {
  health: HealthInfo | null;
  config: SimulationRequest;
  simulation: SimulationSummary | null;
  isSimulating: boolean;
  onRunDefault: () => void;
  onNavigate: (page: PageId) => void;
}

export function HomeDashboard({
  health,
  config,
  simulation,
  isSimulating,
  onRunDefault,
  onNavigate,
}: HomeDashboardProps) {
  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-[#0d1c3d] via-[#091530] to-[#060e22] p-6 shadow-2xl">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant="info" label="E91 Entanglement-Based QKD" />
              <StatusBadge variant="safe" label="Qiskit Aer Local Simulation" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Noise-Aware Entanglement-Based Quantum Key Distribution with Adaptive Eavesdropper Detection
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              End-to-end quantum protocol simulator built with Qiskit &amp; Qiskit Aer. Evaluates
              entangled Bell-pair distribution under depolarizing channel noise and intercept-resend
              attacks, combining Quantum Bit Error Rate (QBER), CHSH Bell inequality testing, and an
              adaptive noise-baseline detector against static 11% thresholding.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <button
              onClick={onRunDefault}
              disabled={isSimulating}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              <Play className="h-4 w-4" />
              {isSimulating ? "Simulating..." : "Run Qiskit Simulation"}
            </button>
            <button
              onClick={() => onNavigate("simulator")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0b1736] px-4 py-3 text-sm font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-white"
            >
              Configure Parameters <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Live Experimental Configuration & Metrics */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Live Qiskit Aer Session Readout
          </h3>
          {simulation && (
            <span className="font-mono text-xs text-slate-400">
              Executed in {simulation.execution_time_ms.toFixed(1)} ms ({simulation.circuit_summary.num_circuit_batches ?? "-"} circuit batches)
            </span>
          )}
        </div>

        {simulation ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Observed QBER"
              value={`${simulation.qber_metrics.qber_percent.toFixed(2)}%`}
              subtitle={`${simulation.qber_metrics.error_bits} errors / ${simulation.qber_metrics.sifted_key_length} sifted bits`}
              accent={simulation.qber_metrics.qber > 0.11 ? "rose" : "cyan"}
              icon={<Activity className="h-5 w-5" />}
            />
            <StatCard
              title="CHSH Bell Parameter (S)"
              value={simulation.chsh_metrics.s_value.toFixed(3)}
              subtitle={`Baseline S = ${simulation.noise_baseline.measured_baseline_chsh.toFixed(3)} | Classical <= 2.000`}
              accent={simulation.chsh_metrics.bell_violated ? "indigo" : "amber"}
              icon={<Waves className="h-5 w-5" />}
            />
            <StatCard
              title="Adaptive Threshold"
              value={`${simulation.noise_baseline.adaptive_threshold_percent.toFixed(2)}%`}
              subtitle={`Measured noise baseline: ${simulation.noise_baseline.measured_baseline_qber_percent.toFixed(2)}%`}
              accent="emerald"
              icon={<ShieldCheck className="h-5 w-5" />}
            />
            <StatCard
              title="Adaptive Detector Verdict"
              value={simulation.adaptive_detection.attack_detected ? "ATTACK DETECTED" : "CHANNEL SAFE"}
              subtitle={`Fixed 11%: ${simulation.fixed_detection.attack_detected ? "ATTACK" : "SAFE"} | Score ${simulation.adaptive_detection.anomaly_score.toFixed(2)}`}
              accent={simulation.adaptive_detection.attack_detected ? "rose" : "emerald"}
              icon={<ShieldAlert className="h-5 w-5" />}
            />
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-[#0a142d] p-8 text-center text-sm text-slate-400">
            Waiting for initial Qiskit Aer simulation result from the FastAPI backend...
          </div>
        )}
      </section>

      {/* Architecture & Protocol Pipeline Cards */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800/80 bg-[#0a142d] p-5">
          <div className="flex items-center gap-2.5 text-cyan-300">
            <Atom className="h-5 w-5" />
            <h4 className="font-semibold text-white">1. E91 Entanglement &amp; Noise</h4>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
            Generates {config.num_pairs} Bell pairs <span className="font-mono text-cyan-200">|Phi+&gt;</span> via
            Hadamard + CNOT gates in Qiskit, routed through symmetric depolarizing noise channels (
            <span className="font-mono text-amber-300">{(config.noise_level * 100).toFixed(1)}%</span>) simulated on{" "}
            <span className="font-mono text-slate-200">{health?.qiskit_aer_version ? `Aer ${health.qiskit_aer_version}` : "Qiskit Aer"}</span>.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0a142d] p-5">
          <div className="flex items-center gap-2.5 text-rose-300">
            <KeyRound className="h-5 w-5" />
            <h4 className="font-semibold text-white">2. Intercept-Resend &amp; CHSH</h4>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
            Eve intercepts qubits with probability{" "}
            <span className="font-mono text-rose-300">{(config.attack_probability * 100).toFixed(0)}%</span> using
            Qiskit mid-circuit measurement, reset, and conditional re-preparation. Sifted keys come from
            matching angles (45°, 90°), while CHSH verifies entanglement across 4 mismatched pairs.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0a142d] p-5">
          <div className="flex items-center gap-2.5 text-emerald-300">
            <Cpu className="h-5 w-5" />
            <h4 className="font-semibold text-white">3. Adaptive Noise-Aware Logic</h4>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
            Instead of a rigid 11% QBER cutoff that triggers false alarms on noisy links and misses
            subtle attacks on clean links, the adaptive detector calibrates the channel noise baseline
            and jointly tracks excess QBER and CHSH Bell degradation.
          </p>
        </div>
      </section>

      {/* Quick Navigation Matrix */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0a142d] p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Explore Project Modules
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              id: "simulator" as PageId,
              title: "E91 Quantum Simulator",
              desc: "Adjust entangled pairs, seed, noise, and attack probability in real time.",
            },
            {
              id: "results" as PageId,
              title: "Simulation Results & Graphs",
              desc: "Inspect 9-basis correlations, CHSH bounds, and live parameter sweeps.",
            },
            {
              id: "comparison" as PageId,
              title: "Fixed vs Adaptive Detection",
              desc: "Contrast static 11% thresholding against noise-aware adaptive detection.",
            },
            {
              id: "benchmark" as PageId,
              title: "Benchmark & Performance",
              desc: "Run multi-trial confusion matrices, F1-scores, FPR, and FNR evaluations.",
            },
            {
              id: "methodology" as PageId,
              title: "Methodology & Algorithm",
              desc: "View Qiskit circuit diagrams, OpenQASM 3, and mathematical formulations.",
            },
            {
              id: "assumptions" as PageId,
              title: "Assumptions & Limitations",
              desc: "Review hardware disclaimers, noise boundaries, and research scope.",
            },
          ].map((card) => (
            <button
              key={card.id}
              onClick={() => onNavigate(card.id)}
              className="group rounded-xl border border-slate-800 bg-[#060d1f] p-4 text-left transition hover:border-cyan-500/40 hover:bg-[#0b1633]"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white group-hover:text-cyan-300">
                  {card.title}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-cyan-300" />
              </div>
              <p className="mt-1.5 text-xs text-slate-400">{card.desc}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

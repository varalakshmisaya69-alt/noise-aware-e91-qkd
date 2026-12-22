import { useState } from "react";
import { Play, RotateCcw, Sliders, Sparkles } from "lucide-react";
import { StatCard } from "../components/StatCard";
import { StatusBadge } from "../components/StatusBadge";
import type { CircuitPreviewResponse, SimulationRequest, SimulationSummary } from "../types/qkd";

interface SimulatorPageProps {
  config: SimulationRequest;
  simulation: SimulationSummary | null;
  circuitPreview: CircuitPreviewResponse | null;
  isSimulating: boolean;
  onRunSimulation: (req: SimulationRequest) => void;
}

const DEFAULT_CONFIG: SimulationRequest = {
  num_pairs: 5000,
  noise_level: 0.04,
  attack_probability: 0.30,
  seed: 2026,
  fixed_threshold: 0.11,
  calibration_pairs: 1000,
};

export function SimulatorPage({
  config,
  simulation,
  circuitPreview,
  isSimulating,
  onRunSimulation,
}: SimulatorPageProps) {
  const [draft, setDraft] = useState<SimulationRequest>(config);

  const applyPreset = (preset: Partial<SimulationRequest>) => {
    const next = { ...DEFAULT_CONFIG, ...preset };
    setDraft(next);
    onRunSimulation(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">E91 Quantum Simulator</h2>
          <p className="text-sm text-slate-400">
            Configure entangled Bell pair generation, depolarizing channel noise, and Eve intercept-resend attacks executed on Qiskit Aer.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => applyPreset({ noise_level: 0.04, attack_probability: 0.30 })}
            className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
          >
            Default (4% Noise / 30% Attack)
          </button>
          <button
            onClick={() => applyPreset({ noise_level: 0.14, attack_probability: 0.0 })}
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
          >
            High Noise / No Eve (14% / 0%)
          </button>
          <button
            onClick={() => applyPreset({ noise_level: 0.01, attack_probability: 0.25 })}
            className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
          >
            Subtle Attack (1% / 25%)
          </button>
          <button
            onClick={() => applyPreset({ noise_level: 0.0, attack_probability: 0.0 })}
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
          >
            Ideal Channel (0% / 0%)
          </button>
        </div>
      </div>

      {/* Controls Form */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
            <Sliders className="h-4 w-4 text-cyan-400" />
            Experiment Parameters
          </div>

          <div className="space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label className="text-slate-300">Entangled Bell Pairs (N)</label>
                <span className="font-mono text-cyan-300">{draft.num_pairs}</span>
              </div>
              <input
                type="range"
                min={500}
                max={10000}
                step={250}
                value={draft.num_pairs}
                onChange={(e) => setDraft({ ...draft, num_pairs: Number(e.target.value) })}
                className="w-full accent-cyan-400"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label className="text-slate-300">Depolarizing Channel Noise (%)</label>
                <span className="font-mono text-amber-300">
                  {(draft.noise_level * 100).toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.25}
                step={0.005}
                value={draft.noise_level}
                onChange={(e) => setDraft({ ...draft, noise_level: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label className="text-slate-300">Intercept-Resend Attack Probability (%)</label>
                <span className="font-mono text-rose-300">
                  {(draft.attack_probability * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.attack_probability}
                onChange={(e) =>
                  setDraft({ ...draft, attack_probability: Number(e.target.value) })
                }
                className="w-full accent-rose-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Fixed QBER Threshold (%)
                </label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  step={0.5}
                  value={Number((draft.fixed_threshold * 100).toFixed(1))}
                  onChange={(e) =>
                    setDraft({ ...draft, fixed_threshold: Number(e.target.value) / 100 })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#060d1f] px-3 py-2 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Random Seed
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={draft.seed}
                  onChange={(e) => setDraft({ ...draft, seed: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-700 bg-[#060d1f] px-3 py-2 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label className="text-slate-300">Noise Baseline Calibration Pairs</label>
                <span className="font-mono text-emerald-300">{draft.calibration_pairs}</span>
              </div>
              <input
                type="range"
                min={400}
                max={3000}
                step={100}
                value={draft.calibration_pairs}
                onChange={(e) =>
                  setDraft({ ...draft, calibration_pairs: Number(e.target.value) })
                }
                className="w-full accent-emerald-400"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => onRunSimulation(draft)}
                disabled={isSimulating}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110 disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                {isSimulating ? "Running AerSimulator..." : "Execute Qiskit Simulation"}
              </button>
              <button
                onClick={() => {
                  setDraft(DEFAULT_CONFIG);
                  onRunSimulation(DEFAULT_CONFIG);
                }}
                disabled={isSimulating}
                title="Reset to default experimental configuration"
                className="rounded-xl border border-slate-700 bg-[#060d1f] px-3 py-2.5 text-slate-300 hover:border-slate-500 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Live Telemetry & Sifted Key Sample */}
        <div className="space-y-4 lg:col-span-7">
          {simulation && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <StatCard
                  title="Sifted Key Length"
                  value={`${simulation.qber_metrics.sifted_key_length} bits`}
                  subtitle={`Key rate: ${(simulation.qber_metrics.key_rate_fraction * 100).toFixed(1)}% of ${simulation.total_pairs} pairs`}
                  accent="cyan"
                />
                <StatCard
                  title="Intercepted Pairs"
                  value={`${simulation.attacked_pairs_count}`}
                  subtitle={`Effective attack rate: ${(simulation.effective_attack_rate * 100).toFixed(1)}%`}
                  accent="rose"
                />
                <StatCard
                  title="Measured QBER"
                  value={`${simulation.qber_metrics.qber_percent.toFixed(2)}%`}
                  subtitle={`Baseline: ${simulation.noise_baseline.measured_baseline_qber_percent.toFixed(2)}% | Excess: ${((simulation.adaptive_detection.excess_qber ?? 0) * 100).toFixed(2)}%`}
                  accent={simulation.adaptive_detection.attack_detected ? "rose" : "emerald"}
                />
                <StatCard
                  title="CHSH Bell Value (S)"
                  value={simulation.chsh_metrics.s_value.toFixed(4)}
                  subtitle={`Expected noisy S: ${simulation.noise_baseline.measured_baseline_chsh.toFixed(4)}`}
                  accent={simulation.chsh_metrics.bell_violated ? "indigo" : "amber"}
                />
              </div>

              {/* Dual Detector Status */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-[#0a142d] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Fixed {(simulation.fixed_detection.threshold_percent).toFixed(0)}% Detector
                    </span>
                    <StatusBadge
                      variant={simulation.fixed_detection.attack_detected ? "danger" : "safe"}
                      label={simulation.fixed_detection.attack_detected ? "Attack Flagged" : "Key Accepted"}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {simulation.fixed_detection.reason}
                  </p>
                </div>

                <div className="rounded-xl border border-cyan-500/30 bg-[#0b1938] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                      Adaptive Noise-Aware Detector
                    </span>
                    <StatusBadge
                      variant={simulation.adaptive_detection.attack_detected ? "danger" : "safe"}
                      label={simulation.adaptive_detection.attack_detected ? "Attack Flagged" : "Key Accepted"}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {simulation.adaptive_detection.reason}
                  </p>
                </div>
              </div>

              {/* Sifted Key Bit Stream Preview */}
              <div className="rounded-xl border border-slate-800 bg-[#0a142d] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                    <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                    First 48 Sifted Key Bits (Qiskit Aer Shots)
                  </div>
                  <span className="text-[11px] text-slate-400">
                    X = Bit Mismatch (Noise / Eve)
                  </span>
                </div>
                <div className="space-y-1 overflow-x-auto rounded-lg border border-slate-800 bg-[#050b1a] p-3 font-mono text-xs">
                  <div className="text-cyan-300">
                    Alice: {simulation.sample_sifted_bits.alice}
                  </div>
                  <div className="text-indigo-300">
                    Bob  : {simulation.sample_sifted_bits.bob}
                  </div>
                  <div className="text-rose-400">
                    Diff : {simulation.sample_sifted_bits.mismatch_mask}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Live Circuit Inspector */}
      {circuitPreview && (
        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Active Qiskit Quantum Circuit (Entangled Pair A2-B1)
          </h3>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-[#050b1a] p-4 font-mono text-xs text-cyan-200">
            {circuitPreview.entangled_circuit_diagram}
          </pre>
        </div>
      )}
    </div>
  );
}

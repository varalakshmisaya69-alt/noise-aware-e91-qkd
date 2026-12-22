import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RefreshCw } from "lucide-react";
import { runSweep } from "../services/api";
import type { SimulationRequest, SimulationSummary, SweepResponse } from "../types/qkd";

interface ResultsGraphsPageProps {
  config: SimulationRequest;
  simulation: SimulationSummary | null;
}

export function ResultsGraphsPage({ config, simulation }: ResultsGraphsPageProps) {
  const [noiseSweep, setNoiseSweep] = useState<SweepResponse | null>(null);
  const [attackSweep, setAttackSweep] = useState<SweepResponse | null>(null);
  const [loadingSweeps, setLoadingSweeps] = useState(false);
  const [sweepError, setSweepError] = useState<string | null>(null);

  const loadSweeps = async () => {
    setLoadingSweeps(true);
    setSweepError(null);
    try {
      const [nRes, aRes] = await Promise.all([
        runSweep({
          sweep_type: "noise",
          num_pairs: 2500,
          fixed_noise_level: config.noise_level,
          fixed_attack_probability: 0.0,
          seed: config.seed,
          fixed_threshold: config.fixed_threshold,
          points: 9,
        }),
        runSweep({
          sweep_type: "attack",
          num_pairs: 2500,
          fixed_noise_level: config.noise_level,
          fixed_attack_probability: config.attack_probability,
          seed: config.seed,
          fixed_threshold: config.fixed_threshold,
          points: 9,
        }),
      ]);
      setNoiseSweep(nRes);
      setAttackSweep(aRes);
    } catch (err) {
      setSweepError(err instanceof Error ? err.message : "Failed to run sweeps");
    } finally {
      setLoadingSweeps(false);
    }
  };

  useEffect(() => {
    void loadSweeps();
  }, [config.noise_level, config.seed, config.fixed_threshold]);

  const chshTermsData = simulation
    ? [
        { term: "E(A1, B1) [0°, 45°]", value: Number(simulation.chsh_metrics.e_a1_b1.toFixed(4)) },
        { term: "E(A1, B3) [0°, 135°]", value: Number(simulation.chsh_metrics.e_a1_b3.toFixed(4)) },
        { term: "E(A3, B1) [90°, 45°]", value: Number(simulation.chsh_metrics.e_a3_b1.toFixed(4)) },
        { term: "E(A3, B3) [90°, 135°]", value: Number(simulation.chsh_metrics.e_a3_b3.toFixed(4)) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Simulation Results &amp; Graphs</h2>
          <p className="text-sm text-slate-400">
            Recharts visualizations generated directly from live Qiskit Aer measurements and multi-point parameter sweeps.
          </p>
        </div>
        <button
          onClick={() => void loadSweeps()}
          disabled={loadingSweeps}
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingSweeps ? "animate-spin" : ""}`} />
          {loadingSweeps ? "Running Qiskit Sweeps..." : "Re-run Parameter Sweeps"}
        </button>
      </div>

      {sweepError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {sweepError}
        </div>
      )}

      {/* Row 1: Current Simulation Basis Breakdown & CHSH Terms */}
      {simulation && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
            <h3 className="text-sm font-semibold text-white">
              All 9 E91 Basis-Pair Correlations E(Ai, Bj)
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              A2-B1 and A3-B2 form the sifted key (expected correlation near +1.0 minus noise/attack).
            </p>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={simulation.basis_breakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="pair_label" stroke="#94a3b8" fontSize={12} />
                  <YAxis domain={[-1, 1]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#060d1f",
                      borderColor: "#1e356b",
                      color: "#e2e8f0",
                    }}
                  />
                  <ReferenceLine y={0} stroke="#475569" />
                  <Bar dataKey="correlation" name="Correlation E(a,b)" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
            <h3 className="text-sm font-semibold text-white">
              CHSH Four Correlation Components (S = {simulation.chsh_metrics.s_value.toFixed(3)})
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              S = |E(A1,B1) - E(A1,B3) + E(A3,B1) + E(A3,B3)| (Classical limit 2.0, Tsirelson 2.828).
            </p>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chshTermsData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="term" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[-1, 1]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#060d1f",
                      borderColor: "#1e356b",
                      color: "#e2e8f0",
                    }}
                  />
                  <ReferenceLine y={0} stroke="#475569" />
                  <Bar dataKey="value" name="CHSH Component" fill="#818cf8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Row 2: Sweeps */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
          <h3 className="text-sm font-semibold text-white">
            QBER vs Depolarizing Channel Noise (0% – 20%, No Attack)
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Demonstrates how the Adaptive Threshold tracks the noise baseline while Fixed 11% crosses into false alarms above ~8.5% noise.
          </p>
          <div className="mt-4 h-72">
            {noiseSweep ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={noiseSweep.points}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="parameter_percent"
                    stroke="#94a3b8"
                    fontSize={12}
                    unit="%"
                  />
                  <YAxis stroke="#94a3b8" fontSize={12} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#060d1f",
                      borderColor: "#1e356b",
                      color: "#e2e8f0",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="qber_percent"
                    name="Observed QBER (%)"
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="adaptive_threshold_percent"
                    name="Adaptive Threshold (%)"
                    stroke="#34d399"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                  />
                  <Line
                    type="monotone"
                    dataKey="fixed_threshold_percent"
                    name="Fixed Threshold (%)"
                    stroke="#fb7185"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Loading Qiskit Aer noise sweep...
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
          <h3 className="text-sm font-semibold text-white">
            CHSH S &amp; QBER vs Attack Probability (at {(config.noise_level * 100).toFixed(1)}% Noise)
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Intercept-resend destroys entanglement: CHSH S drops below 2.0 while QBER climbs linearly.
          </p>
          <div className="mt-4 h-72">
            {attackSweep ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={attackSweep.points}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="parameter_percent"
                    stroke="#94a3b8"
                    fontSize={12}
                    unit="%"
                  />
                  <YAxis yAxisId="left" stroke="#22d3ee" fontSize={12} unit="%" />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 3]}
                    stroke="#fbbf24"
                    fontSize={12}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#060d1f",
                      borderColor: "#1e356b",
                      color: "#e2e8f0",
                    }}
                  />
                  <Legend />
                  <ReferenceLine yAxisId="right" y={2.0} stroke="#f43f5e" strokeDasharray="4 4" />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="qber_percent"
                    name="Observed QBER (%)"
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="chsh_s"
                    name="CHSH S Value"
                    stroke="#fbbf24"
                    strokeWidth={2.5}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Loading Qiskit Aer attack sweep...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

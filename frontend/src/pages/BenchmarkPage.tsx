import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Play, Trophy } from "lucide-react";
import { StatCard } from "../components/StatCard";
import { StatusBadge } from "../components/StatusBadge";
import { runBenchmark } from "../services/api";
import type { BenchmarkResponse, SimulationRequest } from "../types/qkd";

interface BenchmarkPageProps {
  config: SimulationRequest;
}

export function BenchmarkPage({ config }: BenchmarkPageProps) {
  const [runsPerScenario, setRunsPerScenario] = useState(4);
  const [pairsPerRun, setPairsPerRun] = useState(2500);
  const [benchmark, setBenchmark] = useState<BenchmarkResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const executeBenchmark = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await runBenchmark({
        runs_per_scenario: runsPerScenario,
        num_pairs: pairsPerRun,
        base_seed: config.seed,
        fixed_threshold: config.fixed_threshold,
      });
      setBenchmark(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Benchmark execution failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void executeBenchmark();
  }, []);

  const metricsChartData = benchmark
    ? [
        {
          metric: "Accuracy",
          Fixed: benchmark.fixed_metrics.accuracy,
          Adaptive: benchmark.adaptive_metrics.accuracy,
        },
        {
          metric: "Precision",
          Fixed: benchmark.fixed_metrics.precision,
          Adaptive: benchmark.adaptive_metrics.precision,
        },
        {
          metric: "Recall",
          Fixed: benchmark.fixed_metrics.recall,
          Adaptive: benchmark.adaptive_metrics.recall,
        },
        {
          metric: "F1-Score",
          Fixed: benchmark.fixed_metrics.f1_score,
          Adaptive: benchmark.adaptive_metrics.f1_score,
        },
        {
          metric: "False Pos. Rate",
          Fixed: benchmark.fixed_metrics.false_positive_rate,
          Adaptive: benchmark.adaptive_metrics.false_positive_rate,
        },
        {
          metric: "False Neg. Rate",
          Fixed: benchmark.fixed_metrics.false_negative_rate,
          Adaptive: benchmark.adaptive_metrics.false_negative_rate,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Benchmark &amp; Performance Analysis</h2>
          <p className="text-sm text-slate-400">
            Multi-trial evaluation across 8 channel noise &amp; attack regimes using Qiskit Aer with confusion matrices and classification metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            Runs/Scenario:
            <select
              value={runsPerScenario}
              onChange={(e) => setRunsPerScenario(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-[#0a142d] px-2.5 py-1.5 font-mono text-white"
            >
              <option value={2}>2 (16 runs)</option>
              <option value={4}>4 (32 runs)</option>
              <option value={6}>6 (48 runs)</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            Pairs/Run:
            <select
              value={pairsPerRun}
              onChange={(e) => setPairsPerRun(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-[#0a142d] px-2.5 py-1.5 font-mono text-white"
            >
              <option value={1500}>1500</option>
              <option value={2500}>2500</option>
              <option value={4000}>4000</option>
            </select>
          </label>
          <button
            onClick={() => void executeBenchmark()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:brightness-110 disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" />
            {loading ? "Benchmarking..." : "Run Multi-Trial Benchmark"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {benchmark ? (
        <>
          {/* Summary KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Adaptive Accuracy"
              value={`${benchmark.adaptive_metrics.accuracy.toFixed(1)}%`}
              subtitle={`F1-Score: ${benchmark.adaptive_metrics.f1_score.toFixed(1)}% | ${benchmark.total_runs} Qiskit runs`}
              accent="emerald"
              icon={<Trophy className="h-5 w-5" />}
            />
            <StatCard
              title="Fixed 11% Accuracy"
              value={`${benchmark.fixed_metrics.accuracy.toFixed(1)}%`}
              subtitle={`F1-Score: ${benchmark.fixed_metrics.f1_score.toFixed(1)}%`}
              accent="amber"
            />
            <StatCard
              title="False Positive Rate"
              value={`${benchmark.adaptive_metrics.false_positive_rate.toFixed(1)}%`}
              subtitle={`vs Fixed 11% FPR: ${benchmark.fixed_metrics.false_positive_rate.toFixed(1)}%`}
              accent="cyan"
            />
            <StatCard
              title="False Negative Rate"
              value={`${benchmark.adaptive_metrics.false_negative_rate.toFixed(1)}%`}
              subtitle={`vs Fixed 11% FNR: ${benchmark.fixed_metrics.false_negative_rate.toFixed(1)}%`}
              accent="indigo"
            />
          </div>

          {/* Metrics Chart & Confusion Matrices */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5 lg:col-span-7">
              <h3 className="text-sm font-semibold text-white">
                Classification Performance: Fixed 11% vs Adaptive (%)
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Completed {benchmark.total_runs} runs in {(benchmark.execution_time_ms / 1000).toFixed(2)}s on Qiskit Aer.
              </p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metricsChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="metric" stroke="#94a3b8" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#060d1f",
                        borderColor: "#1e356b",
                        color: "#e2e8f0",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="Fixed" name="Fixed 11% QBER" fill="#fb7185" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Adaptive" name="Adaptive Noise-Aware" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              {[
                { label: "Adaptive Noise-Aware Confusion Matrix", m: benchmark.adaptive_metrics, highlight: true },
                { label: "Fixed 11% QBER Confusion Matrix", m: benchmark.fixed_metrics, highlight: false },
              ].map((block) => (
                <div
                  key={block.label}
                  className={`rounded-2xl border p-4 ${
                    block.highlight
                      ? "border-cyan-500/35 bg-[#0b1938]"
                      : "border-slate-800 bg-[#0a142d]"
                  }`}
                >
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    {block.label}
                  </h4>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-center font-mono text-xs">
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                      <div className="text-[10px] text-emerald-300">True Positive (TP)</div>
                      <div className="mt-1 text-lg font-bold text-white">
                        {block.m.confusion_matrix.tp}
                      </div>
                    </div>
                    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5">
                      <div className="text-[10px] text-rose-300">False Positive (FP)</div>
                      <div className="mt-1 text-lg font-bold text-white">
                        {block.m.confusion_matrix.fp}
                      </div>
                    </div>
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5">
                      <div className="text-[10px] text-amber-300">False Negative (FN)</div>
                      <div className="mt-1 text-lg font-bold text-white">
                        {block.m.confusion_matrix.fn}
                      </div>
                    </div>
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-2.5">
                      <div className="text-[10px] text-cyan-300">True Negative (TN)</div>
                      <div className="mt-1 text-lg font-bold text-white">
                        {block.m.confusion_matrix.tn}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scenario Breakdown Table */}
          <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-5">
            <h3 className="text-sm font-semibold text-white">Scenario-by-Scenario Breakdown</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-4">Scenario</th>
                    <th className="py-2 pr-4">Noise</th>
                    <th className="py-2 pr-4">Attack</th>
                    <th className="py-2 pr-4">Ground Truth</th>
                    <th className="py-2 pr-4">Avg QBER</th>
                    <th className="py-2 pr-4">Avg CHSH S</th>
                    <th className="py-2 pr-4">Fixed Acc.</th>
                    <th className="py-2 pr-4">Adaptive Acc.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {benchmark.scenario_summary.map((row) => (
                    <tr key={row.scenario_name} className="hover:bg-slate-800/30">
                      <td className="py-2 pr-4 font-sans font-medium text-slate-200">
                        {row.scenario_name}
                      </td>
                      <td className="py-2 pr-4 text-amber-300">{row.noise_percent}%</td>
                      <td className="py-2 pr-4 text-rose-300">{row.attack_percent}%</td>
                      <td className="py-2 pr-4">
                        <StatusBadge
                          variant={row.ground_truth === "Attack" ? "danger" : "safe"}
                          label={row.ground_truth}
                        />
                      </td>
                      <td className="py-2 pr-4 text-cyan-300">{row.avg_qber_percent}%</td>
                      <td className="py-2 pr-4 text-indigo-300">{row.avg_chsh_s}</td>
                      <td className="py-2 pr-4 text-slate-300">{row.fixed_accuracy_percent}%</td>
                      <td className="py-2 pr-4 font-semibold text-emerald-300">
                        {row.adaptive_accuracy_percent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-[#0a142d] p-10 text-center text-sm text-slate-400">
          Running Qiskit Aer multi-trial benchmark suite...
        </div>
      )}
    </div>
  );
}

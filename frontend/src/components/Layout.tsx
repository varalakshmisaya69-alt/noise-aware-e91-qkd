import type { ReactNode } from "react";
import {
  Activity,
  Atom,
  BarChart3,
  BookOpen,
  GitCompare,
  Home,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { HealthInfo, PageId, SimulationRequest } from "../types/qkd";

interface LayoutProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  health: HealthInfo | null;
  backendError: string | null;
  config: SimulationRequest;
  isSimulating: boolean;
  onRetryHealth: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: PageId; label: string; icon: ReactNode }[] = [
  { id: "home", label: "Home Dashboard", icon: <Home className="h-4 w-4" /> },
  { id: "simulator", label: "E91 Quantum Simulator", icon: <Atom className="h-4 w-4" /> },
  { id: "results", label: "Simulation Results & Graphs", icon: <BarChart3 className="h-4 w-4" /> },
  { id: "comparison", label: "Fixed vs Adaptive Detection", icon: <GitCompare className="h-4 w-4" /> },
  { id: "benchmark", label: "Benchmark & Performance", icon: <Activity className="h-4 w-4" /> },
  { id: "methodology", label: "Methodology & Algorithm", icon: <BookOpen className="h-4 w-4" /> },
  { id: "assumptions", label: "Assumptions & Limitations", icon: <Info className="h-4 w-4" /> },
];

export function Layout({
  activePage,
  onNavigate,
  health,
  backendError,
  config,
  isSimulating,
  onRetryHealth,
  children,
}: LayoutProps) {
  return (
    <div className="flex min-h-screen bg-[#060d1f] text-slate-100">
      {/* Sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-slate-800/80 bg-[#081229] lg:flex">
        <div className="border-b border-slate-800/80 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Atom className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                B.Tech CSE Final Year
              </p>
              <h1 className="text-sm font-bold leading-tight text-white">
                Noise-Aware E91 QKD
              </h1>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Adaptive Eavesdropper Detection via Qiskit Aer Entanglement Simulation
          </p>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const active = item.id === activePage;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-all ${
                  active
                    ? "border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 shadow-sm"
                    : "border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-100"
                }`}
              >
                <span className={active ? "text-cyan-300" : "text-slate-500"}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 text-xs">
          <div className="rounded-lg border border-slate-800 bg-[#050b1a] p-3">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-300">Qiskit Aer Backend</span>
              {health ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" /> Live
                </span>
              ) : (
                <button
                  onClick={onRetryHealth}
                  className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300"
                >
                  <ShieldAlert className="h-3.5 w-3.5" /> Retry
                </button>
              )}
            </div>
            {health ? (
              <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-400">
                <div>Qiskit: v{health.qiskit_version}</div>
                <div>Aer: v{health.qiskit_aer_version}</div>
                <div className="text-[10px] text-cyan-400/80">Local AerSimulator</div>
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-rose-300">
                {backendError || "Connecting to FastAPI backend..."}
              </p>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#081229]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 lg:hidden">
              <Atom className="h-5 w-5 text-cyan-400" />
              <span className="text-sm font-bold text-white">Noise-Aware E91 QKD</span>
            </div>

            <div className="hidden items-center gap-2 text-xs text-slate-300 sm:flex">
              <span className="rounded-md border border-slate-700/80 bg-navy-950 px-2.5 py-1 font-mono">
                Pairs: <strong className="text-cyan-300">{config.num_pairs}</strong>
              </span>
              <span className="rounded-md border border-slate-700/80 bg-navy-950 px-2.5 py-1 font-mono">
                Noise: <strong className="text-amber-300">{(config.noise_level * 100).toFixed(1)}%</strong>
              </span>
              <span className="rounded-md border border-slate-700/80 bg-navy-950 px-2.5 py-1 font-mono">
                Attack: <strong className="text-rose-300">{(config.attack_probability * 100).toFixed(0)}%</strong>
              </span>
              <span className="rounded-md border border-slate-700/80 bg-navy-950 px-2.5 py-1 font-mono">
                Seed: <strong className="text-indigo-300">{config.seed}</strong>
              </span>
            </div>

            <div className="flex items-center gap-3">
              {isSimulating && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Executing Qiskit Aer...
                </span>
              )}
              <span className="rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-[11px] text-slate-300">
                Simulator Only (No Quantum Hardware)
              </span>
            </div>
          </div>

          {/* Mobile Nav */}
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  item.id === activePage
                    ? "bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40"
                    : "bg-slate-900/70 text-slate-400"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {backendError && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              <div>
                <strong>Backend Connection Issue:</strong> {backendError}. Ensure FastAPI is running on port 8000.
              </div>
              <button
                onClick={onRetryHealth}
                className="rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1 text-xs font-semibold hover:bg-rose-500/30"
              >
                Reconnect
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

import type { ReactNode } from "react";

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  accent?: "cyan" | "emerald" | "amber" | "rose" | "indigo" | "slate";
  icon?: ReactNode;
}

const ACCENT_MAP: Record<NonNullable<StatCardProps["accent"]>, string> = {
  cyan: "border-cyan-500/30 bg-gradient-to-br from-[#0e1d3d] to-[#0a142c]",
  emerald: "border-emerald-500/30 bg-gradient-to-br from-[#0c2235] to-[#0a142c]",
  amber: "border-amber-500/30 bg-gradient-to-br from-[#1f1e35] to-[#0a142c]",
  rose: "border-rose-500/30 bg-gradient-to-br from-[#231532] to-[#0a142c]",
  indigo: "border-indigo-500/30 bg-gradient-to-br from-[#131e44] to-[#0a142c]",
  slate: "border-slate-700/60 bg-gradient-to-br from-[#0e1b38] to-[#091227]",
};

export function StatCard({
  title,
  value,
  subtitle,
  accent = "slate",
  icon,
}: StatCardProps) {
  return (
    <div
      className={`rounded-xl border p-4 shadow-lg shadow-black/25 transition-colors ${ACCENT_MAP[accent]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
          )}
        </div>
        {icon && (
          <div className="rounded-lg border border-slate-700/60 bg-navy-950/60 p-2 text-cyan-300">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

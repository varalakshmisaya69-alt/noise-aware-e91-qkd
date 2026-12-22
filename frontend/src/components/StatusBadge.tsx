interface StatusBadgeProps {
  variant: "safe" | "danger" | "warning" | "info";
  label: string;
}

const VARIANT_CLASSES: Record<StatusBadgeProps["variant"], string> = {
  safe: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  danger: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  warning: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  info: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
};

export function StatusBadge({ variant, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${VARIANT_CLASSES[variant]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

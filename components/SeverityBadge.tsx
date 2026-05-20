import { Activity, AlertTriangle, ShieldCheck } from "lucide-react";
import type { Severity } from "@/lib/emergency";

const severityStyles: Record<Severity, string> = {
  Low: "border-emerald-400/35 bg-emerald-400/10 text-emerald-100 shadow-emerald-500/10",
  Medium: "border-amber-300/40 bg-amber-300/10 text-amber-100 shadow-amber-500/15",
  Critical: "border-red-400/50 bg-red-500/15 text-red-50 shadow-red-500/30",
};

const icons = {
  Low: ShieldCheck,
  Medium: Activity,
  Critical: AlertTriangle,
};

export function SeverityBadge({
  severity,
  compact = false,
}: {
  severity: Severity;
  compact?: boolean;
}) {
  const Icon = icons[severity];

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-md border font-semibold shadow-lg ${
        compact ? "px-2.5 py-1 text-xs" : "px-3 py-2 text-sm"
      } ${severityStyles[severity]} ${severity === "Critical" ? "critical-pulse" : ""}`}
    >
      <Icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden={true} />
      {severity}
    </span>
  );
}

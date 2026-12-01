import type { ReactNode } from "react";

export function StatCard({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: "red" }) {
  return (
    <div className="rounded-sm border border-rule-strong bg-sheet p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 font-serif text-4xl font-semibold ${tone === "red" ? "text-redink" : "text-bluink"}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

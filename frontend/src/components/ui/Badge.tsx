import type { ReactNode } from "react";

type Tone = "pass" | "fail" | "warn" | "info" | "neutral";

const tones: Record<Tone, string> = {
  pass: "bg-pass-soft text-pass",
  fail: "bg-redink-soft text-redink",
  warn: "bg-marker/50 text-ink",
  info: "bg-bluink/10 text-bluink",
  neutral: "bg-rule text-muted",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

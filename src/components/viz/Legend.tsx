import { cn } from "@/lib/utils";

export type VizRole = "default" | "active" | "compare" | "swap" | "done" | "visited" | "pointer" | "dim";

/** Fill colour per role. Every role also has a distinct marker so colour is never the only cue. */
export const ROLE_FILL: Record<VizRole, string> = {
  default: "var(--viz-default)",
  active: "var(--viz-active)",
  compare: "var(--viz-compare)",
  swap: "var(--viz-swap)",
  done: "var(--viz-done)",
  visited: "var(--viz-visited)",
  pointer: "var(--viz-pointer)",
  dim: "var(--viz-dim)",
};

/** Short symbol shown next to colour (accessibility: not colour-only). */
export const ROLE_MARK: Record<VizRole, string> = {
  default: "",
  active: "▶",
  compare: "?",
  swap: "⇄",
  done: "✓",
  visited: "•",
  pointer: "↑",
  dim: "",
};

export function Legend({ items, className }: { items: { role: VizRole; label: string }[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-muted", className)} aria-label="Υπόμνημα">
      {items.map((it) => (
        <li key={it.role + it.label} className="flex items-center gap-1.5">
          <span
            className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-[4px] text-[9px] font-bold text-white"
            style={{ background: ROLE_FILL[it.role] }}
            aria-hidden
          >
            {ROLE_MARK[it.role]}
          </span>
          {it.label}
        </li>
      ))}
    </ul>
  );
}

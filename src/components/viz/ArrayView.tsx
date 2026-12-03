import type { ArrayState } from "@/lib/algorithms/array-state";
import { cn } from "@/lib/utils";
import { ROLE_FILL, ROLE_MARK } from "./Legend";

/**
 * Reusable array renderer: value cells, indices, pointers, active range, result.
 * Pure presentational component — it draws whatever snapshot it is given.
 */
export function ArrayView({
  state,
  cell = 46,
  showIndex = true,
}: {
  state: ArrayState;
  cell?: number;
  showIndex?: boolean;
}) {
  const { values, roles, pointers, range, result } = state;
  if (values.length === 0) {
    return (
      <div className="text-muted flex min-h-[96px] flex-col items-center justify-center gap-1 text-[13px]">
        <div className="border-border-strong rounded-md border border-dashed px-4 py-2 font-mono">
          [ ] — κενός πίνακας
        </div>
        {result && <ResultBadge text={result} />}
      </div>
    );
  }
  const byIndex = new Map<number, string[]>();
  for (const p of pointers) {
    if (p.index < 0 || p.index >= values.length) continue;
    byIndex.set(p.index, [...(byIndex.get(p.index) ?? []), p.name]);
  }
  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <div
        className="flex max-w-full gap-1.5 overflow-x-auto px-1 pb-1"
        role="list"
        aria-label="Πίνακας"
      >
        {values.map((v, i) => {
          const role = roles[i] ?? "default";
          const outside = range && (i < range[0] || i > range[1]);
          const filled = role !== "default";
          const names = byIndex.get(i);
          return (
            <div
              key={i}
              className="flex flex-col items-center gap-1"
              role="listitem"
              aria-label={`θέση ${i}: ${v}${filled ? ` (${role})` : ""}${names ? `, δείκτες ${names.join(", ")}` : ""}`}
            >
              <div
                className={cn(
                  "relative flex items-center justify-center rounded-lg border font-mono text-[15px] font-semibold transition-[background-color,opacity,transform] duration-300",
                  filled
                    ? "border-transparent text-white"
                    : "border-border-strong text-[var(--viz-default-text)]",
                  role === "active" && "-translate-y-1",
                  outside && "opacity-30",
                )}
                style={{
                  width: cell,
                  height: cell,
                  background: filled ? ROLE_FILL[role] : "var(--viz-default)",
                }}
              >
                {v}
                {ROLE_MARK[role] && (
                  <span
                    className="bg-surface text-text ring-border absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full text-[9px] shadow ring-1"
                    aria-hidden
                  >
                    {ROLE_MARK[role]}
                  </span>
                )}
              </div>
              {showIndex && <span className="tabular text-muted font-mono text-[11px]">{i}</span>}
              <div className="flex h-5 flex-col items-center">
                {names && (
                  <span className="rounded bg-[var(--viz-pointer)] px-1 font-mono text-[10.5px] leading-4 font-semibold text-white">
                    {names.join(" ")}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {result && <ResultBadge text={result} />}
    </div>
  );
}

function ResultBadge({ text }: { text: string }) {
  return (
    <div
      className="border-border bg-surface text-text rounded-full border px-3 py-1 text-[13px] font-medium"
      data-testid="viz-result"
    >
      → {text}
    </div>
  );
}

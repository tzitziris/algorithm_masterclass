"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { STEP_COUNTERS } from "@/lib/algorithms/big-o/bounds";
import { formatCount } from "@/lib/algorithms/big-o/growth";
import { cn } from "@/lib/utils";

const NS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
const COLORS = ["var(--viz-line-3)", "var(--viz-line-2)", "var(--viz-line-1)", "var(--viz-line-5)"];
const MAX_BLOCKS = 64;

/**
 * "Double the input" lab: exact worst-case step counts of the four lesson
 * algorithms for n = 1, 2, 4, … and how much each grew since the previous n.
 */
export function DoublingLab({ start = 2 }: { start?: number }) {
  const [i, setI] = useState(Math.max(0, NS.indexOf(start)));
  const n = NS[i];
  const prevN = i > 0 ? NS[i - 1] : null;

  return (
    <div
      className="not-prose border-border bg-surface my-6 rounded-2xl border p-4"
      data-testid="doubling-lab"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-accent-text text-[12px] font-semibold tracking-wide uppercase">
          Διπλασίασε την είσοδο
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <Button
            size="icon-sm"
            onClick={() => setI((x) => Math.max(0, x - 1))}
            disabled={i === 0}
            aria-label="Μισό n"
          >
            <ChevronLeft size={16} />
          </Button>
          <span
            className="tabular bg-accent-soft text-accent-text min-w-[84px] rounded-md px-2 py-1 text-center font-mono text-[14px] font-semibold"
            aria-live="polite"
          >
            n = {n}
          </span>
          <Button
            size="sm"
            variant="primary"
            onClick={() => setI((x) => Math.min(NS.length - 1, x + 1))}
            disabled={i === NS.length - 1}
          >
            × 2 <ChevronRight size={15} />
          </Button>
        </div>
      </div>
      <div className="grid gap-3">
        {STEP_COUNTERS.map((c, k) => {
          const steps = c.steps(n);
          const prev = prevN !== null ? c.steps(prevN) : null;
          const ratio = prev ? steps / prev : null;
          return (
            <div
              key={c.key}
              className="grid items-center gap-x-3 gap-y-1 sm:grid-cols-[190px_1fr_96px]"
            >
              <div className="flex flex-wrap items-baseline gap-x-2 leading-tight">
                <span className="text-text font-mono text-[13px] whitespace-nowrap">{c.label}</span>
                <span className="text-muted font-mono text-[11.5px] whitespace-nowrap">
                  {c.cls}
                </span>
              </div>
              <div className="min-h-[20px]" aria-hidden>
                {steps <= MAX_BLOCKS ? (
                  <div className="flex flex-wrap gap-[3px]">
                    {Array.from({ length: steps }, (_, b) => (
                      <span
                        key={b}
                        className="h-3.5 w-3.5 rounded-[3px]"
                        style={{ background: COLORS[k] }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div
                      className="h-3.5 flex-1 rounded-[3px]"
                      style={{
                        background: `repeating-linear-gradient(90deg, ${COLORS[k]} 0 12px, transparent 12px 15px)`,
                      }}
                    />
                    <span className="text-muted text-[11px] whitespace-nowrap">
                      πάρα πολλά για κουτάκια
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-baseline justify-end gap-2 text-right">
                <span className="tabular text-text font-mono text-[15px] font-semibold">
                  {formatCount(steps)}
                </span>
                <span
                  className={cn(
                    "tabular rounded px-1 font-mono text-[11.5px]",
                    ratio === null
                      ? "invisible"
                      : ratio <= 1.01
                        ? "bg-surface-2 text-muted"
                        : ratio < 2.5
                          ? "bg-surface-2 text-text-2"
                          : "bg-[color-mix(in_srgb,var(--viz-swap)_15%,transparent)] text-[var(--viz-swap)]",
                  )}
                  title="Πόσες φορές μεγάλωσε σε σχέση με το προηγούμενο n"
                >
                  {ratio === null || prev === null
                    ? "×1"
                    : c.key === "binary"
                      ? `+${steps - prev}`
                      : ratio === Infinity
                        ? "νέο"
                        : `×${ratio
                            .toFixed(2)
                            .replace(/\.?0+$/, "")
                            .replace(".", ",")}`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-muted mt-3 text-[12.5px] leading-relaxed">
        Κάθε κουτάκι = ένα βήμα που μετράμε, στη <strong>χειρότερη περίπτωση</strong>. Η ετικέτα «×»
        δείχνει πόσο μεγάλωσε το πλήθος από το προηγούμενο n. Καθώς το n μεγαλώνει, οι λόγοι
        πλησιάζουν ×1, +1 βήμα, ×2 και ×4.
      </p>
    </div>
  );
}

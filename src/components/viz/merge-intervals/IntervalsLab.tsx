"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import type { MIState } from "@/content/visual/merge-intervals";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { traceMerge, traceRooms, type Interval } from "@/lib/algorithms/merge-intervals/intervals";
import { cn } from "@/lib/utils";
import { sceneOf } from "./IntervalsWorkspace";
import { TimelineScene } from "./TimelineScene";

type Mode = "merge" | "rooms";
const DEFAULT = "5-8, 1-4, 6-9, 12-14, 3-5, 13-16";

/** Parses "1-3, 2-6" into intervals A, B, … (0 ≤ s ≤ e ≤ 30, at most 8). */
export function parseIntervals(
  text: string,
): { ok: true; value: Interval[] } | { ok: false; error: string } {
  const parts = text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 8)
    return { ok: false, error: "Δώσε 1 έως 8 διαστήματα, π.χ. 1-3, 2-6." };
  const out: Interval[] = [];
  for (const [k, p] of parts.entries()) {
    const m = p.match(/^(\d+)\s*[-–]\s*(\d+)$/);
    if (!m) return { ok: false, error: `Δεν καταλαβαίνω το «${p}». Γράψε αρχή-τέλος, π.χ. 2-6.` };
    const s = Number(m[1]);
    const e = Number(m[2]);
    if (s > e || e > 30) return { ok: false, error: `Το «${p}» πρέπει να έχει αρχή ≤ τέλος ≤ 30.` };
    out.push({ id: String.fromCharCode(65 + k), s, e });
  }
  return { ok: true, value: out };
}

/** Merge intervals lab: your own bookings, merged or swept for the number of rooms. */
export function IntervalsLab() {
  const speed = useStudyState().prefs.speed;
  const [mode, setMode] = useState<Mode>("merge");
  const [text, setText] = useState(DEFAULT);
  const [items, setItems] = useState<Interval[]>(
    () => (parseIntervals(DEFAULT) as { value: Interval[] }).value,
  );
  const [error, setError] = useState<string | null>(null);

  const { trace, stats } = useMemo(() => {
    if (mode === "merge") {
      const r = traceMerge(items);
      return {
        trace: r.trace.map((t) => ({ ...t, state: { mode: "merge", s: t.state } as MIState })),
        stats: `${items.length} διαστήματα → ${r.merged.length} τμήματα: ${r.merged.map((m) => `[${m.s}, ${m.e}]`).join(", ")}`,
      };
    }
    const r = traceRooms(items);
    return {
      trace: r.trace.map((t) => ({ ...t, state: { mode: "rooms", s: t.state } as MIState })),
      stats: `αίθουσες που χρειάζονται: ${r.rooms} · ${r.trace.length} γεγονότα`,
    };
  }, [mode, items]);

  const run = useMicroRun(
    trace.length,
    speed,
    `${mode}:${items.map((i) => `${i.s}-${i.e}`).join(",")}`,
    700,
  );
  const step = run.started ? trace[run.index] : trace[trace.length - 1];
  const t1 = Math.max(10, ...items.map((i) => i.e)) + 1;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="mi-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο διαστημάτων
          </span>
          <div
            className="bg-surface-2 ml-auto flex gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Ερώτηση"
          >
            {(["merge", "rooms"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[12.5px] font-medium",
                  mode === m ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
                )}
              >
                {m === "merge" ? "Συγχώνευση" : "Αίθουσες"}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const r = parseIntervals(text);
            if (!r.ok) return setError(r.error);
            setError(null);
            setItems(r.value);
          }}
        >
          <label className="text-muted flex flex-1 items-center gap-2 text-[13px]">
            διαστήματα =
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Διαστήματα"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="mi-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[440px]">
        <TimelineScene {...sceneOf(step.state, 0, t1)} testId="lab-timeline" />
        <div className="absolute right-3 bottom-3">
          <RunControls
            started={run.started}
            playing={run.playing}
            index={run.index}
            length={run.length}
            speed={speed}
            onToggle={run.toggle}
            onPrev={run.prev}
            onNext={run.next}
          />
        </div>
      </div>
      <div className="border-border text-text-2 grid gap-1.5 border-t p-4 text-[13.5px]">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={step.message} />
        </p>
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          {stats}
        </p>
      </div>
    </figure>
  );
}

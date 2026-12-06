"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { parseNumberList } from "@/components/viz/InputBar";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  bruteLooks,
  pairCount,
  traceDedupe,
  tracePairSum,
  traceReverse,
} from "@/lib/algorithms/two-pointers/pointers";
import { cn } from "@/lib/utils";
import type { TPState } from "@/content/visual/two-pointers";
import { PointerShelf } from "./PointerShelf";
import { shelfOf } from "./TwoPointersWorkspace";

type Mode = "pair" | "reverse" | "dedupe";
const MODES: { m: Mode; label: string }[] = [
  { m: "pair", label: "Ζεύγος με άθροισμα" },
  { m: "reverse", label: "Αντιστροφή" },
  { m: "dedupe", label: "Διπλότυπα" },
];

/**
 * Two pointers lab: your own (auto-sorted) input, a target, and the three
 * algorithms of the lesson, with the same traces and scene.
 */
export function TwoPointerLab() {
  const speed = useStudyState().prefs.speed;
  const [values, setValues] = useState<number[]>([2, 3, 3, 6, 8, 11, 14, 14, 20]);
  const [text, setText] = useState(values.join(", "));
  const [target, setTarget] = useState(17);
  const [targetText, setTargetText] = useState("17");
  const [mode, setMode] = useState<Mode>("pair");
  const [error, setError] = useState<string | null>(null);

  const { trace, stats } = useMemo(() => {
    if (mode === "pair") {
      const r = tracePairSum(values, target);
      return {
        trace: r.trace.map((s) => ({ ...s, state: { mode: "pair", s: s.state } as TPState })),
        stats: `${r.looks} ματιές · διπλό for: ${bruteLooks(values, target)} από ${pairCount(values.length)} ζεύγη · ${r.found ? `θέσεις ${r.found[0]} και ${r.found[1]}` : "δεν υπάρχει ζεύγος"}`,
      };
    }
    if (mode === "reverse") {
      const t = traceReverse(values);
      const last = t[t.length - 1];
      return {
        trace: t.map((s) => ({ ...s, state: { mode: "swap", s: s.state } as TPState })),
        stats: `${last.counters?.swaps ?? 0} ανταλλαγές → [${last.state.values.join(", ")}]`,
      };
    }
    const d = traceDedupe(values);
    return {
      trace: d.trace.map((s) => ({ ...s, state: { mode: "dedupe", s: s.state } as TPState })),
      stats: `${d.length} μοναδικά → [${d.trace[d.trace.length - 1].state.values.slice(0, d.length).join(", ")}]`,
    };
  }, [mode, values, target]);

  const run = useMicroRun(trace.length, speed, `${mode}:${values.join(",")}:${target}`, 650);
  const step = run.started ? trace[run.index] : trace[trace.length - 1];
  const shelf = shelfOf(step.state);

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="tp-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο δύο δεικτών
          </span>
          <div
            className="bg-surface-2 ml-auto flex gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Αλγόριθμος"
          >
            {MODES.map(({ m, label }) => (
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
                {label}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const r = parseNumberList(text, { min: 2, max: 12 });
            if (!r.ok) return setError(r.error);
            const t = Number(targetText);
            if (mode === "pair" && !Number.isInteger(t))
              return setError("Ο στόχος πρέπει να είναι ακέραιος.");
            setError(null);
            const sorted = [...r.value].sort((x, y) => x - y);
            setValues(sorted);
            setText(sorted.join(", "));
            if (Number.isInteger(t)) setTarget(t);
          }}
        >
          <label className="text-muted flex flex-1 items-center gap-2 text-[13px]">
            a =
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Είσοδος"
            />
          </label>
          {mode === "pair" && (
            <label className="text-muted flex items-center gap-2 text-[13px]">
              στόχος =
              <input
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                className="border-border bg-bg text-text h-8 w-20 rounded-md border px-2 font-mono text-[13px]"
                aria-label="Στόχος"
              />
            </label>
          )}
          <Button size="sm" variant="secondary" type="submit" data-testid="tp-apply">
            Εφαρμογή
          </Button>
        </form>
        <p className="text-muted text-[12px]">
          Η είσοδος ταξινομείται αυτόματα (2 έως 12 αριθμοί).
        </p>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[400px]">
        <PointerShelf
          values={shelf.values}
          cells={shelf.cells}
          pointers={shelf.pointers}
          chip={shelf.chip}
          boundary={shelf.boundary}
          testId="lab-shelf"
        />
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

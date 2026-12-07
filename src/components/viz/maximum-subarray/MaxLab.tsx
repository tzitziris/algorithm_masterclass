"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { parseNumberList } from "@/components/viz/InputBar";
import { RunControls } from "@/components/workspace/RunControls";
import type { MSState } from "@/content/visual/maximum-subarray";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  maxSubarrayBrute,
  stretchCount,
  traceKadane,
  traceRise,
} from "@/lib/algorithms/maximum-subarray/kadane";
import { cn } from "@/lib/utils";
import { runScale, sceneOf } from "./MaxSubarrayWorkspace";
import { RunScene } from "./RunScene";

type Mode = "kadane" | "rise";
const PRESETS: { label: string; values: number[] }[] = [
  { label: "Μικτό", values: [-2, 1, -3, 4, -1, 2, 1, -5, 4] },
  { label: "Όλα αρνητικά", values: [-8, -3, -6, -2, -5] },
  { label: "Όλα θετικά", values: [2, 3, 1, 4] },
  { label: "Μεγάλη βουτιά", values: [6, -7, 2, 2, 2, -1, 3] },
];

/** Maximum subarray lab: your own row (negatives allowed), Kadane or the staircase view. */
export function MaxLab() {
  const speed = useStudyState().prefs.speed;
  const [mode, setMode] = useState<Mode>("kadane");
  const [values, setValues] = useState<number[]>(PRESETS[0].values);
  const [text, setText] = useState(PRESETS[0].values.join(", "));
  const [error, setError] = useState<string | null>(null);

  const { trace, stats, scale } = useMemo(() => {
    const brute = maxSubarrayBrute(values);
    if (mode === "kadane") {
      const r = traceKadane(values);
      return {
        trace: r.trace.map((s) => ({ ...s, state: { mode: "kadane", s: s.state } as MSState })),
        stats: `καλύτερο ${r.best} (θέσεις ${r.bestRange[0]}…${r.bestRange[1]}) με ${values.length} βήματα · ωμή βία: ${stretchCount(values.length)} κομμάτια → ${brute}`,
        scale: runScale(values),
      };
    }
    const r = traceRise(values);
    const p = r.trace[0]?.state.prefix ?? [0];
    return {
      trace: r.trace.map((s) => ({ ...s, state: { mode: "rise", s: s.state } as MSState })),
      stats: `μέγιστη άνοδος ${r.best} · ωμή βία: ${brute}`,
      scale: Math.max(1, Math.max(...p) - Math.min(...p)),
    };
  }, [mode, values]);

  const run = useMicroRun(trace.length, speed, `${mode}:${values.join(",")}`, 650);
  const step = run.started ? trace[run.index] : trace[trace.length - 1];

  function load(v: number[]) {
    setValues(v);
    setText(v.join(", "));
    setError(null);
  }

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="ms-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο μέγιστου κομματιού
          </span>
          <div
            className="bg-surface-2 ml-auto flex gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Μέθοδος"
          >
            {(["kadane", "rise"] as const).map((m) => (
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
                {m === "kadane" ? "Kadane" : "Σκάλα"}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => load(p.values)}
              className="border-border bg-surface-2 text-text-2 hover:border-accent h-7 rounded-md border px-2.5 text-[12.5px]"
            >
              {p.label}
            </button>
          ))}
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const r = parseNumberList(text, { min: 1, max: 10 });
            if (!r.ok) return setError(r.error);
            if (r.value.some((v) => Math.abs(v) > 99))
              return setError("Δώσε τιμές από −99 έως 99.");
            load(r.value);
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
          <Button size="sm" variant="secondary" type="submit" data-testid="ms-apply">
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
        <RunScene {...sceneOf(step.state, scale)} testId="lab-scene" />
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

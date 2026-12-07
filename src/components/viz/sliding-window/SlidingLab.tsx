"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { parseNumberList } from "@/components/viz/InputBar";
import { RunControls } from "@/components/workspace/RunControls";
import type { SWState } from "@/content/visual/sliding-window";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  naiveOps,
  slidingOps,
  traceFixedWindow,
  traceLongestUnique,
} from "@/lib/algorithms/sliding-window/window";
import { cn } from "@/lib/utils";
import { sceneOf } from "./SlidingWindowWorkspace";
import { WindowShelf } from "./WindowShelf";

type Mode = "fixed" | "var";

/**
 * Sliding window lab: best sum of k consecutive values on your own numbers,
 * or the longest run without a repeated character on your own text.
 */
export function SlidingLab() {
  const speed = useStudyState().prefs.speed;
  const [mode, setMode] = useState<Mode>("fixed");
  const [values, setValues] = useState<number[]>([3, 9, 1, 4, 7, 2, 8, 5, 6]);
  const [text, setText] = useState(values.join(", "));
  const [k, setK] = useState(3);
  const [kText, setKText] = useState("3");
  const [word, setWord] = useState("abracadabra");
  const [wordText, setWordText] = useState("abracadabra");
  const [error, setError] = useState<string | null>(null);

  const { trace, stats } = useMemo(() => {
    if (mode === "fixed") {
      const r = traceFixedWindow(values, k);
      return {
        trace: r.trace.map((s) => ({ ...s, state: { mode: "fixed", s: s.state } as SWState })),
        stats: `${r.sums.length} παράθυρα · καλύτερο ${r.best} (θέσεις ${r.bestAt}–${r.bestAt + k - 1}) · ${slidingOps(values.length, k)} πράξεις αντί για ${naiveOps(values.length, k)}`,
      };
    }
    const v = traceLongestUnique(word);
    const last = v.trace[v.trace.length - 1];
    return {
      trace: v.trace.map((s) => ({ ...s, state: { mode: "var", s: s.state } as SWState })),
      stats: `μέγιστο μήκος ${v.best}${v.bestRange ? ` («${word.slice(v.bestRange[0], v.bestRange[1] + 1)}»)` : ""} · ${last.counters?.grows ?? 0} μεγαλώματα, ${last.counters?.shrinks ?? 0} μικρύνσεις`,
    };
  }, [mode, values, k, word]);

  const run = useMicroRun(trace.length, speed, `${mode}:${values.join(",")}:${k}:${word}`, 600);
  const step = trace.length
    ? run.started
      ? trace[run.index]
      : trace[trace.length - 1]
    : undefined;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="sw-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο συρόμενου παραθύρου
          </span>
          <div
            className="bg-surface-2 ml-auto flex gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Είδος παραθύρου"
          >
            {(["fixed", "var"] as const).map((m) => (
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
                {m === "fixed" ? "Σταθερό k" : "Χωρίς επανάληψη"}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (mode === "fixed") {
              const r = parseNumberList(text, { min: 1, max: 12 });
              if (!r.ok) return setError(r.error);
              const kk = Number(kText);
              if (!Number.isInteger(kk) || kk < 1 || kk > r.value.length)
                return setError(`Το k πρέπει να είναι από 1 έως ${r.value.length}.`);
              setValues(r.value);
              setK(kk);
            } else {
              const w = wordText.trim();
              if (w.length < 1 || w.length > 14)
                return setError("Δώσε κείμενο 1 έως 14 χαρακτήρων.");
              setWord(w);
            }
            setError(null);
          }}
        >
          {mode === "fixed" ? (
            <>
              <label className="text-muted flex flex-1 items-center gap-2 text-[13px]">
                a =
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
                  aria-label="Είσοδος"
                />
              </label>
              <label className="text-muted flex items-center gap-2 text-[13px]">
                k =
                <input
                  value={kText}
                  onChange={(e) => setKText(e.target.value)}
                  className="border-border bg-bg text-text h-8 w-16 rounded-md border px-2 font-mono text-[13px]"
                  aria-label="Πλάτος k"
                />
              </label>
            </>
          ) : (
            <label className="text-muted flex flex-1 items-center gap-2 text-[13px]">
              s =
              <input
                value={wordText}
                onChange={(e) => setWordText(e.target.value)}
                className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
                aria-label="Κείμενο"
              />
            </label>
          )}
          <Button size="sm" variant="secondary" type="submit" data-testid="sw-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[420px]">
        {step && <WindowShelf {...sceneOf(step.state)} testId="lab-shelf" />}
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
          {step && <RichText text={step.message} />}
        </p>
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          {stats}
        </p>
      </div>
    </figure>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { parseNumberList, randomList } from "@/components/viz/InputBar";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  mergeSort,
  traceBinarySearch,
  traceMergeSort,
} from "@/lib/algorithms/divide-and-conquer/mergesort";
import { cn } from "@/lib/utils";
import { SplitTree } from "./SplitTree";

const PRESETS: { label: string; values: number[] }[] = [
  { label: "Ανακατεμένο", values: [38, 27, 43, 3, 9, 82, 10, 16] },
  { label: "Ήδη ταξινομημένο", values: [1, 2, 3, 4, 5, 6, 7, 8] },
  { label: "Αντίστροφα", values: [8, 7, 6, 5, 4, 3, 2, 1] },
  { label: "Περιττό μήκος", values: [9, -4, 7, 0, 3] },
  { label: "Με διπλότυπα", values: [5, 1, 5, 2, 1, 5] },
];

/**
 * Divide & Conquer lab: merge sort on any input (up to 16 values), or a
 * binary search on its sorted result. Same traces and scene as the lesson.
 */
export function DivideLab() {
  const [values, setValues] = useState<number[]>(PRESETS[0].values);
  const [text, setText] = useState(PRESETS[0].values.join(", "));
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"sort" | "search">("sort");
  const [targetText, setTargetText] = useState("27");
  const [target, setTarget] = useState(27);
  const speed = useStudyState().prefs.speed;

  const sorted = useMemo(() => mergeSort(values), [values]);
  const ms = useMemo(() => traceMergeSort(values), [values]);
  const bs = useMemo(() => traceBinarySearch(sorted, target), [sorted, target]);
  const trace = mode === "sort" ? ms.trace : bs.trace;
  const run = useMicroRun(trace.length, speed, `${mode}:${values.join(",")}:${target}`, 450);
  const step = run.started ? trace[run.index] : trace[trace.length - 1];
  const range: [number, number] = [Math.min(...values), Math.max(...values)];
  const end = trace[trace.length - 1].counters ?? {};

  function load(v: number[]) {
    setValues(v);
    setText(v.join(", "));
    setError(null);
  }

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="divide-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο Divide & Conquer
          </span>
          <div
            className="bg-surface-2 ml-auto flex gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Αλγόριθμος"
          >
            {(["sort", "search"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-md px-3 py-1 text-[13px] font-medium",
                  mode === m ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
                )}
              >
                {m === "sort" ? "Merge Sort" : "Binary Search"}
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
          <button
            onClick={() => load(randomList(10, 1, 99))}
            className="border-border bg-surface-2 text-text-2 hover:border-accent h-7 rounded-md border px-2.5 text-[12.5px]"
          >
            Τυχαίο
          </button>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const r = parseNumberList(text, { min: 1, max: 16 });
            if (!r.ok) setError(r.error);
            else load(r.value);
            if (mode === "search") {
              const t = Number(targetText);
              if (Number.isInteger(t)) setTarget(t);
              else setError("Ο στόχος πρέπει να είναι ακέραιος.");
            }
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
          {mode === "search" && (
            <label className="text-muted flex items-center gap-2 text-[13px]">
              x =
              <input
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                className="border-border bg-bg text-text h-8 w-20 rounded-md border px-2 font-mono text-[13px]"
                aria-label="Στόχος"
              />
            </label>
          )}
          <Button size="sm" variant="secondary" type="submit">
            {mode === "search" ? "Αναζήτηση" : "Εφαρμογή"}
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[460px]">
        <SplitTree
          tree={mode === "sort" ? ms.tree : bs.tree}
          state={step.state}
          range={range}
          showOrder={mode === "sort"}
          allSorted={mode === "search"}
          testId="lab-tree"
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
          {mode === "sort"
            ? `n = ${values.length} · ${end.calls} κλήσεις · ${end.comparisons} συγκρίσεις · ${end.writes} εγγραφές → [${sorted.join(", ")}]`
            : `Στα ταξινομημένα [${sorted.join(", ")}] · ${end.comparisons} συγκρίσεις · αποτέλεσμα: ${bs.found >= 0 ? `θέση ${bs.found}` : "-1 (δεν υπάρχει)"}`}
        </p>
      </div>
    </figure>
  );
}

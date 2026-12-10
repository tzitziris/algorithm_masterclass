"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { labHeap } from "@/components/viz/linked-lists/ListLab";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { makeLists, traceMerge, valuesFrom } from "@/lib/algorithms/merge-sorted-lists/merge";
import { MergeScene } from "./MergeScene";
import { MergeStatus } from "./MergeWorkspace";

/** Parses one sorted list "2, 7, 9": 0–5 integers 0–99 in non-decreasing order (empty allowed). */
export function parseSorted(
  text: string,
  name: string,
): { ok: true; value: number[] } | { ok: false; error: string } {
  const parts = text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 5) return { ok: false, error: `Η λίστα ${name} έχει έως 5 τιμές.` };
  const vals = parts.map(Number);
  if (vals.some((v) => !Number.isInteger(v) || v < 0 || v > 99))
    return { ok: false, error: `Η λίστα ${name}: ακέραιοι από 0 έως 99.` };
  if (vals.some((v, i) => i > 0 && v < vals[i - 1]))
    return {
      ok: false,
      error: `Η λίστα ${name} πρέπει να είναι ταξινομημένη (από τη μικρότερη τιμή στη μεγαλύτερη).`,
    };
  return { ok: true, value: vals };
}

export function runMerge(a: number[], b: number[]) {
  const heap = labHeap(Math.max(1, a.length + b.length));
  return traceMerge(makeLists(a, b, heap.addrs));
}

/** Merge lab: two sorted lists of your own (equal values allowed). */
export function MergeLab() {
  const speed = useStudyState().prefs.speed;
  const [form, setForm] = useState({ a: "1, 3, 3, 8", b: "2, 3, 9" });
  const [cfg, setCfg] = useState({ a: [1, 3, 3, 8], b: [2, 3, 9] });
  const [error, setError] = useState<string | null>(null);

  const run = useMemo(() => runMerge(cfg.a, cfg.b), [cfg]);
  const trace = run.trace;
  const r = useMicroRun(trace.length, speed, JSON.stringify(cfg), 700);
  const step = r.started ? trace[r.index] : trace[trace.length - 1];
  const last = trace[trace.length - 1].counters ?? {};

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="merge-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο συγχώνευσης
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            const a = parseSorted(form.a, "A");
            if (!a.ok) return setError(a.error);
            const b = parseSorted(form.b, "B");
            if (!b.ok) return setError(b.error);
            setError(null);
            setCfg({ a: a.value, b: b.value });
          }}
        >
          {(["a", "b"] as const).map((k) => (
            <label key={k} className="text-muted flex min-w-[10rem] flex-1 items-center gap-2">
              {k.toUpperCase()} =
              <input
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                placeholder="κενή"
                className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
                aria-label={`Λίστα ${k.toUpperCase()}`}
              />
            </label>
          ))}
          <Button size="sm" variant="secondary" type="submit" data-testid="merge-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[500px] max-sm:h-[420px]">
        <MergeScene state={step.state} testId="lab-merge" />
        <div className="absolute right-3 bottom-3">
          <RunControls
            started={r.started}
            playing={r.playing}
            index={r.index}
            length={r.length}
            speed={speed}
            onToggle={r.toggle}
            onPrev={r.prev}
            onNext={r.next}
          />
        </div>
      </div>
      <div className="border-border text-text-2 grid gap-1.5 border-t p-4 text-[13.5px]">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={step.message} />
        </p>
        <MergeStatus s={step.state} />
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          μετά: {valuesFrom(run.after, run.after.head).join(" → ") || "κενή"} · {last.comparisons}{" "}
          συγκρίσεις · {last.writes} δείκτες άλλαξαν · {last.kept} ίδιοι
        </p>
      </div>
    </figure>
  );
}

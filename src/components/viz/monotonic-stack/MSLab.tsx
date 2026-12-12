"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  countComparisons,
  traceNextGreater,
  traceScan,
} from "@/lib/algorithms/monotonic-stack/monotonic";
import { MSScene } from "./MSScene";
import { MSPanel } from "./MSWorkspace";

export const MAX_N = 9;

/** 2–9 integers from 1 to 99. */
export function parseValues(
  text: string,
): { ok: true; value: number[] } | { ok: false; error: string } {
  const parts = text
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2 || parts.length > MAX_N)
    return { ok: false, error: `Γράψε 2 έως ${MAX_N} αριθμούς, χωρισμένους με κόμμα.` };
  const value = parts.map(Number);
  if (value.some((v) => !Number.isInteger(v) || v < 1 || v > 99))
    return { ok: false, error: "Μόνο ακέραιοι από 1 έως 99." };
  return { ok: true, value };
}

const PRESETS: [string, string][] = [
  ["τυχαία", "6, 4, 2, 5, 3, 9, 7"],
  ["φθίνουσα", "9, 8, 6, 5, 3, 2, 1"],
  ["αύξουσα", "1, 2, 4, 5, 7, 8, 9"],
  ["με ίσα", "4, 4, 2, 2, 5, 4, 5"],
  ["βουνό", "2, 5, 8, 9, 7, 4, 1"],
];
const WAYS = [
  ["stack", "στοίβα"],
  ["days", "στοίβα, απόσταση"],
  ["scan", "απλή σάρωση"],
] as const;
type Way = (typeof WAYS)[number][0];

/** Monotonic-stack lab: own values, solved by the stack (value or distance) or by scanning. */
export function MSLab() {
  const speed = useStudyState().prefs.speed;
  const [way, setWay] = useState<Way>("stack");
  const [input, setInput] = useState("3, 7, 5, 1, 4, 6, 8, 2");
  const [a, setA] = useState<number[]>([3, 7, 5, 1, 4, 6, 8, 2]);
  const [error, setError] = useState<string | null>(null);

  const run = useMemo(
    () => (way === "scan" ? traceScan(a) : traceNextGreater(a, way === "days" ? "days" : "value")),
    [a, way],
  );
  const count = useMemo(() => countComparisons(a), [a]);
  const r = useMicroRun(run.trace.length, speed, `${way}:${a.join()}`, 700);
  const last = run.trace[run.trace.length - 1];
  const state = r.started ? run.trace[r.index].state : run.after;
  const apply = (raw: string) => {
    const p = parseValues(raw);
    if (!p.ok) return setError(p.error);
    setError(null);
    setInput(p.value.join(", "));
    setA(p.value);
  };
  const chip =
    "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="ms-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο μονότονης στοίβας
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            apply(input);
          }}
        >
          <label className="text-muted flex min-w-[14rem] flex-1 items-center gap-2">
            τιμές =
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Τιμές"
              autoComplete="off"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="ms-apply">
            Εφαρμογή
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Έτοιμα:</span>
          {PRESETS.map(([name, v]) => (
            <button key={name} type="button" onClick={() => apply(v)} className={chip}>
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Τρόπος:</span>
          {WAYS.map(([k, name]) => (
            <button
              key={k}
              type="button"
              onClick={() => setWay(k)}
              aria-pressed={way === k}
              className={chip}
            >
              {name}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[560px] max-sm:h-[460px]">
        <MSScene state={state} levels={run.depth} days={way === "days"} testId="lab-ms" />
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
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <div className="grid content-start gap-1.5">
          <p aria-live="polite" data-testid="lab-message">
            <RichText text={(r.started ? run.trace[r.index] : last).message} />
          </p>
          <p className="text-muted text-[12.5px]" data-testid="lab-stats">
            συγκρίσεις με στοίβα: {count.stack} · με σάρωση: {count.scan}
            {way !== "scan" && ` · μέγιστο ύψος στοίβας: ${run.depth}`}
          </p>
        </div>
        <MSPanel s={state} days={way === "days"} />
      </div>
    </figure>
  );
}

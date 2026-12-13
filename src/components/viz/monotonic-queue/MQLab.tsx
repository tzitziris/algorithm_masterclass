"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { parseValues } from "@/components/viz/monotonic-stack/MSLab";
import {
  countWindowComparisons,
  traceWindow,
  traceWindowScan,
} from "@/lib/algorithms/monotonic-queue/window";
import { MQScene } from "./MQScene";
import { MQPanel } from "./MQWorkspace";

const PRESETS: [string, string][] = [
  ["τυχαία", "6, 4, 2, 5, 3, 9, 7"],
  ["φθίνουσα", "9, 8, 6, 5, 3, 2, 1"],
  ["αύξουσα", "1, 2, 4, 5, 7, 8, 9"],
  ["με ίσα", "4, 4, 2, 2, 5, 4, 5"],
  ["βουνό", "2, 5, 8, 9, 7, 4, 1"],
];
const WAYS = [
  ["max", "μέγιστο, deque"],
  ["min", "ελάχιστο, deque"],
  ["scan", "μέγιστο, σάρωση"],
] as const;
type Way = (typeof WAYS)[number][0];

/** Monotonic-queue lab: own values and window, solved with a deque (max or min) or by scanning. */
export function MQLab() {
  const speed = useStudyState().prefs.speed;
  const [way, setWay] = useState<Way>("max");
  const [input, setInput] = useState("8, 5, 6, 2, 3, 1, 4, 7");
  const [a, setA] = useState<number[]>([8, 5, 6, 2, 3, 1, 4, 7]);
  const [kText, setKText] = useState("3");
  const [k, setK] = useState(3);
  const [error, setError] = useState<string | null>(null);

  const run = useMemo(
    () => (way === "scan" ? traceWindowScan(a, k) : traceWindow(a, k, way)),
    [a, k, way],
  );
  const count = useMemo(() => countWindowComparisons(a, k), [a, k]);
  const r = useMicroRun(run.trace.length, speed, `${way}:${k}:${a.join()}`, 700);
  const last = run.trace[run.trace.length - 1];
  const state = r.started ? run.trace[r.index].state : run.after;
  const apply = (raw: string) => {
    const p = parseValues(raw);
    if (!p.ok) return setError(p.error);
    const size = Number(kText);
    if (!Number.isInteger(size) || size < 1 || size > p.value.length)
      return setError(`Το k πρέπει να είναι από 1 έως ${p.value.length}, όσα και τα στοιχεία.`);
    setError(null);
    setK(size);
    setInput(p.value.join(", "));
    setA(p.value);
  };
  const chip =
    "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="mq-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο κυλιόμενου παραθύρου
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
          <label className="text-muted flex items-center gap-1.5">
            k =
            <input
              value={kText}
              onChange={(e) => setKText(e.target.value)}
              inputMode="numeric"
              className="border-border bg-bg text-text h-8 w-12 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Μέγεθος παραθύρου"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="mq-apply">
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
        <MQScene state={state} testId="lab-mq" />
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
            συγκρίσεις για το μέγιστο, με deque: {count.deque} · με σάρωση: {count.scan}
          </p>
        </div>
        <MQPanel s={state} />
      </div>
    </figure>
  );
}

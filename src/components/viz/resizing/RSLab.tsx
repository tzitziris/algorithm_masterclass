"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { num } from "@/content/visual/resizing";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  movesPerPut,
  total,
  traceTable,
  type GrowOptions,
  type RSOp,
  type RSRun,
} from "@/lib/algorithms/resizing/resize";
import { CostScene } from "./CostScene";
import { RSScene } from "./RSScene";
import { RSPanel } from "./RSWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";
const KEY = /^[\p{L}\p{N}]{1,5}$/u;
const MAX_KEYS = 12;

type Grow = NonNullable<GrowOptions["grow"]>;
const WAYS: [Grow, string][] = [
  ["rehash", "νέο mod"],
  ["copy", "απλή αντιγραφή (λάθος)"],
  ["never", "χωρίς μεγάλωμα"],
];
const START = ["fig", "tea", "egg"];
const puts = (keys: string[]): RSOp[] => keys.map((key) => ({ kind: "put", key }));

/** Resizing lab: own keys, one request at a time, with three ways to deal with a full table. */
export function RSLab() {
  const speed = useStudyState().prefs.speed;
  const [grow, setGrow] = useState<Grow>("rehash");
  const [key, setKey] = useState("ham");
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<{ id: number; run: RSRun }>(() => {
    const s = traceTable(puts(START)).after;
    return { id: 0, run: traceTable(puts(["ham"]), { table: s.table, order: s.order }) };
  });
  const { run } = job;
  const r = useMicroRun(run.trace.length, speed, `${job.id}`, 900);
  const frame = r.started ? run.trace[r.index] : run.trace[run.trace.length - 1];
  const state = frame?.state ?? run.after;

  const show = (next: RSRun) => {
    setError(null);
    setJob((j) => ({ id: j.id + 1, run: next }));
  };
  /** the same keys again from four buckets, without replaying them */
  const restart = (way: Grow, keys: string[]) => {
    setGrow(way);
    const s = traceTable(puts(keys), { grow: way }).after;
    show({ trace: [], before: s, after: { table: s.table, order: s.order } });
  };
  const submit = (kind: RSOp["kind"]) => {
    const k = key.trim();
    if (!KEY.test(k)) return setError("Το κλειδί θέλει 1 έως 5 γράμματα ή ψηφία, χωρίς κενά.");
    const { table, order } = run.after;
    if (kind === "put" && order.length >= MAX_KEYS && !order.includes(k))
      return setError(`Το εργαστήριο κρατά έως ${MAX_KEYS} κλειδιά. Ξεκίνα από την αρχή.`);
    show(traceTable([{ kind, key: k }], { table, order, grow }));
  };

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="rs-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο μεγαλώματος
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Στο όριο:</span>
          {WAYS.map(([w, name]) => (
            <button
              key={w}
              type="button"
              className={chip}
              aria-pressed={grow === w}
              onClick={() => restart(w, run.after.order)}
            >
              {name}
            </button>
          ))}
        </div>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            submit("put");
          }}
        >
          <label className="text-muted flex items-center gap-2">
            κλειδί
            <input
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="border-border bg-bg text-text h-8 w-24 min-w-0 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Κλειδί"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="rs-put">
            put
          </Button>
          <Button
            size="sm"
            variant="secondary"
            type="button"
            onClick={() => submit("get")}
            data-testid="rs-get"
          >
            get
          </Button>
          <span className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <button type="button" className={chip} onClick={() => restart(grow, START)}>
              τρία κλειδιά
            </button>
            <button type="button" className={chip} onClick={() => restart(grow, [])}>
              άδειος
            </button>
          </span>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[500px] max-sm:h-[420px]">
        <RSScene state={state} testId="lab-rs" />
        {run.trace.length > 0 && (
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
        )}
      </div>
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={frame?.message ?? "Διάλεξε κλειδί και πράξη."} />
        </p>
        <RSPanel s={state} />
      </div>
    </figure>
  );
}

/** Moves per insertion under both policies, for as many insertions as the slider says. */
export function CostLab() {
  const [n, setN] = useState(24);
  const double = total(movesPerPut(n, "double"));
  const plus4 = total(movesPerPut(n, "plus4"));
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="cost-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο κόστους
        </span>
        <label className="text-muted flex items-center gap-3 text-[13px]">
          εισαγωγές
          <input
            type="range"
            min={4}
            max={56}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="flex-1 accent-[var(--accent)]"
            aria-label="Πλήθος εισαγωγών"
          />
          <b className="text-text w-8 font-mono">{n}</b>
        </label>
      </figcaption>
      <div className="stage-grid relative h-[460px] max-sm:h-[380px]">
        <CostScene puts={n} testId="lab-cost" />
      </div>
      <p className="border-border text-text-2 border-t p-4 text-[13.5px]" data-testid="cost-stats">
        Μεταφορές ανά εισαγωγή: {num(double / n, 2)} με διπλασιασμό, {num(plus4 / n, 2)} με +4
        κάδους.
      </p>
    </figure>
  );
}

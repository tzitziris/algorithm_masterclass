"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { num, STAGE_M, START } from "@/content/visual/collision-handling";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  loadProfile,
  longestRun,
  randomKeys,
  TOMB,
  traceChain,
  traceProbe,
  type CHState,
} from "@/lib/algorithms/collision-handling/collisions";
import { BUCKETS, type Entry, type HTOp } from "@/lib/algorithms/hash-tables/table";
import type { Trace } from "@/lib/trace/types";
import { CHScene } from "./CHScene";
import { CHPanel } from "./CHWorkspace";
import { LoadScene } from "./LoadScene";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";
const field =
  "border-border bg-bg text-text h-8 rounded-md border px-2 font-mono text-[13px] min-w-0";
const KEY = /^[\p{L}\p{N}]{1,6}$/u;

const WAYS = [
  ["chain", "αλυσίδες"],
  ["probe", "probing"],
  ["naive", "probing, λάθος διαγραφή"],
] as const;
type Way = (typeof WAYS)[number][0];

const put = (key: string, value: number): HTOp => ({ kind: "put", key, value });
const PRESETS: [string, HTOp[]][] = [
  ["τρία προϊόντα", START],
  ["όλα στον κάδο 4", ["fig", "ham", "pea", "gin", "pie"].map((k, i) => put(k, 10 + i))],
  ["άδειος", []],
];

const entriesOf = (s: CHState): Entry[] =>
  s.mode === "chain" ? s.chains.flat() : s.slots.flatMap((x) => (x && x !== TOMB ? [x] : []));
const fresh = (way: Way, ops: HTOp[]) =>
  (way === "chain" ? traceChain(ops) : traceProbe(ops)).after;
/** one request on the table as it is */
const serve = (way: Way, s: CHState, op: HTOp) =>
  s.mode === "chain"
    ? traceChain([op], s.chains)
    : traceProbe([op], s.slots, { naive: way === "naive" });

/** Collision lab: the same requests with chains, with probing, and with the removal that breaks it. */
export function CHLab() {
  const speed = useStudyState().prefs.speed;
  const [way, setWay] = useState<Way>("chain");
  const [key, setKey] = useState("ham");
  const [value, setValue] = useState("40");
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<{ id: number; trace: Trace<CHState>; after: CHState }>(() => {
    const run = serve("chain", fresh("chain", START), put("ham", 40));
    return { id: 0, trace: run.trace as Trace<CHState>, after: run.after };
  });
  const r = useMicroRun(job.trace.length, speed, `${job.id}`, 700);
  const frame = r.started ? job.trace[r.index] : job.trace[job.trace.length - 1];
  const state = frame?.state ?? job.after;

  const load = (w: Way, ops: HTOp[]) => {
    setError(null);
    setWay(w);
    setJob((j) => ({ id: j.id + 1, trace: [], after: fresh(w, ops) }));
  };
  const submit = (kind: HTOp["kind"]) => {
    const k = key.trim();
    if (!KEY.test(k)) return setError("Το κλειδί θέλει 1 έως 6 γράμματα ή ψηφία, χωρίς κενά.");
    const v = Number(value);
    if (kind === "put" && (value.trim() === "" || !Number.isInteger(v) || v < 0 || v > 99))
      return setError("Η τιμή πρέπει να είναι ακέραιος από 0 έως 99.");
    const held = entriesOf(job.after);
    if (
      kind === "put" &&
      job.after.mode === "chain" &&
      held.length >= BUCKETS &&
      !held.some((e) => e.key === k)
    )
      return setError(`Το εργαστήριο κρατά έως ${BUCKETS} κλειδιά. Διάγραψε κάποιο πρώτα.`);
    setError(null);
    const run = serve(way, job.after, kind === "put" ? put(k, v) : { kind, key: k });
    setJob((j) => ({ id: j.id + 1, trace: run.trace as Trace<CHState>, after: run.after }));
  };

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="ch-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο συγκρούσεων
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Τρόπος:</span>
          {WAYS.map(([w, name]) => (
            <button
              key={w}
              type="button"
              className={chip}
              aria-pressed={way === w}
              onClick={() =>
                load(
                  w,
                  entriesOf(job.after).map((e) => put(e.key, e.value)),
                )
              }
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
              className={`${field} w-24`}
              aria-label="Κλειδί"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </label>
          <label className="text-muted flex items-center gap-2">
            τιμή
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              inputMode="numeric"
              className={`${field} w-14`}
              aria-label="Τιμή"
              autoComplete="off"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="ch-put">
            put
          </Button>
          {(["get", "remove"] as const).map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant="secondary"
              type="button"
              onClick={() => submit(kind)}
              data-testid={`ch-${kind}`}
            >
              {kind}
            </Button>
          ))}
        </form>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Ξεκίνα από:</span>
          {PRESETS.map(([name, ops]) => (
            <button key={name} type="button" className={chip} onClick={() => load(way, ops)}>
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
        <CHScene state={state} testId="lab-ch" />
        {job.trace.length > 0 && (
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
        <CHPanel s={state} />
      </div>
    </figure>
  );
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** How long a failed search gets as the table fills, for any set of random keys. */
export function LoadLab() {
  const [n, setN] = useState(20);
  const [seed, setSeed] = useState(2);
  const keys = useMemo(() => randomKeys(STAGE_M - 1, seed), [seed]);
  const profile = useMemo(() => loadProfile(keys.slice(0, n), STAGE_M), [keys, n]);

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="load-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο πληρότητας
        </span>
        <div className="flex flex-wrap items-center gap-4 text-[13px]">
          <label className="text-muted flex min-w-[16rem] flex-1 items-center gap-3">
            κλειδιά
            <input
              type="range"
              min={1}
              max={STAGE_M - 1}
              value={n}
              onChange={(e) => setN(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
              aria-label="Πλήθος κλειδιών"
            />
            <b className="text-text w-28 font-mono">
              {n} / {STAGE_M} · {Math.round((100 * n) / STAGE_M)}%
            </b>
          </label>
          <Button
            size="sm"
            variant="secondary"
            type="button"
            onClick={() => setSeed((x) => x + 1)}
            data-testid="new-keys"
          >
            Άλλα κλειδιά
          </Button>
        </div>
      </figcaption>
      <div className="stage-grid relative h-[460px] max-sm:h-[380px]">
        <LoadScene profile={profile} testId="lab-load" />
      </div>
      <p className="border-border text-text-2 border-t p-4 text-[13.5px]" data-testid="load-stats">
        Αποτυχημένη αναζήτηση, κατά μέσο όρο: {num(mean(profile.chain))} κόμβοι με αλυσίδες,{" "}
        {num(mean(profile.probe))} κάδοι με probing. Μεγαλύτερη συνεχόμενη ομάδα:{" "}
        {longestRun(profile.taken)}.
      </p>
    </figure>
  );
}

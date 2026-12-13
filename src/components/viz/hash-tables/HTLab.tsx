"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { OPS, STOCK, WORDS } from "@/content/visual/hash-tables";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  BUCKETS,
  distribute,
  HASHES,
  spread,
  traceTable,
  type HashName,
  type HTOp,
} from "@/lib/algorithms/hash-tables/table";
import { HTScene } from "./HTScene";
import { HTPanel } from "./HTWorkspace";
import { PilesScene } from "./PilesScene";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";
const field =
  "border-border bg-bg text-text h-8 rounded-md border px-2 font-mono text-[13px] min-w-0";

const FULL = traceTable(OPS.slice(0, STOCK.length)).after.slots;
const EMPTY = FULL.map(() => null);
const KEY = /^[\p{L}\p{N}]{1,8}$/u;

/** Hash-table lab: one request at a time on a table of eight buckets, letter by letter. */
export function HTLab() {
  const speed = useStudyState().prefs.speed;
  const [key, setKey] = useState("egg");
  const [value, setValue] = useState("50");
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState(() => ({
    id: 0,
    run: traceTable([{ kind: "get", key: "egg" }], { spell: [0], slots: FULL }),
  }));
  const { run } = job;
  const r = useMicroRun(run.trace.length, speed, `${job.id}`, 700);
  const last = run.trace[run.trace.length - 1];
  const frame = r.started ? run.trace[r.index] : last;
  const state = frame?.state ?? run.after;

  const start = (op: HTOp, slots = run.after.slots) => {
    setError(null);
    setJob((j) => ({ id: j.id + 1, run: traceTable([op], { spell: [0], slots }) }));
  };
  const submit = (kind: HTOp["kind"]) => {
    const k = key.trim();
    if (!KEY.test(k)) return setError("Το κλειδί θέλει 1 έως 8 γράμματα ή ψηφία, χωρίς κενά.");
    if (kind !== "put") return start({ kind, key: k });
    const v = Number(value);
    if (value.trim() === "" || !Number.isInteger(v) || v < 0 || v > 999)
      return setError("Η τιμή πρέπει να είναι ακέραιος από 0 έως 999.");
    start({ kind, key: k, value: v });
  };
  const load = (slots: typeof FULL) => {
    setError(null);
    setJob((j) => ({ id: j.id + 1, run: traceTable([], { slots }) }));
  };

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="ht-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο hash table
        </span>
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
              className={`${field} w-28`}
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
              className={`${field} w-16`}
              aria-label="Τιμή"
              autoComplete="off"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="ht-put">
            put
          </Button>
          <Button
            size="sm"
            variant="secondary"
            type="button"
            onClick={() => submit("get")}
            data-testid="ht-get"
          >
            get
          </Button>
          <Button
            size="sm"
            variant="secondary"
            type="button"
            onClick={() => submit("remove")}
            data-testid="ht-remove"
          >
            remove
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Ξεκίνα από:</span>
          <button type="button" className={chip} onClick={() => load(FULL)}>
            τέσσερα προϊόντα
          </button>
          <button type="button" className={chip} onClick={() => load(EMPTY)}>
            άδειο πίνακα
          </button>
        </div>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[500px] max-sm:h-[420px]">
        <HTScene state={state} testId="lab-ht" />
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
        <HTPanel s={state} />
      </div>
    </figure>
  );
}

const NAMES = Object.keys(HASHES) as HashName[];

/** Own words through four hash functions and three table sizes. */
export function SpreadLab() {
  const [input, setInput] = useState(WORDS.join(" "));
  const [words, setWords] = useState(WORDS);
  const [fn, setFn] = useState<HashName>("sum");
  const [m, setM] = useState(BUCKETS);
  const [error, setError] = useState<string | null>(null);
  const s = spread(distribute(words, fn, m));
  const apply = () => {
    const w = [...new Set(input.split(/[\s,;]+/).filter(Boolean))];
    if (w.length < 2 || w.length > 24 || !w.every((x) => KEY.test(x)))
      return setError("Γράψε 2 έως 24 διαφορετικές λέξεις, έως 8 γράμματα η καθεμία.");
    setError(null);
    setWords(w);
    setInput(w.join(" "));
  };

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="spread-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο διασποράς
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <label className="text-muted flex min-w-[14rem] flex-1 items-center gap-2">
            λέξεις
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className={`${field} flex-1`}
              aria-label="Λέξεις"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="spread-apply">
            Εφαρμογή
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Hash:</span>
          {NAMES.map((k) => (
            <button
              key={k}
              type="button"
              className={chip}
              aria-pressed={fn === k}
              onClick={() => setFn(k)}
            >
              {HASHES[k].name}
            </button>
          ))}
          <span className="text-muted ml-3">Κάδοι:</span>
          {[5, 7, 8].map((k) => (
            <button
              key={k}
              type="button"
              className={chip}
              aria-pressed={m === k}
              onClick={() => setM(k)}
            >
              {k}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[460px] max-sm:h-[380px]">
        <PilesScene keys={words} fn={fn} m={m} testId="lab-piles" />
      </div>
      <p
        className="border-border text-text-2 border-t p-4 text-[13.5px]"
        data-testid="spread-stats"
      >
        {words.length} λέξεις σε {m} κάδους: {s.used} σε χρήση, {s.max} λέξεις στον πιο γεμάτο. Για
        να βρεις μια λέξη συγκρίνεις κατά μέσο όρο{" "}
        {s.mean.toLocaleString("el-GR", { maximumFractionDigits: 2 })} κλειδιά.
      </p>
    </figure>
  );
}

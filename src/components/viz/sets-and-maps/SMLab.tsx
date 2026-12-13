"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { ARRIVALS, NUMS, TARGET, TIERS, VISITS, WORDS } from "@/content/visual/sets-and-maps";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  traceCount,
  traceFloor,
  traceGroup,
  traceOrders,
  tracePair,
  traceUnique,
  type Mode,
  type SMRun,
} from "@/lib/algorithms/sets-and-maps/keyed";
import { OrderScene } from "./OrderScene";
import { FloorPanel, OrderPanel, SMPanel } from "./SMWorkspace";
import { SMScene } from "./SMScene";
import { TierScene } from "./TierScene";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";
const field =
  "border-border bg-bg text-text h-8 min-w-0 rounded-md border px-2 font-mono text-[13px]";
const MAX = 8;
const WORD = /^\p{L}{1,4}$/u;
const NUMBER = /^\d{1,2}$/;
const split = (text: string) => text.split(/[\s,;]+/).filter(Boolean);

/** words of an input line, or what is wrong with it */
function readWords(text: string): { items: string[] } | { error: string } {
  const items = split(text);
  if (!items.length) return { error: "Γράψε τουλάχιστον μία λέξη." };
  if (items.length > MAX) return { error: `Έως ${MAX} στοιχεία, για να χωρούν στο διάγραμμα.` };
  if (!items.every((w) => WORD.test(w)))
    return { error: "Κάθε λέξη θέλει 1 έως 4 γράμματα, χωρίς ψηφία ή σημεία." };
  return { items };
}
function readNumbers(
  text: string,
  target: string,
): { nums: number[]; sum: number } | { error: string } {
  const items = split(text);
  if (items.length < 2 || items.length > MAX) return { error: `Χρειάζονται 2 έως ${MAX} αριθμοί.` };
  if (!items.every((x) => NUMBER.test(x)) || !/^\d{1,3}$/.test(target.trim()))
    return { error: "Μόνο ακέραιοι: οι αριθμοί από 0 ως 99, ο στόχος από 0 ως 999." };
  return { nums: items.map(Number), sum: Number(target) };
}

function LabFrame({
  id,
  title,
  form,
  error,
  scene,
  controls,
  children,
}: {
  id: string;
  title: string;
  form: ReactNode;
  error?: string | null;
  scene: ReactNode;
  controls: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid={id}
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          {title}
        </span>
        {form}
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[500px] max-sm:h-[420px]">
        {scene}
        <div className="absolute right-3 bottom-3">{controls}</div>
      </div>
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        {children}
      </div>
    </figure>
  );
}

const MODES: [Mode, string, string][] = [
  ["set", "μοναδικά", VISITS.join(" ")],
  ["count", "μέτρηση", VISITS.join(" ")],
  ["group", "αναγραμματισμοί", WORDS.join(" ")],
  ["pair", "ζευγάρι με άθροισμα", NUMS.join(" ")],
];
const WORD_RUNS = { set: traceUnique, count: traceCount, group: traceGroup };

/** One input line, four loops over a set or a map. */
export function SMLab() {
  const speed = useStudyState().prefs.speed;
  const [mode, setMode] = useState<Mode>("count");
  const [text, setText] = useState(VISITS.join(" "));
  const [target, setTarget] = useState(String(TARGET));
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<{ id: number; run: SMRun }>(() => ({
    id: 0,
    run: traceCount(VISITS),
  }));
  const { trace, after } = job.run;
  const r = useMicroRun(trace.length, speed, `${job.id}`, 800);
  const frame = trace[r.started ? r.index : trace.length - 1];

  const start = (m: Mode, line: string) => {
    let run: SMRun;
    if (m === "pair") {
      const read = readNumbers(line, target);
      if ("error" in read) return setError(read.error);
      run = tracePair(read.nums, read.sum);
    } else {
      const read = readWords(line);
      if ("error" in read) return setError(read.error);
      run = WORD_RUNS[m](read.items);
    }
    setError(null);
    setJob((j) => ({ id: j.id + 1, run }));
  };

  return (
    <LabFrame
      id="sm-lab"
      title="Εργαστήριο set και map"
      error={error}
      form={
        <>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            {MODES.map(([m, name, sample]) => (
              <button
                key={m}
                type="button"
                className={chip}
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m);
                  setText(sample);
                  start(m, sample);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <form
            className="flex flex-wrap items-center gap-3 text-[13px]"
            onSubmit={(e) => {
              e.preventDefault();
              start(mode, text);
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              className={`${field} flex-1 basis-56`}
              aria-label="Στοιχεία εισόδου"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
            {mode === "pair" && (
              <label className="text-muted flex items-center gap-2">
                στόχος
                <input
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className={`${field} w-16`}
                  inputMode="numeric"
                  aria-label="Στόχος"
                />
              </label>
            )}
            <Button size="sm" variant="secondary" type="submit" data-testid="sm-run">
              Εφαρμογή
            </Button>
          </form>
        </>
      }
      scene={<SMScene state={frame.state} fit={after} testId="lab-sm" />}
      controls={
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
      }
    >
      <div className="grid gap-1">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={frame.message} />
        </p>
        <p className="text-[12.5px]" data-testid="lab-counters">
          Αναζητήσεις: {frame.counters?.look}. Συγκρίσεις αν ήταν λίστα: {frame.counters?.list}.
        </p>
      </div>
      <SMPanel s={frame.state} />
    </LabFrame>
  );
}

/** Own keys in the three kinds of set. */
export function OrderLab() {
  const speed = useStudyState().prefs.speed;
  const [text, setText] = useState(ARRIVALS.join(" "));
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState(() => ({ id: 0, trace: traceOrders(ARRIVALS).trace }));
  const r = useMicroRun(job.trace.length, speed, `${job.id}`, 800);
  const frame = job.trace[r.started ? r.index : job.trace.length - 1];
  return (
    <LabFrame
      id="order-lab"
      title="Εργαστήριο σειράς"
      error={error}
      form={
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            const read = readWords(text);
            if ("error" in read) return setError(read.error);
            setError(null);
            setJob((j) => ({ id: j.id + 1, trace: traceOrders(read.items).trace }));
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${field} flex-1 basis-56`}
            aria-label="Κλειδιά με σειρά άφιξης"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <Button size="sm" variant="secondary" type="submit" data-testid="order-run">
            Εφαρμογή
          </Button>
        </form>
      }
      scene={<OrderScene state={frame.state} line={frame.line} testId="lab-order" />}
      controls={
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
      }
    >
      <p aria-live="polite" data-testid="order-message">
        <RichText text={frame.message} />
      </p>
      <OrderPanel s={frame.state} />
    </LabFrame>
  );
}

const TIER_KEYS = TIERS.map((t) => t.from);

/** The tier of any quantity. */
export function TierLab() {
  const speed = useStudyState().prefs.speed;
  const [q, setQ] = useState(180);
  const { trace } = traceFloor(TIER_KEYS, q);
  const r = useMicroRun(trace.length, speed, `${q}`, 900);
  const frame = trace[r.started ? r.index : trace.length - 1];
  return (
    <LabFrame
      id="tier-lab"
      title="Εργαστήριο κοντινότερου κλειδιού"
      form={
        <label className="text-muted flex items-center gap-3 text-[13px]">
          ποσότητα
          <input
            type="range"
            min={0}
            max={600}
            value={q}
            onChange={(e) => setQ(Number(e.target.value))}
            className="flex-1 accent-[var(--accent)]"
            aria-label="Ποσότητα"
          />
          <b className="text-text w-10 font-mono">{q}</b>
        </label>
      }
      scene={<TierScene tiers={TIERS} state={frame.state} testId="lab-tier" />}
      controls={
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
      }
    >
      <p aria-live="polite" data-testid="tier-message">
        <RichText text={frame.message} />
      </p>
      <FloorPanel s={frame.state} cmp={frame.counters?.cmp ?? 0} />
    </LabFrame>
  );
}

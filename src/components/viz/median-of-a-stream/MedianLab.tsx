"use client";

import { useMemo, useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { STREAM } from "@/content/visual/median-of-a-stream";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  fixLevels,
  fmt,
  inversions,
  medianBySort,
  percentileBySort,
  runningMedians,
  runningPercentile,
  traceMedian,
  tracePercentile,
  type MedianState,
} from "@/lib/algorithms/median-of-a-stream/median";
import { MedianScene } from "./MedianScene";
import { MedianPanel } from "./MedianWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";
/** 13 values keep both halves within three levels, even for a moment */
const MAX_VALUES = 13;
const EXAMPLES: [string, number[]][] = [
  ["του μαθήματος", STREAM],
  ["αύξουσα", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]],
  ["φθίνουσα", [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]],
  ["με διπλές", [4, 4, 1, 4, 9, 4, 2, 4]],
  ["με ακραία τιμή", [10, 12, 11, 99, 13, 9, 11]],
];
const PCTS = [50, 75, 90];
function parse(text: string): number[] | undefined {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  return parts.length >= 1 &&
    parts.length <= MAX_VALUES &&
    nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 99)
    ? nums
    : undefined;
}
const EMPTY: MedianState = {
  low: { kind: "max", items: [], places: 1, path: [], checked: [], skipped: [], out: [] },
  high: { kind: "min", items: [], places: 1, path: [], checked: [], skipped: [], out: [] },
  stream: [],
  medians: [],
};

/** Your own stream: the median (or a percentile) after every value. */
export function MedianLab() {
  const [text, setText] = useState(STREAM.join(", "));
  const [pct, setPct] = useState(50);
  const speed = useStudyState().prefs.speed;
  const values = parse(text);
  const run = useMemo(
    () =>
      values
        ? fixLevels(pct === 50 ? traceMedian(values) : tracePercentile(values, pct))
        : undefined,
    [text, pct], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const trace = run?.trace ?? [];
  const m = useMicroRun(trace.length, speed, `${text}|${pct}`, 600);
  const frame = trace[m.started ? m.index : trace.length - 1];
  const state = frame?.state ?? EMPTY;
  const check = values
    ? pct === 50
      ? medianBySort(values)
      : percentileBySort(values, pct)
    : undefined;
  const got = run?.after.median;
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="median-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: η δική σου ροή
        </span>
        <p className="text-text-2 text-[13px]">
          Γράψε μια ροή αριθμών. Μετά από κάθε τιμή, οι δύο heaps δίνουν τη διάμεσο, ή όποιο
          εκατοστημόριο διαλέξεις.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Ροή"
            aria-invalid={!values}
            className="border-border bg-surface-2 w-64 rounded-md border px-2 py-0.5 font-mono"
            data-testid="median-input"
          />
          {EXAMPLES.map(([name, xs]) => (
            <button
              key={name}
              type="button"
              className={chip}
              onClick={() => setText(xs.join(", "))}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Θέλω:</span>
          {PCTS.map((p) => (
            <button
              key={p}
              type="button"
              className={chip}
              aria-pressed={pct === p}
              onClick={() => setPct(p)}
            >
              {p === 50 ? "διάμεσο" : `p${p}`}
            </button>
          ))}
        </div>
        <p className="text-muted text-[12.5px]" data-testid="median-verdict">
          {!values
            ? `Ως ${MAX_VALUES} ακέραιοι, από −99 ως 99, χωρισμένοι με κόμμα.`
            : `${pct === 50 ? "Διάμεσος" : `p${pct}`}: ${fmt(got)}. Με ταξινόμηση: ${fmt(check)} ${got === check ? "✓" : "✗"}. Μεταφορές απέναντι: ${trace.at(-1)?.counters?.moves ?? 0}.`}
        </p>
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[400px]">
        <MedianScene testId="median-lab-scene" state={state} />
        {trace.length > 0 && (
          <div className="absolute right-3 bottom-3">
            <RunControls
              started={m.started}
              playing={m.playing}
              index={m.index}
              length={m.length}
              speed={speed}
              onToggle={m.toggle}
              onPrev={m.prev}
              onNext={m.next}
            />
          </div>
        )}
      </div>
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={frame?.message ?? "Γράψε μια ροή για να ξεκινήσεις."} />
        </p>
        <MedianPanel s={state} counters={frame?.counters ?? {}} />
      </div>
    </figure>
  );
}

const SIZES = [1000, 10_000, 100_000, 1_000_000];
const BIG_PCTS = [50, 90, 99];
type Order = "random" | "rising" | "falling";
const ORDERS: [Order, string][] = [
  ["random", "τυχαία"],
  ["rising", "αύξουσα"],
  ["falling", "φθίνουσα"],
];
const group = (x: number) => Math.round(x).toLocaleString("el-GR");
const one = (x: number) =>
  x.toLocaleString("el-GR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function valuesFor(n: number, order: Order): number[] {
  if (order === "rising") return Array.from({ length: n }, (_, i) => i);
  if (order === "falling") return Array.from({ length: n }, (_, i) => n - i);
  let s = 20261216;
  return Array.from({ length: n }, () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s % 1_000_000;
  });
}
/** Big streams: the work of two heaps against the shifts of a sorted array. */
export function BigMedianLab() {
  const [n, setN] = useState(100_000);
  const [pct, setPct] = useState(50);
  const [order, setOrder] = useState<Order>("random");
  const r = useMemo(() => {
    const values = valuesFor(n, order);
    const heaps =
      pct === 50
        ? (() => {
            const x = runningMedians(values);
            return { answer: x.medians[x.medians.length - 1], work: x.work, moves: x.moves };
          })()
        : runningPercentile(values, pct);
    return {
      ...heaps,
      check: pct === 50 ? medianBySort(values) : percentileBySort(values, pct),
      shifts: inversions(values),
    };
  }, [n, pct, order]);
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="big-median-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: ένα εκατομμύριο τιμές
        </span>
        <p className="text-text-2 text-[13px]">
          Μια ροή μέχρι ένα εκατομμύριο τιμές, με την απάντηση μετά από κάθε τιμή. Μετριούνται τα
          βήματα των δύο heaps, και οι μετακινήσεις που θα έκανε ένας ταξινομημένος πίνακας στις
          ίδιες τιμές.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">n:</span>
          {SIZES.map((x) => (
            <button
              key={x}
              type="button"
              className={chip}
              aria-pressed={n === x}
              onClick={() => setN(x)}
            >
              {group(x)}
            </button>
          ))}
          <span className="text-muted ml-2">Θέλω:</span>
          {BIG_PCTS.map((p) => (
            <button
              key={p}
              type="button"
              className={chip}
              aria-pressed={pct === p}
              onClick={() => setPct(p)}
            >
              {p === 50 ? "διάμεσο" : `p${p}`}
            </button>
          ))}
          <span className="text-muted ml-2">Σειρά:</span>
          {ORDERS.map(([o, name]) => (
            <button
              key={o}
              type="button"
              className={chip}
              aria-pressed={order === o}
              onClick={() => setOrder(o)}
            >
              {name}
            </button>
          ))}
        </div>
      </figcaption>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 p-4 text-[13.5px]">
        <dt className="text-text-2">{pct === 50 ? "Διάμεσος στο τέλος" : `p${pct} στο τέλος`}</dt>
        <dd className="font-mono font-semibold" data-testid="big-answer">
          {r.answer?.toLocaleString("el-GR")}{" "}
          {r.answer === r.check ? "✓ ίδια με την ταξινόμηση" : "✗"}
        </dd>
        <dt className="text-text-2">Δύο heaps: βήματα ανά τιμή</dt>
        <dd className="font-mono font-semibold" data-testid="big-heaps">
          {one(r.work / n)}
        </dd>
        <dt className="text-text-2">Μεταφορές απέναντι</dt>
        <dd className="font-mono font-semibold" data-testid="big-moves">
          {group(r.moves)}
        </dd>
        <dt className="text-text-2">Ταξινομημένος πίνακας: μετακινήσεις ανά τιμή</dt>
        <dd className="font-mono font-semibold" data-testid="big-shifts">
          {one(r.shifts / n)}
        </dd>
        <dt className="text-text-2">Στη μνήμη</dt>
        <dd className="font-mono font-semibold">{`${group(n)} τιμές, σε δύο heaps`}</dd>
      </dl>
    </figure>
  );
}

"use client";

import { useMemo, useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { START } from "@/content/visual/heap-sort";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { valuesOf, type HeapState, type Kind } from "@/lib/algorithms/binary-heaps/heap";
import {
  heapSort,
  keepsOrder,
  mergeSortCompares,
  randomValues,
  traceHeapSort,
} from "@/lib/algorithms/heap-sort/heapsort";
import { SortPanel } from "./SortWorkspace";
import { SortScene } from "./SortScene";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";
/** 15 values: a tree of four levels, as in the lesson */
const MAX_VALUES = 15;
const EXAMPLES: [string, number[]][] = [
  ["του μαθήματος", START],
  ["ήδη ταξινομημένη", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
  ["φθίνουσα", [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]],
  ["με ίσες", [3, 7, 3, 1, 7, 3, 5]],
  ["όλες ίσες", [4, 4, 4, 4, 4, 4]],
];
type Goal = "rising" | "falling" | "top3";
const GOALS: [Goal, string][] = [
  ["rising", "αύξουσα (max-heap)"],
  ["falling", "φθίνουσα (min-heap)"],
  ["top3", "μόνο τα 3 μεγαλύτερα"],
];
const LETTERS = "αβγδεζηθικλμνξο";
function parse(text: string): number[] | undefined {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  return parts.length >= 1 &&
    parts.length <= MAX_VALUES &&
    nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 99)
    ? nums
    : undefined;
}
/** a letter for every value that appears more than once, in the order they come */
function tagsFor(values: readonly number[]): Record<string, string> {
  const seen = new Map<number, number>();
  const tags: Record<string, string> = {};
  values.forEach((v, i) => {
    if (values.indexOf(v) === values.lastIndexOf(v)) return;
    const k = seen.get(v) ?? 0;
    seen.set(v, k + 1);
    tags[`u${i}`] = LETTERS[k] ?? "";
  });
  return tags;
}
const EMPTY: HeapState = {
  kind: "max",
  items: [],
  places: 1,
  path: [],
  checked: [],
  skipped: [],
  out: [],
};

/** Your own array, sorted by a heap one step at a time. */
export function SortLab() {
  const [text, setText] = useState(START.join(", "));
  const [goal, setGoal] = useState<Goal>("rising");
  const speed = useStudyState().prefs.speed;
  const values = parse(text);
  const kind: Kind = goal === "falling" ? "min" : "max";
  const items = useMemo(() => values?.map((value, i) => ({ id: `u${i}`, value })), [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = useMemo(
    () =>
      items
        ? traceHeapSort(items, {
            kind,
            rounds: goal === "top3" ? Math.min(3, items.length) : undefined,
          })
        : undefined,
    [items, kind, goal],
  );
  const tags = useMemo(() => (values ? tagsFor(values) : {}), [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const trace = run?.trace ?? [];
  const m = useMicroRun(trace.length, speed, `${text}|${goal}`, 600);
  const frame = trace[m.started ? m.index : trace.length - 1];
  const state = frame?.state ?? EMPTY;
  const got = run ? valuesOf(run.after.items) : [];
  const check = values ? [...values].sort((x, y) => (kind === "max" ? x - y : y - x)) : [];
  const n = got.length;
  const k = goal === "top3" ? Math.min(3, n) : n;
  const right =
    goal === "top3"
      ? got.slice(n - k).join() === check.slice(n - k).join()
      : got.join() === check.join();
  const same = run && items ? keepsOrder(items, run.after.items) : true;
  const named = (xs: readonly { id: string; value: number }[]) =>
    xs.map((x) => `${x.value}${tags[x.id] ?? ""}`).join(", ");
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="sort-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: ο δικός σου πίνακας
        </span>
        <p className="text-text-2 text-[13px]">
          Γράψε έναν πίνακα. Πρώτα γίνεται heap, μετά η κορυφή πηγαίνει πίσω από τον φράχτη, ξανά
          και ξανά. Οι ίσες τιμές παίρνουν ένα γράμμα (α, β, …), για να φαίνεται αν αλλάζουν σειρά.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Πίνακας"
            aria-invalid={!values}
            className="border-border bg-surface-2 w-64 rounded-md border px-2 py-0.5 font-mono"
            data-testid="sort-input"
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
          {GOALS.map(([g, name]) => (
            <button
              key={g}
              type="button"
              className={chip}
              aria-pressed={goal === g}
              onClick={() => setGoal(g)}
            >
              {name}
            </button>
          ))}
        </div>
        <p className="text-muted text-[12.5px]" data-testid="sort-verdict">
          {!values || !run
            ? `Ως ${MAX_VALUES} ακέραιοι, από −99 ως 99, χωρισμένοι με κόμμα.`
            : `${goal === "top3" ? `Τα ${k} μεγαλύτερα: ${got.slice(n - k).join(", ")}` : `Αποτέλεσμα: ${named(run.after.items)}`}. Με ταξινόμηση της γλώσσας: ${right ? "ίδιο ✓" : "διαφορετικό ✗"}. Συγκρίσεις ${trace.at(-1)?.counters?.compares ?? 0}, ανταλλαγές ${trace.at(-1)?.counters?.swaps ?? 0}.${Object.keys(tags).length && goal !== "top3" ? ` Ίσες τιμές: ${same ? "κράτησαν τη σειρά τους, αυτή τη φορά" : "άλλαξαν σειρά"}.` : ""}`}
        </p>
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[400px]">
        <SortScene testId="sort-lab-scene" state={state} tags={tags} />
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
          <RichText text={frame?.message ?? "Γράψε έναν πίνακα για να ξεκινήσεις."} />
        </p>
        <SortPanel s={state} counters={frame?.counters ?? {}} tags={tags} />
      </div>
    </figure>
  );
}

const SIZES = [1000, 10_000, 100_000, 1_000_000];
type Order = "random" | "rising" | "falling" | "few";
const ORDERS: [Order, string][] = [
  ["random", "τυχαία"],
  ["rising", "αύξουσα"],
  ["falling", "φθίνουσα"],
  ["few", "10 διαφορετικές τιμές"],
];
const group = (x: number) => Math.round(x).toLocaleString("el-GR");
const one = (x: number) =>
  x.toLocaleString("el-GR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function valuesFor(n: number, order: Order): number[] {
  if (order === "rising") return Array.from({ length: n }, (_, i) => i);
  if (order === "falling") return Array.from({ length: n }, (_, i) => n - i);
  const r = randomValues(n, 20261217);
  return order === "few" ? r.map((x) => x % 10) : r;
}
/** Big arrays: comparisons of heap sort and merge sort, and the memory each needs. */
export function BigSortLab() {
  const [n, setN] = useState(100_000);
  const [order, setOrder] = useState<Order>("random");
  const r = useMemo(() => {
    const values = valuesFor(n, order);
    const heap = heapSort(values);
    const merge = mergeSortCompares(values);
    const ok =
      heap.a.every((x, i) => i === 0 || heap.a[i - 1] <= x) && heap.a.join() === merge.a.join();
    return { heap, merge: merge.compares, ok };
  }, [n, order]);
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="big-sort-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: ένα εκατομμύριο στοιχεία
        </span>
        <p className="text-text-2 text-[13px]">
          Ο ίδιος πίνακας ταξινομείται με heap sort και με merge sort. Μετριούνται οι συγκρίσεις ανά
          στοιχείο και η επιπλέον μνήμη που χρειάζεται ο καθένας.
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
        <dt className="text-text-2">Αποτέλεσμα</dt>
        <dd className="font-mono font-semibold" data-testid="big-ok">
          {r.ok ? "✓ ταξινομημένο, ίδιο με το merge sort" : "✗"}
        </dd>
        <dt className="text-text-2">Heap sort: συγκρίσεις ανά στοιχείο</dt>
        <dd className="font-mono font-semibold" data-testid="big-heap">
          {one(r.heap.compares / n)}
        </dd>
        <dt className="text-text-2">Heap sort: ανταλλαγές ανά στοιχείο</dt>
        <dd className="font-mono font-semibold" data-testid="big-swaps">
          {one(r.heap.swaps / n)}
        </dd>
        <dt className="text-text-2">Merge sort: συγκρίσεις ανά στοιχείο</dt>
        <dd className="font-mono font-semibold" data-testid="big-merge">
          {one(r.merge / n)}
        </dd>
        <dt className="text-text-2">log₂ n (θεωρητική τιμή, όχι μέτρηση)</dt>
        <dd className="font-mono font-semibold" data-testid="big-log">
          {one(Math.log2(n))}
        </dd>
        <dt className="text-text-2">Επιπλέον μνήμη</dt>
        <dd className="font-mono font-semibold">{`heap sort: καμία · merge sort: ${group(n)} θέσεις`}</dd>
      </dl>
    </figure>
  );
}

"use client";

import { useMemo, useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { HeapScene } from "@/components/viz/binary-heaps/HeapScene";
import { HeapPanel } from "@/components/viz/binary-heaps/HeapWorkspace";
import { RunControls } from "@/components/workspace/RunControls";
import { START } from "@/content/visual/building-a-heap";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  isHeap,
  itemsOf,
  plainHeap,
  still,
  traceInserts,
  valuesOf,
  type HeapRun,
  type Kind,
} from "@/lib/algorithms/binary-heaps/heap";
import { budget, floyd, traceBuild } from "@/lib/algorithms/building-a-heap/build";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";

type Way = "build" | "inserts" | "topDown";
const WAYS: [Way, string][] = [
  ["build", "κατασκευή από κάτω"],
  ["inserts", "εισαγωγές μία μία"],
  ["topDown", "λάθος σειρά"],
];
const MAX_ITEMS = 15;
const LIMIT = 99;
const ARRAYS: [string, number[]][] = [
  ["του μαθήματος", START],
  ["φθίνουσα", Array.from({ length: 15 }, (_, i) => 15 - i)],
  ["αύξουσα", Array.from({ length: 15 }, (_, i) => i + 1)],
  ["λάθος σειρά σπάει", [9, 7, 8, 3, 5, 4, 1]],
];
function parse(text: string): number[] | undefined {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  return parts.length >= 1 &&
    parts.length <= MAX_ITEMS &&
    nums.every((v) => Number.isInteger(v) && Math.abs(v) <= LIMIT)
    ? nums
    : undefined;
}
function runOf(values: number[], kind: Kind, way: Way): HeapRun {
  if (way === "inserts") return traceInserts(values, kind);
  return traceBuild(itemsOf(values, "b"), kind, { topDown: way === "topDown" });
}

/** Your own array, made into a heap three ways, step by step. */
export function BuildLab() {
  const [text, setText] = useState(START.join(", "));
  const [kind, setKind] = useState<Kind>("min");
  const [way, setWay] = useState<Way>("build");
  const speed = useStudyState().prefs.speed;
  const values = parse(text);
  const run = useMemo(() => (values ? runOf(values, kind, way) : undefined), [text, kind, way]); // eslint-disable-line react-hooks/exhaustive-deps
  const trace = run?.trace ?? [];
  const m = useMicroRun(trace.length, speed, `${text}|${kind}|${way}`, 700);
  const frame = trace[m.started ? m.index : trace.length - 1];
  const state = frame?.state ?? still(itemsOf(values ?? [], "b"), kind);
  const end = run ? valuesOf(run.after.items) : [];
  const swaps = run?.trace.at(-1)?.counters?.swaps ?? 0;
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="build-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο κατασκευής
        </span>
        <p className="text-text-2 text-[13px]">
          Γράψε έναν πίνακα ως {MAX_ITEMS} τιμών και φτιάξε τον heap με τρεις τρόπους. Σύγκρινε
          ανταλλαγές και αποτέλεσμα.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Πίνακας"
            aria-invalid={!values}
            className="border-border bg-surface-2 w-64 rounded-md border px-2 py-0.5 font-mono"
            data-testid="build-input"
          />
          {ARRAYS.map(([name, xs]) => (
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
          <span className="text-muted">Τρόπος:</span>
          {WAYS.map(([w, name]) => (
            <button
              key={w}
              type="button"
              className={chip}
              aria-pressed={way === w}
              onClick={() => setWay(w)}
            >
              {name}
            </button>
          ))}
          <span className="text-muted ml-2">Είδος:</span>
          {(["min", "max"] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={chip}
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
            >
              {k}-heap
            </button>
          ))}
        </div>
        <p className="text-muted text-[12.5px]" data-testid="build-verdict">
          {!values
            ? `Από 1 ως ${MAX_ITEMS} ακέραιοι, από −${LIMIT} ως ${LIMIT}, χωρισμένοι με κόμμα.`
            : `${isHeap(end, kind) ? "Βγήκε heap" : "Δεν βγήκε heap"}: ${end.join(", ")}. ${swaps} ${swaps === 1 ? "ανταλλαγή" : "ανταλλαγές"}${way === "build" ? `, ενώ το όριο για ${values.length} στοιχεία είναι ${budget(values.length)}` : ""}.`}
        </p>
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[400px]">
        <HeapScene testId="build-heap" state={state} />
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
        <HeapPanel s={state} counters={frame?.counters ?? {}} />
      </div>
    </figure>
  );
}

const SIZES = [15, 100, 1000, 10_000, 100_000];
type Order = "falling" | "random" | "rising";
const ORDERS: [Order, string][] = [
  ["falling", "φθίνουσα"],
  ["random", "τυχαία"],
  ["rising", "αύξουσα"],
];
const group = (x: number) => x.toLocaleString("el-GR");
function valuesFor(n: number, order: Order): number[] {
  if (order === "rising") return Array.from({ length: n }, (_, i) => i + 1);
  if (order === "falling") return Array.from({ length: n }, (_, i) => n - i);
  let s = 20261215;
  return Array.from({ length: n }, () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return (s >> 8) % 1_000_000;
  });
}

/** Steps of both ways for any size up to 100.000, counted on a real run. */
export function RaceLab() {
  const [n, setN] = useState(1000);
  const [order, setOrder] = useState<Order>("falling");
  const result = useMemo(() => {
    const values = valuesFor(n, order);
    const pushes = plainHeap();
    for (const x of values) pushes.push(x);
    return { inserts: pushes.work, build: floyd(values).work };
  }, [n, order]);
  const most = Math.max(result.inserts, result.build);
  const rows: [string, number, string][] = [
    ["εισαγωγές μία μία", result.inserts, "race-inserts"],
    ["κατασκευή από κάτω", result.build, "race-build"],
  ];
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="race-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: πόσα βήματα;
        </span>
        <p className="text-text-2 text-[13px]">
          Διάλεξε μέγεθος και σειρά άφιξης. Μετριούνται οι συγκρίσεις και οι ανταλλαγές μιας
          πραγματικής εκτέλεσης και των δύο τρόπων.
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
      <div className="grid gap-3 p-4 text-[13.5px]">
        {rows.map(([name, work, id]) => (
          <div key={id} className="grid grid-cols-[10rem_1fr_7rem] items-center gap-3">
            <span className="text-text-2">{name}</span>
            <span className="bg-surface-2 h-3 overflow-hidden rounded-full">
              <span
                className="bg-accent block h-full rounded-full transition-[width] duration-300"
                style={{ width: `${(100 * work) / most}%` }}
              />
            </span>
            <span className="text-right font-mono" data-testid={id}>
              {group(work)}
            </span>
          </div>
        ))}
        <p className="text-text-2 text-[12.5px]" data-testid="race-note">
          {`Ανά στοιχείο: ${(result.inserts / n).toFixed(1).replace(".", ",")} με εισαγωγές, ${(result.build / n).toFixed(1).replace(".", ",")} με κατασκευή. Οι ανταλλαγές της κατασκευής δεν ξεπερνούν ποτέ τις ${group(budget(n))}.`}
        </p>
      </div>
    </figure>
  );
}

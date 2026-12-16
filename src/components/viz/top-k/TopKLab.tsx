"use client";

import { useMemo, useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { STREAM, K } from "@/content/visual/top-k";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { still, type Kind } from "@/lib/algorithms/binary-heaps/heap";
import { topK, traceTopK } from "@/lib/algorithms/top-k/topk";
import { TopKPanel } from "./TopKWorkspace";
import { TopKScene } from "./TopKScene";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";
const MAX_VALUES = 16;
const MAX_K = 7;
const EXAMPLES: [string, number[]][] = [
  ["του μαθήματος", STREAM],
  ["αύξουσα", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]],
  ["φθίνουσα", [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]],
  ["με διπλές", [5, 5, 3, 9, 9, 1, 5, 9, 2]],
];
function parse(text: string): number[] | undefined {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  return parts.length >= 1 &&
    parts.length <= MAX_VALUES &&
    nums.every((x) => Number.isInteger(x) && Math.abs(x) <= 99)
    ? nums
    : undefined;
}

/** Your own stream: the k biggest or smallest, value by value. */
export function StreamLab() {
  const [text, setText] = useState(STREAM.join(", "));
  const [k, setK] = useState(K);
  const [kind, setKind] = useState<Kind>("min");
  const speed = useStudyState().prefs.speed;
  const values = parse(text);
  const run = useMemo(
    () => (values ? traceTopK(values, Math.min(k, values.length), kind) : undefined),
    [text, k, kind], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const trace = run?.trace ?? [];
  const m = useMicroRun(trace.length, speed, `${text}|${k}|${kind}`, 600);
  const frame = trace[m.started ? m.index : trace.length - 1];
  const state = frame?.state ?? still([], kind);
  const fate = run?.after.fate ?? [];
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="stream-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: η δική σου ροή
        </span>
        <p className="text-text-2 text-[13px]">
          Γράψε μια ροή αριθμών και διάλεξε k. Ο heap κρατά πάντα την απάντηση για ό,τι φάνηκε ως
          τώρα.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Ροή"
            aria-invalid={!values}
            className="border-border bg-surface-2 w-64 rounded-md border px-2 py-0.5 font-mono"
            data-testid="stream-input"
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
          <span className="text-muted">k:</span>
          {Array.from({ length: MAX_K }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={chip}
              aria-pressed={k === n}
              onClick={() => setK(n)}
            >
              {n}
            </button>
          ))}
          <span className="text-muted ml-2">Θέλω τα:</span>
          <button
            type="button"
            className={chip}
            aria-pressed={kind === "min"}
            onClick={() => setKind("min")}
          >
            μεγαλύτερα
          </button>
          <button
            type="button"
            className={chip}
            aria-pressed={kind === "max"}
            onClick={() => setKind("max")}
          >
            μικρότερα
          </button>
        </div>
        <p className="text-muted text-[12.5px]" data-testid="stream-verdict">
          {!values
            ? `Ως ${MAX_VALUES} ακέραιοι, από −99 ως 99, χωρισμένοι με κόμμα.`
            : `${kind === "min" ? "Min" : "Max"}-heap μεγέθους ${Math.min(k, values.length)}. Πετάχτηκαν αμέσως ${fate.filter((f) => f === "out").length}, μπήκαν και βγήκαν αργότερα ${fate.filter((f) => f === "gone").length}.`}
        </p>
      </figcaption>
      <div className="stage-grid relative h-[480px] max-sm:h-[380px]">
        <TopKScene testId="stream-topk" state={state} />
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
        <TopKPanel s={state} counters={frame?.counters ?? {}} />
      </div>
    </figure>
  );
}

const SIZES = [1000, 10_000, 100_000, 1_000_000];
const KS = [1, 10, 100];
type Order = "random" | "rising" | "falling";
const ORDERS: [Order, string][] = [
  ["random", "τυχαία"],
  ["rising", "αύξουσα"],
  ["falling", "φθίνουσα"],
];
const group = (x: number) => Math.round(x).toLocaleString("el-GR");
function valuesFor(n: number, order: Order): number[] {
  if (order === "rising") return Array.from({ length: n }, (_, i) => i);
  if (order === "falling") return Array.from({ length: n }, (_, i) => n - i);
  let s = 20261215;
  return Array.from({ length: n }, () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s;
  });
}
/** Big streams: how many values ever get into the heap, against k · ln(n / k). */
export function BigStreamLab() {
  const [n, setN] = useState(100_000);
  const [k, setK] = useState(10);
  const [order, setOrder] = useState<Order>("random");
  const r = useMemo(() => {
    const values = valuesFor(n, order);
    return topK(values, k);
  }, [n, k, order]);
  const guess = k * Math.log(n / k);
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="big-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: πόσοι μπαίνουν ποτέ;
        </span>
        <p className="text-text-2 text-[13px]">
          Μια ροή μέχρι ένα εκατομμύριο τιμές. Μετριέται πόσες τιμές μπήκαν ποτέ στον heap αφού
          γέμισε, σε πραγματική εκτέλεση.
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
          <span className="text-muted ml-2">k:</span>
          {KS.map((x) => (
            <button
              key={x}
              type="button"
              className={chip}
              aria-pressed={k === x}
              onClick={() => setK(x)}
            >
              {x}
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
        <dt className="text-text-2">Μπήκαν στον heap αφού γέμισε</dt>
        <dd className="font-mono font-semibold" data-testid="big-entered">
          {group(r.entered)}
        </dd>
        <dt className="text-text-2">Εκτίμηση k · ln(n / k), για τυχαία σειρά</dt>
        <dd className="font-mono font-semibold" data-testid="big-guess">
          {group(guess)}
        </dd>
        <dt className="text-text-2">Πετάχτηκαν με μία σύγκριση</dt>
        <dd className="font-mono font-semibold">{group(n - k - r.entered)}</dd>
        <dt className="text-text-2">Βήματα ανά τιμή</dt>
        <dd className="font-mono font-semibold" data-testid="big-work">
          {(r.work / n).toFixed(2).replace(".", ",")}
        </dd>
        <dt className="text-text-2">Στη μνήμη</dt>
        <dd className="font-mono font-semibold">{`${k} τιμές από ${group(n)}`}</dd>
      </dl>
    </figure>
  );
}

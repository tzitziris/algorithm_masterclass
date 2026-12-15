"use client";

import { useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { START } from "@/content/visual/binary-heaps";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  before,
  itemsOf,
  levelsFor,
  parentOf,
  still,
  traceExtract,
  traceInsert,
  traceRemove,
  traceRule,
  valuesOf,
  type HeapRun,
  type Item,
  type Kind,
} from "@/lib/algorithms/binary-heaps/heap";
import { HeapScene } from "./HeapScene";
import { HeapPanel } from "./HeapWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";
const field = "border-border bg-surface-2 w-16 rounded-md border px-2 py-0.5 font-mono";

type Act = { kind: "push"; x: number } | { kind: "pop" } | { kind: "remove"; x: number };
interface Work {
  items: Item[];
  kind: Kind;
  act?: Act;
}
const MAX_ITEMS = 15;
const LIMIT = 99;

function runOf({ items, kind, act }: Work): HeapRun | undefined {
  if (!act) return undefined;
  if (act.kind === "push") return traceInsert(items, kind, act.x);
  if (act.kind === "pop") return traceExtract(items, kind);
  return traceRemove(items, kind, act.x);
}
/** a heap of the other kind, made by pushing the same values one by one */
const remade = (values: number[], kind: Kind) => {
  let items: Item[] = [];
  for (const x of values) items = traceInsert(items, kind, x).after.items;
  return items;
};

/** Your own heap: push, pop, remove a value, switch between min and max. */
export function HeapLab() {
  const [w, setW] = useState<Work>({ items: itemsOf(START, "l"), kind: "min" });
  const [x, setX] = useState(4);
  const speed = useStudyState().prefs.speed;
  const run = runOf(w);
  const now = run ? run.after.items.filter((it) => it.id !== "hole") : w.items;
  const trace = run?.trace ?? [];
  const key = `${valuesOf(w.items).join()}|${w.kind}|${JSON.stringify(w.act ?? null)}`;
  const m = useMicroRun(trace.length, speed, key, 900);
  const frame = trace[m.started ? m.index : trace.length - 1];
  const state = frame?.state ?? still(w.items, w.kind);
  const okX = Number.isInteger(x) && Math.abs(x) <= LIMIT;
  const act = (a: Act) => setW({ items: now, kind: w.kind, act: a });
  const values = valuesOf(now);
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="heap-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο heap
        </span>
        <p className="text-text-2 text-[13px]">
          Βάλε και βγάλε τιμές, ή πάτα έναν κόμβο για να τον αφαιρέσεις από τη μέση. Δες πόσες
          συγκρίσεις κάνει κάθε πράξη.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <label className="flex items-center gap-1.5">
            <span className="text-muted">Τιμή:</span>
            <input
              type="number"
              value={x}
              onChange={(e) => setX(e.target.valueAsNumber)}
              aria-invalid={!okX}
              className={field}
              data-testid="lab-x"
            />
          </label>
          <button
            type="button"
            className={chip}
            disabled={!okX || now.length >= MAX_ITEMS}
            onClick={() => act({ kind: "push", x })}
          >
            push
          </button>
          <button
            type="button"
            className={chip}
            disabled={!now.length}
            onClick={() => act({ kind: "pop" })}
          >
            pop
          </button>
          <button
            type="button"
            className={chip}
            disabled={!okX || !now.length}
            onClick={() => act({ kind: "remove", x })}
          >
            remove
          </button>
          <span className="text-muted ml-2">Είδος:</span>
          {(["min", "max"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              className={chip}
              aria-pressed={w.kind === kind}
              onClick={() => kind !== w.kind && setW({ items: remade(values, kind), kind })}
            >
              {kind}-heap
            </button>
          ))}
          <button
            type="button"
            className={chip}
            onClick={() => setW({ items: itemsOf(START, "l"), kind: "min" })}
          >
            από την αρχή
          </button>
        </div>
        <p className="text-muted text-[12.5px]" data-testid="lab-hint">
          {!okX
            ? `Ακέραιοι από −${LIMIT} ως ${LIMIT}.`
            : now.length >= MAX_ITEMS
              ? `Ως ${MAX_ITEMS} στοιχεία: κάνε pop για να χωρέσει άλλο.`
              : `${now.length} στοιχεία σε ${levelsFor(now.length)} επίπεδα. Η επόμενη ελεύθερη θέση είναι η ${now.length}.`}
        </p>
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[400px]">
        <HeapScene
          testId="lab-heap"
          state={state}
          onNode={(id) => {
            const item = now.find((it) => it.id === id);
            return item && !m.playing
              ? {
                  name: `Αφαίρεση του ${item.value}`,
                  run: () => {
                    setX(item.value);
                    act({ kind: "remove", x: item.value });
                  },
                }
              : undefined;
          }}
        />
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
          <RichText text={frame?.message ?? "Διάλεξε πράξη για να ξεκινήσεις."} />
        </p>
        <HeapPanel s={state} counters={frame?.counters ?? {}} />
      </div>
    </figure>
  );
}

const EXAMPLES: [string, number[]][] = [
  ["heap", [1, 3, 2, 7, 4, 5, 6]],
  ["ταξινομημένος", [1, 2, 3, 4, 5, 6, 7]],
  ["ένα λάθος", [1, 3, 2, 7, 4, 0, 6]],
  ["ανάποδα", [9, 7, 8, 3, 6, 5, 4]],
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

/** Any array, read as a tree: which edges break the rule of a min- or max-heap. */
export function RuleLab() {
  const [text, setText] = useState("1, 3, 2, 7, 4, 0, 6");
  const [kind, setKind] = useState<Kind>("min");
  const values = parse(text);
  const items = itemsOf(values ?? [], "r");
  const broken = (values ?? []).flatMap((v, i) =>
    i > 0 && before(kind, v, values![parentOf(i)]) ? [i] : [],
  );
  const run = traceRule(items, kind);
  const state = values
    ? {
        ...still(items, kind),
        checked: values.map((_, i) => i).filter((i) => i > 0 && !broken.includes(i)),
        bad: broken[0],
      }
    : still([], kind);
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="rule-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: είναι heap;
        </span>
        <p className="text-text-2 text-[13px]">
          Γράψε έναν πίνακα. Διαβάζεται ως δέντρο, επίπεδο προς επίπεδο, και ελέγχεται κάθε ακμή.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Πίνακας"
            aria-invalid={!values}
            className="border-border bg-surface-2 w-56 rounded-md border px-2 py-0.5 font-mono"
            data-testid="rule-input"
          />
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
      </figcaption>
      <div className="stage-grid relative h-[420px] max-sm:h-[340px]">
        <HeapScene testId="rule-heap" state={state} />
      </div>
      <p
        className="border-border text-text-2 border-t p-4 text-[13.5px]"
        data-testid="rule-verdict"
      >
        {!values
          ? `Από 1 ως ${MAX_ITEMS} ακέραιοι, από −${LIMIT} ως ${LIMIT}, χωρισμένοι με κόμμα.`
          : broken.length
            ? `Δεν είναι ${kind}-heap: ${broken.length === 1 ? "σπάει 1 ακμή" : `σπάνε ${broken.length} ακμές`}, ${broken.map((i) => `${values[parentOf(i)]} → ${values[i]}`).join(", ")}. Με κόκκινο η πρώτη.`
            : `Είναι ${kind}-heap: και οι ${values.length - 1} ακμές τηρούν τον κανόνα, με ${run.trace.at(-1)?.counters?.compares ?? 0} συγκρίσεις.`}
      </p>
    </figure>
  );
}

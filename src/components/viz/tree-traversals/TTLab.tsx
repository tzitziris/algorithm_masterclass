"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { ORDERS } from "@/content/visual/tree-traversals";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  traceDepth,
  traceLoop,
  traceRebuild,
  type Order,
  type TTRun,
} from "@/lib/algorithms/tree-traversals/walks";
import {
  fromSlots,
  inorderLayout,
  slotLayout,
  slotParent,
  withoutSlot,
  type Slots,
  type Tree,
} from "@/lib/algorithms/trees/tree";
import { TTScene } from "./TTScene";
import { TTPanel } from "./TTWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";
const field =
  "border-border bg-bg text-text h-8 w-44 min-w-0 rounded-md border px-2 font-mono text-[13px]";
const LETTERS = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟ".split("");
const HEIGHT = 3;
const take = (...at: number[]): Slots => LETTERS.map((x, i) => (at.includes(i) ? x : null));
const PRESETS: [string, Slots][] = [
  ["ανισομερές", take(0, 1, 2, 3, 4, 6, 9, 13)],
  ["γεμάτο", take(0, 1, 2, 3, 4, 5, 6)],
  ["αλυσίδα", take(0, 1, 3, 7)],
  ["μόνο ρίζα", take(0)],
];
const KINDS: [Order, string][] = [
  ["pre", "pre-order"],
  ["in", "in-order"],
  ["post", "post-order"],
  ["level", "level-order"],
  ["stack", "με στοίβα"],
];
const runOf = (tree: Tree, order: Order): TTRun =>
  order === "level"
    ? traceLoop(tree, "queue")
    : order === "stack"
      ? traceLoop(tree, "stack")
      : traceDepth(tree, order);

/** Any tree of up to fifteen nodes, visited in any of the five ways. */
export function TTLab() {
  const speed = useStudyState().prefs.speed;
  const [slots, setSlots] = useState<Slots>(PRESETS[0][1]);
  const [order, setOrder] = useState<Order>("in");
  const [version, setVersion] = useState(0);
  const tree = fromSlots(slots);
  const { trace, after } = runOf(tree, order);
  const r = useMicroRun(trace.length, speed, `${version}`, 800);
  const frame = r.started ? trace[r.index] : trace[trace.length - 1];
  const state = frame?.state ?? after;
  const change = (next: Slots, kind = order) => {
    setSlots(next);
    setOrder(kind);
    setVersion((v) => v + 1);
  };
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="tt-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο διάσχισης
        </span>
        <p className="text-text-2 text-[13px]">
          Πάτα μια διακεκομμένη θέση για να κρεμάσεις κόμβο, ή έναν κόμβο για να αφαιρέσεις το
          υποδέντρο του.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Σειρά:</span>
          {KINDS.map(([kind, name]) => (
            <button
              key={kind}
              type="button"
              className={chip}
              aria-pressed={order === kind}
              onClick={() => change(slots, kind)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Δέντρο:</span>
          {PRESETS.map(([name, preset]) => (
            <button key={name} type="button" className={chip} onClick={() => change(preset)}>
              {name}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="stage-grid relative h-[580px] max-sm:h-[440px]">
        <TTScene
          state={state}
          layout={slotLayout(tree, HEIGHT)}
          cells={Math.max(7, Object.keys(tree.nodes).length)}
          shadow={order === "in"}
          ghosts
          onSlot={(depth, pos) => {
            const i = 2 ** depth - 1 + pos;
            if (i > 0 && slots[slotParent(i)] === null) return undefined;
            return () => change(slots.map((x, k) => (k === i ? LETTERS[i] : x)));
          }}
          onNode={(id) => ({
            name: `Κόμβος ${id}: αφαίρεση του υποδέντρου`,
            run: () => change(withoutSlot(slots, LETTERS.indexOf(id))),
          })}
          testId="lab-tt"
        />
        {trace.length > 0 && (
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
          <RichText text={frame?.message ?? "Κενό δέντρο: καμία επίσκεψη."} />
        </p>
        <div className="grid content-start gap-1">
          <TTPanel s={state} calls={order !== "level" && order !== "stack"} />
          <p className="text-[12.5px]" data-testid="lab-peak">
            Περίμεναν μαζί, το πολύ: {trace.at(-1)?.counters?.peak ?? 0}
          </p>
        </div>
      </div>
    </figure>
  );
}

const MAX = 7;
const read = (text: string) => [...text.replace(/[\s,]+/g, "").toUpperCase()];
const SAMPLES: [string, string, string][] = [
  ["γεμάτο", ORDERS.pre.join(""), ORDERS.in.join("")],
  ["αριστερή αλυσίδα", "ΑΒΓΔ", "ΔΓΒΑ"],
  ["δεξιά αλυσίδα", "ΑΒΓΔ", "ΑΒΓΔ"],
  ["αδύνατο", "ΑΒΓ", "ΓΑΒ"],
];

/** The tree behind a pre-order and an in-order, or the news that there is none. */
export function RebuildLab() {
  const speed = useStudyState().prefs.speed;
  const [pre, setPre] = useState(SAMPLES[0][1]);
  const [inn, setInn] = useState(SAMPLES[0][2]);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<{ id: number; run: TTRun }>(() => ({
    id: 0,
    run: traceRebuild(ORDERS.pre, ORDERS.in)!,
  }));
  const { trace, after } = job.run;
  const r = useMicroRun(trace.length, speed, `${job.id}`, 900);
  const frame = trace[r.started ? r.index : trace.length - 1];

  const start = (a: string, b: string) => {
    const [p, i] = [read(a), read(b)];
    if (!p.length || p.length > MAX || [...p, ...i].some((x) => !/\p{L}/u.test(x)))
      return setError(`Γράψε 1 έως ${MAX} γράμματα σε κάθε σειρά.`);
    if (new Set(p).size !== p.length) return setError("Κάθε γράμμα μόνο μία φορά.");
    if ([...p].sort().join() !== [...i].sort().join())
      return setError("Οι δύο σειρές πρέπει να έχουν τα ίδια γράμματα.");
    const run = traceRebuild(p, i);
    if (!run) return setError("Κανένα δέντρο δεν έχει αυτές τις δύο σειρές.");
    setError(null);
    setJob((j) => ({ id: j.id + 1, run }));
  };

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="rebuild-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο ανακατασκευής
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            start(pre, inn);
          }}
        >
          {(
            [
              ["pre-order", pre, setPre],
              ["in-order", inn, setInn],
            ] as const
          ).map(([name, value, set]) => (
            <label key={name} className="text-muted flex items-center gap-2">
              {name}
              <input
                value={value}
                onChange={(e) => set(e.target.value)}
                className={field}
                aria-label={`Σειρά ${name}`}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
          ))}
          <Button size="sm" variant="secondary" type="submit" data-testid="rebuild-run">
            Χτίσε
          </Button>
          <span className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            {SAMPLES.map(([name, a, b]) => (
              <button
                key={name}
                type="button"
                className={chip}
                onClick={() => {
                  setPre(a);
                  setInn(b);
                  start(a, b);
                }}
              >
                {name}
              </button>
            ))}
          </span>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[540px] max-sm:h-[440px]">
        <TTScene
          state={frame.state}
          layout={inorderLayout(after.tree)}
          cells={after.rows[0].items.length}
          rebuild
          ghosts={false}
          testId="lab-rebuild"
        />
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
      <p
        className="border-border text-text-2 border-t p-4 text-[13.5px]"
        aria-live="polite"
        data-testid="rebuild-message"
      >
        <RichText text={frame.message} />
      </p>
    </figure>
  );
}

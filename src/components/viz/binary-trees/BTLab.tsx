"use client";

import { useState } from "react";
import { BarRows } from "@/components/viz/iso/BarRows";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { LETTERS, num } from "@/content/visual/binary-trees";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  minHeight,
  perLevel,
  still,
  traceMeasure,
  type BTRun,
} from "@/lib/algorithms/binary-trees/measure";
import { fromSlots, slotLayout } from "@/lib/algorithms/trees/tree";
import { BTScene } from "./BTScene";
import { BTPanel, ShapeList } from "./BTWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";
const HEIGHT = 3;
type Slots = (string | null)[];
const take = (...at: number[]): Slots => LETTERS.map((x, i) => (at.includes(i) ? x : null));
const PRESETS: [string, Slots][] = [
  ["perfect", take(0, 1, 2, 3, 4, 5, 6)],
  ["complete", take(0, 1, 2, 3, 4, 5, 6, 7, 8, 9)],
  ["full", take(0, 1, 2, 5, 6, 11, 12)],
  ["αλυσίδα", take(0, 1, 4, 9)],
  ["όλα", take(...LETTERS.map((_, i) => i))],
  ["μόνο ρίζα", take(0)],
];
type Job = "size" | "height";

/** Build a tree by hand: click an empty place to add a node, a node to remove its subtree. */
export function BTLab() {
  const speed = useStudyState().prefs.speed;
  const [slots, setSlots] = useState<Slots>(PRESETS[1][1]);
  const [job, setJob] = useState<{ id: number; what: Job; run: BTRun } | null>(null);
  const tree = fromSlots(slots);
  const r = useMicroRun(job?.run.trace.length ?? 0, speed, `${job?.id ?? "none"}`, 700);
  const frame = job ? job.run.trace[r.started ? r.index : job.run.trace.length - 1] : undefined;
  const state = frame?.state ?? still(tree);

  const change = (next: Slots) => {
    setSlots(next);
    setJob(null);
  };
  const start = (what: Job) =>
    setJob((j) => ({ id: (j?.id ?? 0) + 1, what, run: traceMeasure(tree, what) }));
  const parentOf = (i: number) => (i - 1) >> 1;
  /** slot i and everything below it */
  const without = (i: number): Slots =>
    slots.map((x, k) => {
      for (let a = k; a >= i; a = parentOf(a)) if (a === i) return null;
      return x;
    });

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="bt-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Φτιάξε το δέντρο σου
        </span>
        <p className="text-text-2 text-[13px]">
          Πάτα μια διακεκομμένη θέση για να κρεμάσεις κόμβο. Πάτα έναν κόμβο για να αφαιρέσεις το
          υποδέντρο του.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          {PRESETS.map(([name, preset]) => (
            <button key={name} type="button" className={chip} onClick={() => change(preset)}>
              {name}
            </button>
          ))}
          <span className="text-muted ml-2">Μέτρησε:</span>
          {(["size", "height"] as const).map((what) => (
            <button
              key={what}
              type="button"
              className={chip}
              aria-pressed={job?.what === what}
              disabled={tree.root === null}
              onClick={() => start(what)}
              data-testid={`bt-${what}`}
            >
              {what === "size" ? "μέγεθος" : "ύψος"}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[420px]">
        <BTScene
          state={state}
          layout={slotLayout(tree, HEIGHT)}
          ghosts
          onSlot={(depth, pos) => {
            const i = 2 ** depth - 1 + pos;
            if (i > 0 && slots[parentOf(i)] === null) return undefined;
            return () => change(slots.map((x, k) => (k === i ? LETTERS[i] : x)));
          }}
          onNode={(id) => ({
            name: `Κόμβος ${id}: αφαίρεση του υποδέντρου`,
            run: () => change(without(LETTERS.indexOf(id))),
          })}
          testId="lab-bt"
        />
        {job && (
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
      <div className="border-border text-text-2 grid gap-4 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <BTPanel s={state} />
          <p aria-live="polite" data-testid="lab-message">
            <RichText
              text={
                frame?.message ??
                (tree.root === null ? "Κενό δέντρο: ύψος −1." : "Διάλεξε τι θα μετρήσεις.")
              }
            />
          </p>
        </div>
        <ShapeList tree={tree} />
      </div>
    </figure>
  );
}

const MOST = 1023;

/** How n nodes spread over the levels of the lowest tree. */
export function LevelLab() {
  const [n, setN] = useState(100);
  const counts = perLevel(n);
  const low = minHeight(n);
  const last = counts[counts.length - 1];
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="level-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Κόμβοι ανά επίπεδο
        </span>
        <label className="text-muted flex items-center gap-3 text-[13px]">
          κόμβοι
          <input
            type="range"
            min={1}
            max={MOST}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="flex-1 accent-[var(--accent)]"
            aria-label="Πλήθος κόμβων"
          />
          <b className="text-text w-12 font-mono">{num(n)}</b>
        </label>
      </figcaption>
      <div className="stage-grid relative h-[380px] max-sm:h-[320px]">
        <BarRows
          testId="lab-levels"
          data={{ "data-levels": counts.join(",") }}
          scale={Math.max(...counts) * 1.15}
          front={4}
          label={`${n} κόμβοι σε ${counts.length} επίπεδα: ${counts.join(", ")}.`}
          rows={[
            {
              caption: "ΒΑΘΟΣ",
              values: counts,
              roleOf: (k) => (k === counts.length - 1 ? "found" : "read"),
              tip: `${num(Math.max(...counts))} κόμβοι`,
            },
          ]}
        />
      </div>
      <p className="border-border text-text-2 border-t p-4 text-[13.5px]" data-testid="level-stats">
        Μικρότερο ύψος {low}, μεγαλύτερο {num(n - 1)}. Το τελευταίο επίπεδο έχει {num(last)} από τις{" "}
        {num(2 ** low)} θέσεις του γεμάτες.
      </p>
    </figure>
  );
}

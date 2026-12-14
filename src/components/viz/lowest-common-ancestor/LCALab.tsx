"use client";

import { useState, type ReactNode } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { total } from "@/content/visual/lowest-common-ancestor";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  searchTree,
  traceClimb,
  traceDown,
  traceReport,
  traceSearchTree,
  type LCARun,
  type LCAState,
} from "@/lib/algorithms/lowest-common-ancestor/lca";
import {
  fromSlots,
  slotLayout,
  slotParent,
  withoutSlot,
  type Slots,
  type Tree,
} from "@/lib/algorithms/trees/tree";
import { LCAScene } from "./LCAScene";
import { LCAPanel } from "./LCAWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5";
const LETTERS = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟ".split("");
const HEIGHT = 3;
const take = (...at: number[]): Slots => LETTERS.map((x, i) => (at.includes(i) ? x : null));

type Way = "climb" | "down" | "report" | "safe";
const WAYS: [Way, string][] = [
  ["climb", "ανεβαίνουν μαζί"],
  ["down", "από τη ρίζα"],
  ["report", "μία αναδρομή"],
  ["safe", "με μετρητή"],
];
const runOf = (tree: Tree, p: string, q: string, way: Way): LCARun =>
  way === "climb"
    ? traceClimb(tree, p, q)
    : way === "down"
      ? traceDown(tree, p, q)
      : traceReport(tree, p, q, way === "safe");

interface Question {
  slots: Slots;
  p: string;
  q: string;
  /** which of the two the next click sets */
  next: "p" | "q";
}
const ask = (slots: Slots, p: string, q: string): Question => ({ slots, p, q, next: "p" });
const WIDE = take(0, 1, 2, 3, 4, 5, 6, 9, 10, 13);
const PRESETS: [string, Question][] = [
  ["διαφορετικό βάθος", ask(WIDE, "Κ", "Ζ")],
  ["κοντά", ask(WIDE, "Κ", "Λ")],
  ["ο ένας πάνω από τον άλλο", ask(WIDE, "Β", "Λ")],
  ["αλυσίδα", ask(take(0, 1, 3, 7), "Θ", "Δ")],
];
/** the same question with node x as the one that was due */
const pick = (o: Question, x: string): Question =>
  x === o.p || x === o.q ? o : { ...o, [o.next]: x, next: o.next === "p" ? "q" : "p" };

/** Frame of both labs: choices, stage with playback, message and panel. */
function Lab({
  run,
  version,
  name,
  testId,
  choices,
  scene,
  children,
}: {
  run: LCARun;
  version: string;
  name: string;
  testId: string;
  choices: ReactNode;
  scene(state: LCAState): ReactNode;
  children?: ReactNode;
}) {
  const speed = useStudyState().prefs.speed;
  const { trace } = run;
  const r = useMicroRun(trace.length, speed, version, 900);
  const frame = trace[r.started ? r.index : trace.length - 1];
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid={testId}
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          {name}
        </span>
        {choices}
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[400px]">
        {scene(frame.state)}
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
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={frame.message} />
        </p>
        <div className="grid content-start gap-2">
          <LCAPanel s={frame.state} line={frame.line!} count={total({ ...run, trace: [frame] })} />
          {children}
        </div>
      </div>
    </figure>
  );
}

/** Any tree of up to fifteen nodes, any two of them, four ways to the answer. */
export function LCALab() {
  const [o, setO] = useState<Question>(PRESETS[0][1]);
  const [way, setWay] = useState<Way>("report");
  const [cut, setCut] = useState(false);
  const tree = fromSlots(o.slots);
  const both = !!tree.nodes[o.p] && !!tree.nodes[o.q];
  // only the recursive versions can be asked about a node that is not there
  const used = both || way === "safe" ? way : "report";
  const run = runOf(tree, o.p, o.q, used);
  return (
    <Lab
      name="Εργαστήριο κοινού προγόνου"
      testId="lca-lab"
      run={run}
      version={`${o.slots.join()}|${o.p}|${o.q}|${used}`}
      scene={(state) => (
        <LCAScene
          testId="lab-lca"
          state={state}
          layout={slotLayout(tree, HEIGHT)}
          ghosts
          onSlot={(depth, pos) => {
            const i = 2 ** depth - 1 + pos;
            if (o.slots[slotParent(i)] === null) return undefined;
            return () => setO({ ...o, slots: o.slots.map((x, k) => (k === i ? LETTERS[i] : x)) });
          }}
          onNode={(id) => {
            if (!cut)
              return { name: `Κόμβος ${id}: κάν' τον ${o.next}`, run: () => setO(pick(o, id)) };
            if (id === tree.root) return undefined;
            return {
              name: `Κόμβος ${id}: αφαίρεση του υποδέντρου`,
              run: () => setO({ ...o, slots: withoutSlot(o.slots, LETTERS.indexOf(id)) }),
            };
          }}
        />
      )}
      choices={
        <>
          <p className="text-text-2 text-[13px]">
            {cut
              ? "Πάτα έναν κόμβο για να αφαιρέσεις το υποδέντρο του. Μια διακεκομμένη θέση προσθέτει κόμβο."
              : `Πάτα έναν κόμβο για να τον κάνεις ${o.next}. Μια διακεκομμένη θέση προσθέτει κόμβο.`}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Το κλικ:</span>
            <button
              type="button"
              className={chip}
              aria-pressed={!cut}
              onClick={() => setCut(false)}
            >
              επιλέγει p και q
            </button>
            <button type="button" className={chip} aria-pressed={cut} onClick={() => setCut(true)}>
              αφαιρεί κόμβους
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Τρόπος:</span>
            {WAYS.map(([id, name]) => (
              <button
                key={id}
                type="button"
                className={`${chip} disabled:opacity-50`}
                aria-pressed={used === id}
                disabled={!both && (id === "climb" || id === "down")}
                onClick={() => setWay(id)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Παράδειγμα:</span>
            {PRESETS.map(([name, preset]) => (
              <button key={name} type="button" className={chip} onClick={() => setO(preset)}>
                {name}
              </button>
            ))}
          </div>
        </>
      }
    >
      <p className="text-[12.5px]" data-testid="lab-compare">
        {both
          ? `Η ίδια ερώτηση: ${total(traceClimb(tree, o.p, o.q), "moves")} ανεβάσματα, ${total(traceDown(tree, o.p, o.q))} αναγνώσεις από τη ρίζα, ${total(traceReport(tree, o.p, o.q))} με μία αναδρομή.`
          : "Ένας από τους δύο λείπει. Σύγκρινε το «μία αναδρομή» με το «με μετρητή»."}
      </p>
    </Lab>
  );
}

const VALUES = searchTree(HEIGHT);
const RANGES: [string, string][] = [
  ["5", "7"],
  ["3", "9"],
  ["10", "12"],
  ["13", "15"],
];
/** Two values of a search tree, and the first one between them on the way down. */
export function SplitLab() {
  const [o, setO] = useState<Question>(ask([], "5", "7"));
  const run = traceSearchTree(VALUES, o.p, o.q);
  const [lo, hi] = [Number(o.p), Number(o.q)].sort((a, b) => a - b);
  const between = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);
  return (
    <Lab
      name="Εργαστήριο: πού χωρίζουν δύο τιμές"
      testId="split-lab"
      run={run}
      version={`${o.p}|${o.q}`}
      scene={(state) => (
        <LCAScene
          testId="lab-split"
          state={state}
          layout={slotLayout(VALUES, HEIGHT)}
          onNode={(id) => ({
            name: `Τιμή ${id}: κάν' την ${o.next}`,
            run: () => setO(pick(o, id)),
          })}
        />
      )}
      choices={
        <>
          <p className="text-text-2 text-[13px]">Πάτα μια τιμή για να την κάνεις {o.next}.</p>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Παράδειγμα:</span>
            {RANGES.map(([p, q]) => (
              <button
                key={p}
                type="button"
                className={chip}
                aria-pressed={o.p === p && o.q === q}
                onClick={() => setO(ask([], p, q))}
              >
                {p} και {q}
              </button>
            ))}
          </div>
        </>
      }
    >
      <p className="text-[12.5px]" data-testid="split-between">
        Τιμές από {lo} ως {hi}: {between.join(", ")}. Η απάντηση είναι η πιο ψηλή από αυτές.
      </p>
    </Lab>
  );
}

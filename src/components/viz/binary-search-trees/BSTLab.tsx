"use client";

import { useState, type ReactNode } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import {
  dec,
  GOOD_ORDER,
  size,
  SORTED_ORDER,
  TRAP,
  TREE,
} from "@/content/visual/binary-search-trees";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  averageReads,
  fromOrder,
  isSearchTree,
  pathTo,
  shuffled,
  swapValues,
  traceBounds,
  traceBuild,
  traceFloor,
  traceInsert,
  traceNaive,
  traceSearch,
  type BSTRun,
  type BSTState,
} from "@/lib/algorithms/binary-search-trees/bst";
import { minHeight } from "@/lib/algorithms/binary-trees/measure";
import { heightOf, type Tree } from "@/lib/algorithms/trees/tree";
import { BSTScene } from "./BSTScene";
import { BSTPanel } from "./BSTWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";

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
  run: BSTRun;
  version: string;
  name: string;
  testId: string;
  choices: ReactNode;
  scene(state: BSTState): ReactNode;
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
          <BSTPanel s={frame.state} line={frame.line!} count={frame.counters?.looked ?? 0} />
          {children}
        </div>
      </div>
    </figure>
  );
}

type Op = "build" | "search" | "insert" | "floor";
interface Work {
  /** the values in order of arrival: they decide the tree */
  order: number[];
  op: Op;
  x: number;
}
const OPS: [Exclude<Op, "build">, string][] = [
  ["search", "αναζήτηση"],
  ["insert", "εισαγωγή"],
  ["floor", "floor"],
];
const MAX_VALUES = 12;
const MAX_HEIGHT = 7;
const ZIGZAG = [10, 90, 20, 80, 30, 70];
const runOf = ({ order, op, x }: Work): BSTRun => {
  if (op === "build") return traceBuild(order);
  const tree = fromOrder(order);
  return op === "search"
    ? traceSearch(tree, x)
    : op === "insert"
      ? traceInsert(tree, x)
      : traceFloor(tree, x);
};
/** what is in the tree once the operation on screen has finished */
const settled = ({ order, op, x }: Work) =>
  op === "insert" && !order.includes(x) ? [...order, x] : order;
const readsText = (n: number) => `${dec(n)} ${n === 1 ? "κόμβο" : "κόμβους"}`;

/** Your own values, in your own order: search, insert, floor, and the shape that comes out. */
export function BSTLab() {
  const [o, setO] = useState<Work>({ order: GOOD_ORDER, op: "search", x: 58 });
  const [typed, setTyped] = useState("37");
  const [seed, setSeed] = useState(1);
  const values = settled(o);
  const tree = fromOrder(values);
  const x = Number(typed);
  const valid = /^\d{1,2}$/.test(typed) && x > 0;
  const room =
    values.includes(x) || (values.length < MAX_VALUES && pathTo(tree, x).length <= MAX_HEIGHT);
  const build = (order: number[]) => setO({ order, op: "build", x: o.x });
  return (
    <Lab
      name="Εργαστήριο δέντρου αναζήτησης"
      testId="bst-lab"
      run={runOf(o)}
      version={`${o.order.join()}|${o.op}|${o.x}`}
      scene={(state) => (
        <BSTScene
          testId="lab-bst"
          state={state}
          onNode={(id) => ({
            name: `Αναζήτηση του ${id}`,
            run: () => {
              setTyped(id);
              setO({ order: values, op: "search", x: Number(id) });
            },
          })}
        />
      )}
      choices={
        <>
          <p className="text-text-2 text-[13px]">
            Γράψε έναν αριθμό και διάλεξε πράξη, ή πάτα έναν κόμβο για να τον αναζητήσεις.
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <label className="flex items-center gap-1.5">
              <span className="text-muted">Τιμή, 1 ως 99:</span>
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value.trim())}
                inputMode="numeric"
                aria-invalid={!valid}
                className="border-border bg-surface-2 w-14 rounded-md border px-2 py-0.5 font-mono"
                data-testid="lab-value"
              />
            </label>
            {OPS.map(([op, name]) => (
              <button
                key={op}
                type="button"
                className={chip}
                disabled={!valid || (op === "insert" && !room)}
                onClick={() => setO({ order: values, op, x })}
              >
                {name}
              </button>
            ))}
            {valid && !room && (
              <span className="text-text-2">Δεν χωρά άλλος κόμβος εκεί. Ξεκίνα από νέα σειρά.</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Χτίσε με σειρά άφιξης:</span>
            <button type="button" className={chip} onClick={() => build(GOOD_ORDER)}>
              καλή
            </button>
            <button type="button" className={chip} onClick={() => build(SORTED_ORDER)}>
              ταξινομημένη
            </button>
            <button type="button" className={chip} onClick={() => build(ZIGZAG)}>
              ζιγκ ζαγκ
            </button>
            <button
              type="button"
              className={chip}
              onClick={() => {
                build(shuffled(GOOD_ORDER.length, seed).map((k) => SORTED_ORDER[k - 1]));
                setSeed(seed + 1);
              }}
            >
              τυχαία
            </button>
          </div>
        </>
      }
    >
      <p className="text-[12.5px]" data-testid="lab-shape">
        Σειρά άφιξης: {values.join(", ")}. Ύψος {heightOf(tree)}, το μικρότερο δυνατό{" "}
        {minHeight(size(tree))}. Μια αναζήτηση διαβάζει κατά μέσο όρο{" "}
        {readsText(averageReads(values))}.
      </p>
    </Lab>
  );
}

type Check = "naive" | "bounds";
const SHAPES: [string, Tree][] = [
  ["σωστό δέντρο", TREE],
  ["παγίδα", TRAP],
  ["λάθος παιδί", swapValues(TREE, "20", "9")],
];
/** Exchange two values and see which check notices. */
export function RuleLab() {
  const [tree, setTree] = useState<Tree>(TRAP);
  const [picked, setPicked] = useState<string>();
  const [check, setCheck] = useState<Check>("naive");
  const answers = [traceNaive(tree), traceBounds(tree)].map((r) => r.after.verdict);
  return (
    <Lab
      name="Εργαστήριο: ποιος έλεγχος το πιάνει;"
      testId="rule-lab"
      run={check === "naive" ? traceNaive(tree) : traceBounds(tree)}
      version={`${JSON.stringify(tree)}|${check}`}
      scene={(state) => (
        <BSTScene
          testId="lab-rule"
          state={state}
          picked={picked}
          onNode={(id) => ({
            name: picked
              ? `Ανταλλαγή του ${picked} με το ${id}`
              : `Επιλογή του ${id} για ανταλλαγή`,
            run: () => {
              if (picked && picked !== id) setTree(swapValues(tree, picked, id));
              setPicked(picked ? undefined : id);
            },
          })}
        />
      )}
      choices={
        <>
          <p className="text-text-2 text-[13px]">
            {picked
              ? `Διάλεξες το ${picked}. Πάτα έναν δεύτερο κόμβο για να αλλάξουν θέση.`
              : "Πάτα δύο κόμβους για να ανταλλάξουν τιμές."}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Έλεγχος:</span>
            <button
              type="button"
              className={chip}
              aria-pressed={check === "naive"}
              onClick={() => setCheck("naive")}
            >
              μόνο τα παιδιά
            </button>
            <button
              type="button"
              className={chip}
              aria-pressed={check === "bounds"}
              onClick={() => setCheck("bounds")}
            >
              με όρια
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Παράδειγμα:</span>
            {SHAPES.map(([name, shape]) => (
              <button
                key={name}
                type="button"
                className={chip}
                onClick={() => {
                  setTree(shape);
                  setPicked(undefined);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      }
    >
      <p className="text-[12.5px]" data-testid="rule-compare">
        Μόνο τα παιδιά: {String(answers[0])}. Με όρια: {String(answers[1])}. Είναι δέντρο
        αναζήτησης: {isSearchTree(tree) ? "ναι" : "όχι"}.
      </p>
    </Lab>
  );
}

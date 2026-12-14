"use client";

import { useState, type ReactNode } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { CHAIN, COLORED, RED, SORTED, SPARSE } from "@/content/visual/balanced-trees";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  avlDelete,
  avlFrom,
  avlInsert,
  isAVL,
  rotate,
  still,
  traceColors,
  traceDelete,
  traceInsert,
  traceRotation,
  type BalRun,
  type BalState,
} from "@/lib/algorithms/balanced-trees/avl";
import { fromOrder, shuffled, withValue } from "@/lib/algorithms/binary-search-trees/bst";
import { minHeight } from "@/lib/algorithms/binary-trees/measure";
import { fresh, without } from "@/lib/algorithms/bst-deletion/deletion";
import { heightOf, type Side, type Tree } from "@/lib/algorithms/trees/tree";
import { BalScene } from "./BalScene";
import { BalPanel } from "./BalWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";
const size = (t: Tree) => Object.keys(t.nodes).length;

/** Frame of the labs: choices, stage with playback, message and panel. */
function Lab({
  run,
  idle,
  version,
  name,
  testId,
  choices,
  scene,
  children,
}: {
  /** nothing to play yet: `idle` is shown */
  run?: BalRun;
  idle: { state: BalState; line: string; message: string };
  version: string;
  name: string;
  testId: string;
  choices: ReactNode;
  scene(state: BalState): ReactNode;
  children?: ReactNode;
}) {
  const speed = useStudyState().prefs.speed;
  const trace = run?.trace ?? [];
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
        {scene(frame?.state ?? idle.state)}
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
          <RichText text={frame?.message ?? idle.message} />
        </p>
        <div className="grid content-start gap-2">
          <BalPanel
            s={frame?.state ?? idle.state}
            line={frame?.line ?? idle.line}
            counters={frame?.counters ?? {}}
          />
          {children}
        </div>
      </div>
    </figure>
  );
}

interface Work {
  avl: Tree;
  /** the same operations without repairs */
  plain: Tree;
  op?: { kind: "insert" | "delete"; x: number };
}
const MAX_VALUES = 14;
const ZIGZAG = [56, 12, 47, 25, 38];
const start = (order: number[]): Work => ({ avl: avlFrom(order), plain: fromOrder(order) });
/** both trees once the operation on screen has finished */
const settled = ({ avl, plain, op }: Work): Work =>
  !op
    ? { avl, plain }
    : op.kind === "insert"
      ? { avl: avlInsert(avl, op.x).tree, plain: withValue(plain, op.x) }
      : { avl: avlDelete(avl, op.x).tree, plain: fresh(without(plain, op.x)) };

/** Insert and delete your own values: the tree repairs itself, next to one that does not. */
export function AvlLab() {
  const [o, setO] = useState<Work>(start(SORTED));
  const [typed, setTyped] = useState("80");
  const [seed, setSeed] = useState(1);
  const now = settled(o);
  const x = Number(typed);
  const valid = /^\d{1,2}$/.test(typed) && x > 0;
  const has = (v: number) => now.avl.nodes[String(v)] !== undefined;
  const run = o.op && (o.op.kind === "insert" ? traceInsert : traceDelete)(o.avl, o.op.x);
  return (
    <Lab
      name="Εργαστήριο AVL"
      testId="avl-lab"
      run={run}
      idle={{
        state: still(o.avl),
        line: "in-begin",
        message: "Γράψε μια τιμή και πάτα εισαγωγή, ή πάτα έναν κόμβο για να τον διαγράψεις.",
      }}
      version={`${JSON.stringify(o.avl)}|${o.op?.kind}|${o.op?.x}`}
      scene={(state) => (
        <BalScene
          testId="lab-avl"
          state={state}
          onNode={(id) =>
            has(Number(id)) && size(now.avl) > 1
              ? {
                  name: `Διαγραφή του ${id}`,
                  run: () => setO({ ...now, op: { kind: "delete", x: Number(id) } }),
                }
              : undefined
          }
        />
      )}
      choices={
        <>
          <p className="text-text-2 text-[13px]">
            Πρόσθεσε τιμές ή πάτα έναν κόμβο για να τον διαγράψεις. Ο αριθμός στη γωνία είναι ύψος
            δεξιά μείον ύψος αριστερά.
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
            <button
              type="button"
              className={chip}
              disabled={!valid || (!has(x) && size(now.avl) >= MAX_VALUES)}
              onClick={() => setO({ ...now, op: { kind: "insert", x } })}
            >
              εισαγωγή
            </button>
            {size(now.avl) >= MAX_VALUES && (
              <span className="text-text-2">Γέμισε: διάγραψε μια τιμή για να χωρέσει άλλη.</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Νέο δέντρο:</span>
            <button type="button" className={chip} onClick={() => setO(start(SORTED))}>
              ταξινομημένη άφιξη
            </button>
            <button type="button" className={chip} onClick={() => setO(start(ZIGZAG))}>
              ζιγκ ζαγκ
            </button>
            <button
              type="button"
              className={chip}
              onClick={() => {
                setO(start(shuffled(9, seed).map((k) => 10 * k)));
                setSeed(seed + 1);
              }}
            >
              τυχαία
            </button>
          </div>
        </>
      }
    >
      <p className="text-[12.5px]" data-testid="avl-compare">
        {`Ύψος με διόρθωση ${heightOf(now.avl)}. Με τις ίδιες πράξεις χωρίς διόρθωση: ${heightOf(now.plain)}.`}
      </p>
    </Lab>
  );
}

const PUZZLES: [string, Tree][] = [
  ["αλυσίδα", fromOrder([12, 25, 38, 47, 56])],
  ["ζιγκ ζαγκ", fromOrder([56, 12, 47, 25, 38])],
  ["γέρνει αριστερά", fromOrder([70, 56, 85, 25, 63, 12, 38])],
];
/** Rotate any node yourself, until the tree is as short as it can be. */
export function RotateLab() {
  const [first, setFirst] = useState(PUZZLES[0][1]);
  const [tree, setTree] = useState(first);
  const [turn, setTurn] = useState<{ id: string; side: Side }>();
  const [picked, setPicked] = useState<string>();
  const [moves, setMoves] = useState(0);
  const now = turn ? rotate(tree, turn.id, turn.side) : tree;
  const best = minHeight(size(now));
  const can = (side: Side) =>
    picked !== undefined && now.nodes[picked][side === "left" ? "right" : "left"] !== null;
  const spin = (side: Side) => {
    setTree(now);
    setTurn({ id: picked!, side });
    setMoves(moves + 1);
  };
  const reset = (t: Tree) => {
    setFirst(t);
    setTree(t);
    setTurn(undefined);
    setPicked(undefined);
    setMoves(0);
  };
  return (
    <Lab
      name="Εργαστήριο: γύρισε εσύ"
      testId="rotate-lab"
      run={turn && traceRotation(tree, turn.id, turn.side)}
      idle={{
        state: still(tree),
        line: "rl-begin",
        message: "Πάτα έναν κόμβο και γύρισέ τον αριστερά ή δεξιά.",
      }}
      version={`${JSON.stringify(tree)}|${turn?.id}|${turn?.side}`}
      scene={(state) => (
        <BalScene
          testId="lab-rotate"
          state={state}
          onNode={(id) => ({ name: `Επιλογή του ${id}`, run: () => setPicked(id) })}
        />
      )}
      choices={
        <>
          <p className="text-text-2 text-[13px]">
            {`Στόχος: ύψος ${best}. Πάτα έναν κόμβο και γύρισέ τον. Κατεβαίνει ο ίδιος, ανεβαίνει το παιδί του.`}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">
              Κόμβος: <span className="text-text font-mono">{picked ?? "–"}</span>
            </span>
            <button
              type="button"
              className={chip}
              disabled={!can("left")}
              onClick={() => spin("left")}
            >
              περιστροφή αριστερά
            </button>
            <button
              type="button"
              className={chip}
              disabled={!can("right")}
              onClick={() => spin("right")}
            >
              περιστροφή δεξιά
            </button>
            <button type="button" className={chip} disabled={!moves} onClick={() => reset(first)}>
              από την αρχή
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Δέντρο:</span>
            {PUZZLES.map(([name, t]) => (
              <button
                key={name}
                type="button"
                className={chip}
                aria-pressed={first === t}
                onClick={() => reset(t)}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      }
    >
      <p className="text-[12.5px]" data-testid="rotate-goal">
        {`Κινήσεις: ${moves}. Ύψος ${heightOf(now)}, στόχος ${best}. ${
          heightOf(now) === best
            ? "Το πέτυχες."
            : isAVL(now)
              ? "Κανείς δεν γέρνει πολύ, αλλά γίνεται και πιο κοντό."
              : "Κάποιος γέρνει ακόμη πολύ."
        }`}
      </p>
    </Lab>
  );
}

const CANVAS: [string, Tree, string[]][] = [
  ["του μαθήματος", COLORED, RED],
  ["όλα μαύρα", COLORED, []],
  ["αραιό AVL", SPARSE, []],
  ["αλυσίδα τριών", CHAIN, []],
];
/** Paint the nodes and check both colour rules. */
export function ColorLab() {
  const [tree, setTree] = useState(COLORED);
  const [red, setRed] = useState(RED);
  return (
    <Lab
      name="Εργαστήριο: βάψε το δέντρο"
      testId="color-lab"
      run={traceColors(tree, red)}
      idle={{ state: still(tree, { red }), line: "cl-begin", message: "" }}
      version={`${tree.root}|${red.join()}`}
      scene={(state) => (
        <BalScene
          testId="lab-color"
          state={state}
          onNode={(id) => ({
            name: `Άλλαξε χρώμα στο ${id}`,
            run: () => setRed(red.includes(id) ? red.filter((y) => y !== id) : [...red, id]),
          })}
        />
      )}
      choices={
        <>
          <p className="text-text-2 text-[13px]">
            Πάτα έναν κόμβο για να αλλάξει χρώμα. Κάθε αλλαγή ελέγχεται αμέσως.
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Δέντρο:</span>
            {CANVAS.map(([name, t, paint]) => (
              <button
                key={name}
                type="button"
                className={chip}
                onClick={() => {
                  setTree(t);
                  setRed(paint);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      }
    >
      <p className="text-[12.5px]" data-testid="color-avl">
        {`Το σχήμα αυτό ${isAVL(tree) ? "θα το δεχόταν" : "δεν θα το δεχόταν"} ένα AVL δέντρο.`}
      </p>
    </Lab>
  );
}

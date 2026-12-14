"use client";

import { useState, type ReactNode } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { dec, ORDER } from "@/content/visual/bst-deletion";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { fromOrder, shuffled } from "@/lib/algorithms/binary-search-trees/bst";
import {
  averageLive,
  fresh,
  still,
  traceDelete,
  traceMark,
  valuesOf,
  without,
  type DelRun,
  type DelState,
  type Way,
} from "@/lib/algorithms/bst-deletion/deletion";
import { heightOf, type Tree } from "@/lib/algorithms/trees/tree";
import { DelScene } from "./DelScene";
import { DelPanel } from "./DelWorkspace";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";

/** Frame of both labs: choices, stage with playback, message and panel. */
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
  run?: DelRun;
  idle: { state: DelState; line: string; message: string };
  version: string;
  name: string;
  testId: string;
  choices: ReactNode;
  scene(state: DelState): ReactNode;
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
          <DelPanel
            s={frame?.state ?? idle.state}
            line={frame?.line ?? idle.line}
            count={frame?.counters?.looked ?? 0}
          />
          {children}
        </div>
      </div>
    </figure>
  );
}

const START: [string, number[]][] = [
  ["του μαθήματος", ORDER],
  ["γεμάτο", [40, 20, 60, 10, 30, 50, 70]],
  ["αλυσίδα", [10, 20, 30, 40, 50, 60]],
];
interface Work {
  tree: Tree;
  /** value being deleted */
  x?: number;
}
/** Delete any value, one after the other, with the stand-in from either side. */
export function DelLab() {
  const [past, setPast] = useState<Work[]>([]);
  const [o, setO] = useState<Work>({ tree: fromOrder(ORDER) });
  const [way, setWay] = useState<Way>("next");
  const [seed, setSeed] = useState(1);
  const run = o.x === undefined ? undefined : traceDelete(o.tree, o.x, way);
  const now = run ? fresh(run.after.tree) : o.tree;
  const left = valuesOf(now);
  const start = (order: number[]) => {
    setPast([]);
    setO({ tree: fromOrder(order) });
  };
  return (
    <Lab
      name="Εργαστήριο διαγραφής"
      testId="del-lab"
      run={run}
      idle={{
        state: still(o.tree),
        line: "de-begin",
        message: "Πάτα έναν κόμβο για να τον διαγράψεις.",
      }}
      version={`${valuesOf(o.tree).join()}|${o.tree.root}|${past.length}|${o.x}|${way}`}
      scene={(state) => (
        <DelScene
          testId="lab-del"
          state={state}
          onNode={(id) => {
            const x = Number(state.tree.nodes[id].value);
            if (!left.includes(x)) return undefined;
            return {
              name: `Διαγραφή του ${x}`,
              run: () => {
                setPast([...past, o]);
                setO({ tree: now, x });
              },
            };
          }}
        />
      )}
      choices={
        <>
          <p className="text-text-2 text-[13px]">
            Πάτα έναν κόμβο για να τον διαγράψεις. Η επόμενη διαγραφή συνεχίζει από το δέντρο που
            έμεινε.
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Δύο παιδιά, αντικαταστάτης:</span>
            <button
              type="button"
              className={chip}
              aria-pressed={way === "next"}
              onClick={() => setWay("next")}
            >
              η επόμενη τιμή
            </button>
            <button
              type="button"
              className={chip}
              aria-pressed={way === "prev"}
              onClick={() => setWay("prev")}
            >
              η προηγούμενη τιμή
            </button>
            <button
              type="button"
              className={chip}
              disabled={!past.length}
              onClick={() => {
                setO(past[past.length - 1]);
                setPast(past.slice(0, -1));
              }}
            >
              αναίρεση
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="text-muted">Νέο δέντρο:</span>
            {START.map(([name, order]) => (
              <button key={name} type="button" className={chip} onClick={() => start(order)}>
                {name}
              </button>
            ))}
            <button
              type="button"
              className={chip}
              onClick={() => {
                start(shuffled(9, seed).map((k) => 10 * k));
                setSeed(seed + 1);
              }}
            >
              τυχαίο
            </button>
          </div>
        </>
      }
    >
      <p className="text-[12.5px]" data-testid="lab-height">
        {left.length
          ? `Ύψος ${run ? `πριν ${heightOf(o.tree)}, μετά ${heightOf(now)}` : heightOf(now)}. Μια αναζήτηση διαβάζει κατά μέσο όρο ${dec(averageLive(now))} κόμβους.`
          : "Το δέντρο άδειασε. Διάλεξε νέο, ή πάτα αναίρεση."}
      </p>
    </Lab>
  );
}

/** insertion order that leaves the shortest tree */
const middleFirst = (xs: number[]): number[] => {
  if (!xs.length) return [];
  const mid = xs.length >> 1;
  return [xs[mid], ...middleFirst(xs.slice(0, mid)), ...middleFirst(xs.slice(mid + 1))];
};
/** Marks that pile up, a mark taken back, and the clean-up. */
export function MarkLab() {
  const [tree, setTree] = useState<Tree>(fromOrder(ORDER));
  const [dead, setDead] = useState<string[]>([]);
  const [last, setLast] = useState<string>();
  const [note, setNote] = useState("Πάτα έναν κόμβο για να τον σημαδέψεις.");
  const run = last === undefined ? undefined : traceMark(tree, Number(last), [], dead);
  const marked = last === undefined ? dead : [...dead, last];
  const alive = valuesOf(tree).filter((v) => !marked.includes(String(v)));
  const removed = marked.reduce((t, x) => without(t, Number(x)), tree);
  const settle = (next: string[], text: string) => {
    setDead(next);
    setLast(undefined);
    setNote(text);
  };
  return (
    <Lab
      name="Εργαστήριο: σημάδια και καθάρισμα"
      testId="mark-lab"
      run={run}
      idle={{ state: still(tree, { dead }), line: "lz-begin", message: note }}
      version={`${tree.root}|${marked.join()}`}
      scene={(state) => (
        <DelScene
          testId="lab-mark"
          state={state}
          onNode={(id) =>
            marked.includes(id)
              ? {
                  name: `Επαναφορά του ${id}`,
                  run: () =>
                    settle(
                      marked.filter((y) => y !== id),
                      `Το ${id} ξαναμπήκε: έφυγε μόνο το σημάδι του, ο κόμβος ήταν ακόμη εκεί.`,
                    ),
                }
              : {
                  name: `Σημάδι στο ${id}`,
                  run: () => {
                    setDead(marked);
                    setLast(id);
                  },
                }
          }
        />
      )}
      choices={
        <>
          <p className="text-text-2 text-[13px]">
            Πάτα έναν κόμβο για να τον σημαδέψεις, και ξανά για να τον επαναφέρεις.
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <button
              type="button"
              className={chip}
              disabled={!marked.length || !alive.length}
              onClick={() => {
                setTree(fromOrder(middleFirst(alive)));
                settle(
                  [],
                  `Καθάρισμα: οι ${alive.length} ζωντανές τιμές χτίστηκαν ξανά σε κοντό δέντρο.`,
                );
              }}
            >
              καθάρισμα
            </button>
            <button
              type="button"
              className={chip}
              onClick={() => {
                setTree(fromOrder(ORDER));
                settle([], "Πάτα έναν κόμβο για να τον σημαδέψεις.");
              }}
            >
              από την αρχή
            </button>
          </div>
        </>
      }
    >
      <p className="text-[12.5px]" data-testid="mark-compare">
        {alive.length
          ? `Ζωντανές τιμές: ${alive.length} σε ${valuesOf(tree).length} κόμβους. Αναζήτηση μιας ζωντανής, κατά μέσο όρο: ${dec(averageLive(tree, new Set(marked)))} κόμβοι. Με πραγματική αφαίρεση: ${dec(averageLive(removed))}.`
          : "Όλοι οι κόμβοι είναι σημαδεμένοι: το δέντρο είναι άδειο για όποιον ρωτά, αλλά όχι στη μνήμη."}
      </p>
    </Lab>
  );
}

/**
 * What a binary tree looks like and how it is measured: building node by node,
 * walking down by directions, counting nodes and height recursively, growing
 * level by level. Every run is executed for real and recorded.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";
import {
  attach,
  EMPTY,
  heightOf,
  isBalanced,
  isComplete,
  isFull,
  isLeaf,
  isPerfect,
  leavesOf,
  type Side,
  type Tree,
} from "@/lib/algorithms/trees/tree";

export interface BTState {
  tree: Tree;
  /** node being worked on */
  current?: string;
  /** nodes from the root to the current one: the walk, or the open calls */
  path: string[];
  /** child that does not exist and was asked for */
  empty?: { parent: string; side: Side };
  /** result of every finished call */
  returned: Record<string, number>;
  /** nodes to stand out */
  marked: string[];
  /** only this subtree matters */
  focus?: string;
}
export interface BTRun {
  trace: Trace<BTState>;
  after: BTState;
}
export const still = (tree: Tree, more: Partial<BTState> = {}): BTState => ({
  tree,
  path: [],
  returned: {},
  marked: [],
  ...more,
});
const GREEK: Record<Side, string> = { left: "αριστερό", right: "δεξί" };

function recorder(start: BTState, counters: string[]) {
  const rec = new TraceRecorder<BTState>(counters);
  let s = start;
  return {
    rec,
    push(line: string, message: string, next: Partial<BTState>) {
      s = { ...s, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): BTRun => ({ trace: rec.steps, after: s }),
  };
}

export type Link = [parent: string | null, side: Side, value: string];
/**
 * Hang nodes one by one, and in the end point at the leaves if asked to.
 * Lines: bd-root, bd-left, bd-right, lf-check.
 */
export function traceBuild(links: Link[], start: Tree = EMPTY, leaves = false): BTRun {
  const r = recorder(still(start), []);
  let tree = start;
  for (const [parent, side, value] of links) {
    tree = attach(tree, parent, side, value);
    r.push(
      parent === null ? "bd-root" : `bd-${side}`,
      parent === null
        ? `Ο «${value}» είναι η ρίζα. Και οι δύο δείκτες του είναι null.`
        : `Ο ${GREEK[side]} δείκτης του «${parent}» δείχνει πια στον «${value}».`,
      { tree, current: value, path: parent === null ? [value] : [parent, value] },
    );
  }
  if (leaves) {
    const marked = leavesOf(tree);
    r.push("lf-check", `Χωρίς παιδιά έμειναν οι ${marked.join(", ")}: αυτά είναι τα φύλλα.`, {
      marked,
      current: undefined,
      path: [],
    });
  }
  return r.end();
}

/** Follow directions from the root. Lines: wk-start, wk-step, wk-end. Counter: edges. */
export function traceWalk(tree: Tree, directions: Side[]): BTRun {
  const r = recorder(still(tree), ["edges"]);
  let at = tree.root!;
  const path = [at];
  r.push("wk-start", `Ξεκινάμε πάντα από τη ρίζα, τον «${at}». Βάθος 0.`, {
    current: at,
    path: [...path],
  });
  for (const side of directions) {
    const next = tree.nodes[at][side];
    if (next === null) break;
    at = next;
    path.push(at);
    r.rec.count("edges");
    r.push(
      "wk-step",
      `${side === "left" ? "Αριστερά" : "Δεξιά"}: φτάνουμε στον «${at}». Βάθος ${path.length - 1}.`,
      { current: at, path: [...path] },
    );
  }
  r.push("wk-end", `Ο «${at}» έχει βάθος ${path.length - 1}: τόσες ακμές από τη ρίζα.`, {
    marked: [at],
  });
  return r.end();
}

/**
 * Recursive size or height of the subtree at `from`. Lines: sz-call|null|done
 * and ht-call|null|done. Counter: calls.
 */
export function traceMeasure(
  tree: Tree,
  what: "size" | "height",
  from: string | null = tree.root,
): BTRun {
  const p = what === "size" ? "sz" : "ht";
  const none = what === "size" ? 0 : -1;
  const r = recorder(still(tree, from === tree.root ? {} : { focus: from ?? undefined }), [
    "calls",
  ]);
  const path: string[] = [];
  const returned: Record<string, number> = {};
  const visit = (id: string | null, empty?: BTState["empty"]): number => {
    r.rec.count("calls");
    if (id === null) {
      if (empty)
        r.push(
          `${p}-null`,
          `Ο «${empty.parent}» δεν έχει ${GREEK[empty.side]} παιδί: επιστρέφει ${none}.`,
          { empty, current: empty.parent, path: [...path] },
        );
      return none;
    }
    path.push(id);
    const name = what === "size" ? "Μέγεθος" : "Ύψος";
    r.push(`${p}-call`, `${name} του «${id}»; Ρωτάμε πρώτα τα παιδιά του.`, {
      current: id,
      path: [...path],
      empty: undefined,
    });
    const n = tree.nodes[id];
    const a = visit(n.left, { parent: id, side: "left" });
    const b = visit(n.right, { parent: id, side: "right" });
    const value = what === "size" ? 1 + a + b : 1 + Math.max(a, b);
    returned[id] = value;
    r.push(
      `${p}-done`,
      what === "size"
        ? `«${id}»: 1 + ${a} + ${b} = ${value}.`
        : `«${id}»: 1 + max(${a}, ${b}) = ${value}.`,
      { current: id, path: [...path], empty: undefined, returned: { ...returned } },
    );
    path.pop();
    return value;
  };
  visit(from);
  return r.end();
}

/** Add one full level after the other. Lines: gw-root, gw-level. Counter: nodes. */
export function traceGrow(values: string[]): BTRun {
  const r = recorder(still(EMPTY), ["nodes"]);
  let tree = attach(EMPTY, null, "left", values[0]);
  let level = [values[0]];
  let next = 1;
  r.rec.count("nodes");
  r.push("gw-root", "Επίπεδο 0: 1 κόμβος.", { tree, marked: level });
  while (next < values.length) {
    const fresh: string[] = [];
    for (const parent of level)
      for (const side of ["left", "right"] as const) {
        const value = values[next++];
        tree = attach(tree, parent, side, value);
        fresh.push(value);
        r.rec.count("nodes");
      }
    level = fresh;
    r.push(
      "gw-level",
      `Επίπεδο ${heightOf(tree)}: ${fresh.length} κόμβοι, όσοι όλοι οι προηγούμενοι και ένας ακόμη. Σύνολο ${next}.`,
      { tree, marked: fresh },
    );
  }
  return r.end();
}

/** A few trees, one per frame, to compare their shapes. Line: sh-check. */
export function traceShapes(shapes: { tree: Tree; message: string }[]): BTRun {
  const r = recorder(still(shapes[0].tree), []);
  for (const { tree, message } of shapes) r.push("sh-check", message, { tree });
  return r.end();
}

export const SHAPES = [
  ["full", "Full", "κάθε κόμβος 0 ή 2 παιδιά", isFull],
  ["complete", "Complete", "γεμίζει από αριστερά", isComplete],
  ["perfect", "Perfect", "όλα τα επίπεδα γεμάτα", isPerfect],
  ["balanced", "Balanced", "ύψη παιδιών ±1", isBalanced],
] as const;

export function statsOf(tree: Tree) {
  const ids = Object.keys(tree.nodes);
  return {
    nodes: ids.length,
    leaves: ids.filter((id) => isLeaf(tree, id)).length,
    height: heightOf(tree),
    empty: ids.reduce(
      (n, id) => n + (tree.nodes[id].left ? 0 : 1) + (tree.nodes[id].right ? 0 : 1),
      0,
    ),
  };
}

/** smallest height that holds n nodes: the levels of a complete tree */
export function minHeight(n: number): number {
  let h = -1;
  for (let room = 0; room < n; room = 2 * room + 1) h++;
  return h;
}
/** nodes per level of a complete tree with n nodes */
export function perLevel(n: number): number[] {
  const out: number[] = [];
  for (let size = 1; n > 0; n -= size, size *= 2) out.push(Math.min(n, size));
  return out;
}

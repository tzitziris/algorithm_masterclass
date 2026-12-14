/**
 * Every way to visit a tree once, recorded: the three depth-first orders, the
 * walk they all share, level order with a queue, the same loop with a stack,
 * evaluating an expression in post-order, and rebuilding a tree from two of
 * its orders.
 */
import { attach, EMPTY, type Side, type Tree } from "@/lib/algorithms/trees/tree";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export type DepthOrder = "pre" | "in" | "post";
export type Order = DepthOrder | "level" | "stack";
/** name of a row of values in front of the tree */
export type RowId = "pre" | "in" | "post" | "out" | "queue" | "stack";
export interface Row {
  id: RowId;
  /** node ids, first place first */
  items: string[];
  /** part of the row that is being looked at, [from, to) */
  range?: { from: number; to: number };
}
export interface TTState {
  tree: Tree;
  current?: string;
  /** calls that have started and not finished, root first */
  path: string[];
  visited: string[];
  /** how many times the walk has passed by each node */
  passes: Record<string, number>;
  rows: Row[];
  /** value of every evaluated subtree */
  values: Record<string, number>;
  /** which pass of the current node this is */
  pass?: 1 | 2 | 3;
}
export interface TTRun {
  trace: Trace<TTState>;
  after: TTState;
}

const START = (tree: Tree, rows: Row[]): TTState => ({
  tree,
  path: [],
  visited: [],
  passes: {},
  rows,
  values: {},
});
function recorder(start: TTState, counters: string[]) {
  const rec = new TraceRecorder<TTState>(counters);
  let s = start;
  return {
    rec,
    get s() {
      return s;
    },
    push(line: string, message: string, next: Partial<TTState>) {
      s = { ...s, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): TTRun => ({ trace: rec.steps, after: s }),
  };
}
const withItem = (rows: Row[], id: RowId, item: string) =>
  rows.map((r) => (r.id === id ? { ...r, items: [...r.items, item] } : r));

/** The plain definition of an order, to check every trace against. */
export function orderOf(tree: Tree, order: Order): string[] {
  const out: string[] = [];
  if (order === "level") {
    for (let level = tree.root ? [tree.root] : []; level.length;) {
      out.push(...level);
      level = level.flatMap((id) =>
        [tree.nodes[id].left, tree.nodes[id].right].filter((x): x is string => x !== null),
      );
    }
    return out;
  }
  const walk = (id: string | null) => {
    if (id === null) return;
    const n = tree.nodes[id];
    if (order === "pre" || order === "stack") out.push(id);
    walk(n.left);
    if (order === "in") out.push(id);
    walk(n.right);
    if (order === "post") out.push(id);
  };
  walk(tree.root);
  return out;
}

const WHEN = ["", "πριν από τα παιδιά του", "ανάμεσα στα δύο παιδιά", "μετά από τα παιδιά του"];
/**
 * The walk shared by the three depth-first orders: it passes by every node
 * three times. With `rows` every pass writes to its own order. Lines: wa-1|2|3.
 * Counter: passes.
 */
export function traceAround(tree: Tree, rows = false): TTRun {
  const ids: RowId[] = ["pre", "in", "post"];
  const r = recorder(START(tree, rows ? ids.map((id) => ({ id, items: [] })) : []), ["passes"]);
  const path: string[] = [];
  const pass = (id: string, k: 1 | 2 | 3) => {
    r.rec.count("passes");
    r.push(
      `wa-${k}`,
      rows
        ? `${k}ο πέρασμα από τον «${id}»: γράφεται στο ${["pre-order", "in-order", "post-order"][k - 1]}.`
        : `${k}ο πέρασμα από τον «${id}», ${WHEN[k]}.`,
      {
        current: id,
        pass: k,
        path: [...path],
        passes: { ...r.s.passes, [id]: k },
        rows: rows ? withItem(r.s.rows, ids[k - 1], id) : r.s.rows,
        visited: k === 3 ? [...r.s.visited, id] : r.s.visited,
      },
    );
  };
  const walk = (id: string | null) => {
    if (id === null) return;
    path.push(id);
    pass(id, 1);
    walk(tree.nodes[id].left);
    pass(id, 2);
    walk(tree.nodes[id].right);
    pass(id, 3);
    path.pop();
  };
  walk(tree.root);
  return r.end();
}

const PREFIX: Record<DepthOrder, string> = { pre: "pe", in: "io", post: "po" };
/** One depth-first order. Lines: pe|io|po-call and -visit. Counter: peak (open calls). */
export function traceDepth(tree: Tree, order: DepthOrder): TTRun {
  const p = PREFIX[order];
  const r = recorder(START(tree, [{ id: "out", items: [] }]), ["peak"]);
  const path: string[] = [];
  const visit = (id: string) =>
    r.push(
      `${p}-visit`,
      order === "pre"
        ? `Επίσκεψη στον «${id}», πριν κατεβούμε στα παιδιά του.`
        : order === "in"
          ? `Το αριστερό υποδέντρο του «${id}» τελείωσε: τώρα η σειρά του.`
          : `Και τα δύο υποδέντρα του «${id}» τελείωσαν: τώρα η σειρά του.`,
      {
        current: id,
        path: [...path],
        visited: [...r.s.visited, id],
        rows: withItem(r.s.rows, "out", id),
      },
    );
  const walk = (id: string | null) => {
    if (id === null) return;
    path.push(id);
    r.rec.counters.peak = Math.max(r.rec.counters.peak, path.length);
    const n = tree.nodes[id];
    if (order !== "pre")
      r.push(`${p}-call`, `Φτάνουμε στον «${id}». Δεν τον γράφουμε ακόμη, πρώτα αριστερά.`, {
        current: id,
        path: [...path],
      });
    if (order === "pre") visit(id);
    walk(n.left);
    if (order === "in") visit(id);
    walk(n.right);
    if (order === "post") visit(id);
    path.pop();
  };
  walk(tree.root);
  return r.end();
}

/**
 * The loop that takes a node out and puts its children in. With a queue the
 * result is level order, with a stack it is pre-order. Lines: lv|st-init, -take,
 * -push. Counter: peak (nodes waiting).
 */
export function traceLoop(tree: Tree, box: "queue" | "stack"): TTRun {
  const p = box === "queue" ? "lv" : "st";
  const r = recorder(
    START(tree, [
      { id: box, items: [] },
      { id: "out", items: [] },
    ]),
    ["peak"],
  );
  if (tree.root === null) return r.end();
  let waiting = [tree.root];
  const rows = () => r.s.rows.map((x) => (x.id === box ? { ...x, items: waiting } : x));
  const peak = () => (r.rec.counters.peak = Math.max(r.rec.counters.peak, waiting.length));
  peak();
  r.push(`${p}-init`, `Στην αρχή ${box === "queue" ? "η ουρά" : "η στοίβα"} έχει μόνο τη ρίζα.`, {
    rows: rows(),
  });
  while (waiting.length) {
    const id = box === "queue" ? waiting[0] : waiting[waiting.length - 1];
    waiting = box === "queue" ? waiting.slice(1) : waiting.slice(0, -1);
    r.push(
      `${p}-take`,
      box === "queue"
        ? `Βγαίνει ο πρώτος της ουράς, ο «${id}». Επίσκεψη.`
        : `Βγαίνει η κορυφή της στοίβας, ο «${id}». Επίσκεψη.`,
      { current: id, visited: [...r.s.visited, id], rows: withItem(rows(), "out", id) },
    );
    const { left, right } = tree.nodes[id];
    const kids = (box === "queue" ? [left, right] : [right, left]).filter(
      (x): x is string => x !== null,
    );
    if (!kids.length) continue;
    waiting = [...waiting, ...kids];
    peak();
    const names = kids.map((x) => `«${x}»`).join(" και ");
    r.push(
      `${p}-push`,
      box === "queue"
        ? `Τα παιδιά του, ${names}, πάνε στο τέλος της ουράς.`
        : kids.length === 2
          ? `Μπαίνει πρώτα το δεξί παιδί και μετά το αριστερό: ${names}. Έτσι το αριστερό θα βγει πρώτο.`
          : `Μπαίνει στη στοίβα το μόνο του παιδί, ${names}.`,
      { rows: rows() },
    );
  }
  return r.end();
}

const OPS: Record<string, (a: number, b: number) => number> = {
  "+": (a, b) => a + b,
  "−": (a, b) => a - b,
  "·": (a, b) => a * b,
};
/** Evaluate an expression tree in post-order. Lines: ev-num, ev-op. */
export function traceEval(tree: Tree): TTRun {
  const r = recorder(START(tree, [{ id: "out", items: [] }]), []);
  const path: string[] = [];
  const run = (id: string): number => {
    path.push(id);
    const n = tree.nodes[id];
    let value: number;
    let message: string;
    if (n.left === null || n.right === null) {
      value = Number(n.value);
      message = `Φύλλο: η τιμή του είναι ${value}.`;
    } else {
      const a = run(n.left);
      const b = run(n.right);
      value = OPS[n.value](a, b);
      message = `Και τα δύο παιδιά έχουν τιμή: ${a} ${n.value} ${b} = ${value}.`;
    }
    r.push(n.left === null ? "ev-num" : "ev-op", message, {
      current: id,
      path: [...path],
      visited: [...r.s.visited, id],
      values: { ...r.s.values, [id]: value },
      rows: withItem(r.s.rows, "out", id),
    });
    path.pop();
    return value;
  };
  if (tree.root) run(tree.root);
  return r.end();
}
/** in-order text of an expression, with the parentheses the tree does not need */
export function infix(tree: Tree, id = tree.root): string {
  if (id === null) return "";
  const n = tree.nodes[id];
  if (n.left === null) return n.value;
  const text = `${infix(tree, n.left)} ${n.value} ${infix(tree, n.right)}`;
  return id === tree.root ? text : `(${text})`;
}

/**
 * The only tree with these pre-order and in-order sequences, or undefined when
 * there is none. Lines: rb-take, rb-split.
 */
export function traceRebuild(pre: string[], inn: string[]): TTRun | undefined {
  if (new Set(pre).size !== pre.length || pre.length !== inn.length) return undefined;
  const where = new Map(inn.map((x, i) => [x, i]));
  if (pre.some((x) => !where.has(x))) return undefined;
  const r = recorder(
    START(EMPTY, [
      { id: "pre", items: pre },
      { id: "in", items: inn },
    ]),
    [],
  );
  let tree = EMPTY;
  let next = 0;
  let ok = true;
  const mark = (id: RowId, range: Row["range"]) =>
    r.s.rows.map((x) => (x.id === id ? { ...x, range } : x));
  const build = (lo: number, hi: number, parent: string | null, side: Side) => {
    if (lo > hi || !ok) return;
    const v = pre[next++];
    const mid = where.get(v)!;
    // a value outside its part of the in-order row means the two rows disagree
    if (mid < lo || mid > hi) {
      ok = false;
      return;
    }
    tree = attach(tree, parent, side, v);
    r.push(
      "rb-take",
      parent === null
        ? `Ο πρώτος του pre-order, ο «${v}», είναι η ρίζα.`
        : `Επόμενος στο pre-order: ο «${v}». Είναι το ${side === "left" ? "αριστερό" : "δεξί"} παιδί του «${parent}».`,
      {
        tree,
        current: v,
        visited: [...r.s.visited, v],
        rows: mark("in", { from: lo, to: hi + 1 }).map((x) =>
          x.id === "pre" ? { ...x, range: { from: next - 1, to: next } } : x,
        ),
      },
    );
    if (lo < hi) {
      const part = (a: number, b: number) => inn.slice(a, b).join(" ") || "κανένας";
      r.push(
        "rb-split",
        `Στο in-order, αριστερά του «${v}»: ${part(lo, mid)}. Δεξιά του: ${part(mid + 1, hi + 1)}.`,
        {},
      );
    }
    build(lo, mid - 1, v, "left");
    build(mid + 1, hi, v, "right");
  };
  build(0, pre.length - 1, null, "left");
  return ok ? r.end() : undefined;
}

/** most nodes waiting at once in a perfect tree of height h, for both containers */
export function peaks(h: number) {
  const n = 2 ** (h + 1) - 1;
  const most = (box: "queue" | "stack") => {
    const waiting = [0];
    let head = 0;
    let best = 1;
    while (waiting.length > head) {
      const i = box === "queue" ? waiting[head++] : waiting.pop()!;
      const kids = [2 * i + 1, 2 * i + 2].filter((c) => c < n);
      waiting.push(...(box === "queue" ? kids : kids.reverse()));
      best = Math.max(best, waiting.length - head);
    }
    return best;
  };
  return { nodes: n, queue: most("queue"), stack: most("stack") };
}

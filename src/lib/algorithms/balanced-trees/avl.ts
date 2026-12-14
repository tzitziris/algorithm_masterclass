/**
 * Balanced search trees: how far a node leans, rotations, AVL insertion and
 * deletion, and the colours of a red-black tree. Values are the ids of the
 * nodes. The balance of a node is the height of its right side minus the
 * height of its left side.
 */
import { pathTo, withValue } from "@/lib/algorithms/binary-search-trees/bst";
import { fresh, idsInOrder, without } from "@/lib/algorithms/bst-deletion/deletion";
import { EMPTY, heightOf, levels, type Side, type Tree } from "@/lib/algorithms/trees/tree";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface BalState {
  tree: Tree;
  /** every value of the run, in order: one column each */
  cols: string[];
  /** shelf of every node; a node that is cut off for a moment keeps its own */
  depth: Record<string, number>;
  rows: number;
  x?: number;
  current?: string;
  path: string[];
  added?: string;
  /** place of the node that left */
  gone?: { id: string; depth: number };
  /** nodes whose height is not up to date yet, so their balance is not shown */
  stale: string[];
  /** the node that leans too much */
  lean?: string;
  /** the child that goes up */
  up?: string;
  /** root of the subtree that changes sides */
  mid?: string;
  /** the node that went up, once it is there */
  lifted?: string;
  /** red nodes, only in a red-black tree */
  red?: string[];
  /** black nodes on every way down, for the subtrees that are checked */
  blacks: Record<string, number>;
  /** node where a colour rule breaks */
  broken?: string;
  verdict?: boolean;
  say?: string;
}
export interface BalRun {
  trace: Trace<BalState>;
  after: BalState;
}

/* ---------- plain functions ---------- */

export const balanceOf = (t: Tree, id: string) =>
  heightOf(t, t.nodes[id].right) - heightOf(t, t.nodes[id].left);
export const signed = (b: number) => (b > 0 ? `+${b}` : b < 0 ? `−${-b}` : "0");
const minus = (h: number) => String(h).replace("-", "−");
export const isAVL = (t: Tree) =>
  levels(t)
    .flat()
    .every((id) => Math.abs(balanceOf(t, id)) <= 1);

/** `t` after the rotation at `id`; side "left": the right child goes up */
export function rotate(t: Tree, id: string, side: Side): Tree {
  const other: Side = side === "left" ? "right" : "left";
  const up = t.nodes[id][other]!;
  const nodes = Object.fromEntries(
    Object.entries(t.nodes).map(([k, n]) => [
      k,
      n.left === id ? { ...n, left: up } : n.right === id ? { ...n, right: up } : n,
    ]),
  );
  nodes[id] = { ...nodes[id], [other]: t.nodes[up][side] };
  nodes[up] = { ...nodes[up], [side]: id };
  return { root: t.root === id ? up : t.root, nodes };
}
/** the rotations a node needs, outermost last */
export function repairs(t: Tree, id: string): { at: string; side: Side }[] {
  const b = balanceOf(t, id);
  if (Math.abs(b) <= 1) return [];
  const heavy: Side = b > 0 ? "right" : "left";
  const child = t.nodes[id][heavy]!;
  const inner = balanceOf(t, child);
  const last = { at: id, side: (b > 0 ? "left" : "right") as Side };
  return Math.sign(inner) === -Math.sign(b) ? [{ at: child, side: heavy }, last] : [last];
}
/** the way up from the last node of `path`, with every repair applied */
function mend(t: Tree, path: string[]): { tree: Tree; rotations: number } {
  let rotations = 0;
  for (const id of [...path].reverse())
    for (const r of repairs(t, id)) {
      t = rotate(t, r.at, r.side);
      rotations++;
    }
  return { tree: t, rotations };
}
export function avlInsert(t: Tree, x: number) {
  return mend(withValue(t, x), pathTo(t, x));
}
/** nodes on the way to the place that empties, with the names they have afterwards */
function pathOfRemoval(t: Tree, x: number): { path: string[]; leaves: string; heir?: string } {
  const path = pathTo(t, x);
  const id = String(x);
  if (t.nodes[id].left === null || t.nodes[id].right === null)
    return { path: path.slice(0, -1), leaves: id };
  const order = idsInOrder(t);
  const heir = order[order.indexOf(id) + 1];
  const down: string[] = [];
  for (let at = t.nodes[id].right!; at !== heir; at = t.nodes[at].left!) down.push(at);
  return { path: [...path.slice(0, -1), heir, ...down], leaves: heir, heir };
}
export function avlDelete(t: Tree, x: number) {
  if (!t.nodes[String(x)]) return { tree: t, rotations: 0 };
  return mend(fresh(without(t, x)), pathOfRemoval(t, x).path);
}
export const avlFrom = (values: number[]): Tree =>
  values.reduce((t, x) => avlInsert(t, x).tree, EMPTY);

/** fewest nodes of an AVL tree of height h */
export const minNodes = (h: number): number => (h < 0 ? 0 : 1 + minNodes(h - 1) + minNodes(h - 2));
/** that tree, its left sides taller, with the values step, 2·step, … */
export function sparseAVL(h: number, step = 1): Tree {
  const order: number[] = [];
  const build = (height: number, from: number) => {
    if (height < 0) return;
    const root = from + minNodes(height - 1);
    order.push(root * step);
    build(height - 1, from);
    build(height - 2, root + 1);
  };
  build(h, 1);
  return order.reduce(withValue, EMPTY);
}

/** Red-black insertion (the four local repairs of Okasaki), to measure heights. */
interface RB {
  red: boolean;
  v: number;
  l: RB | null;
  r: RB | null;
}
function rbInsert(root: RB | null, x: number): RB {
  const node = (red: boolean, l: RB | null, v: number, r: RB | null): RB => ({ red, l, v, r });
  const fix = (
    a: RB | null,
    x1: number,
    b: RB | null,
    y: number,
    c: RB | null,
    z: number,
    d: RB | null,
  ) => node(true, node(false, a, x1, b), y, node(false, c, z, d));
  const balance = (n: RB): RB => {
    if (n.red) return n;
    const { l, r, v } = n;
    if (l?.red && l.l?.red) return fix(l.l.l, l.l.v, l.l.r, l.v, l.r, v, r);
    if (l?.red && l.r?.red) return fix(l.l, l.v, l.r.l, l.r.v, l.r.r, v, r);
    if (r?.red && r.l?.red) return fix(l, v, r.l.l, r.l.v, r.l.r, r.v, r.r);
    if (r?.red && r.r?.red) return fix(l, v, r.l, r.v, r.r.l, r.r.v, r.r.r);
    return n;
  };
  const go = (n: RB | null): RB => {
    if (n === null) return node(true, null, x, null);
    if (x === n.v) return n;
    return balance(x < n.v ? { ...n, l: go(n.l) } : { ...n, r: go(n.r) });
  };
  return { ...go(root), red: false };
}
/** a red-black tree with these values in this order, and its red nodes */
export function redBlackFrom(values: number[]): { tree: Tree; red: string[] } {
  let root: RB | null = null;
  for (const x of values) root = rbInsert(root, x);
  const red: string[] = [];
  const nodes: Tree["nodes"] = {};
  const walk = (n: RB | null): string | null => {
    if (n === null) return null;
    const id = String(n.v);
    if (n.red) red.push(id);
    nodes[id] = { id, value: id, left: walk(n.l), right: walk(n.r) };
    return id;
  };
  return { tree: { root: walk(root), nodes }, red };
}
/** no red node with a red child, black root, and as many blacks on every way down */
export function colorsHold(t: Tree, red: ReadonlySet<string>): boolean {
  const walk = (id: string | null): number => {
    if (id === null) return 0;
    const { left, right } = t.nodes[id];
    if (red.has(id) && [left, right].some((c) => c !== null && red.has(c))) return NaN;
    const [a, b] = [walk(left), walk(right)];
    return a === b ? a + (red.has(id) ? 0 : 1) : NaN;
  };
  return (t.root === null || !red.has(t.root)) && !Number.isNaN(walk(t.root));
}

/** heights for n values that arrive sorted: plain, AVL and red-black */
export function sortedHeights(max: number) {
  let avl = EMPTY;
  return Array.from({ length: max }, (_, k) => {
    avl = avlInsert(avl, k + 1).tree;
    const upTo = Array.from({ length: k + 1 }, (_, i) => i + 1);
    return {
      n: k + 1,
      plain: k,
      avl: heightOf(avl),
      redBlack: heightOf(redBlackFrom(upTo).tree),
    };
  });
}

/* ---------- traces ---------- */

const blackNodes = (k: number) => `${k} ${k === 1 ? "μαύρο" : "μαύρους"}`;
const ahead = (b: number) =>
  b === 0
    ? "τα δύο ύψη είναι ίσα"
    : `${b > 0 ? "δεξιά" : "αριστερά"} είναι ${Math.abs(b)} ${Math.abs(b) === 1 ? "επίπεδο" : "επίπεδα"} πιο ψηλό`;

function recorder(tree: Tree, more: Partial<BalState> = {}) {
  const rec = new TraceRecorder<BalState>(["looked", "rotations"]);
  let s: BalState = {
    tree,
    cols: [],
    depth: {},
    rows: 0,
    path: [],
    stale: [],
    blacks: {},
    ...more,
  };
  return {
    get s() {
      return s;
    },
    get rotations() {
      return rec.counters.rotations;
    },
    count: (name: "looked" | "rotations" = "looked", by = 1) => rec.count(name, by),
    push(line: string, message: string, next: Partial<BalState>) {
      const tree = next.tree ?? s.tree;
      const now: Record<string, number> = {};
      levels(tree).forEach((level, k) => level.forEach((id) => (now[id] = k)));
      const depth = Object.fromEntries(
        Object.keys(tree.nodes).map((id) => [id, now[id] ?? s.depth[id] ?? 0]),
      );
      s = { ...s, say: undefined, ...next, depth };
      rec.push({ state: s, line, message });
    },
    /** one column per value and as many shelves as the run ever needs */
    end(): BalRun {
      const ids = new Set(rec.steps.flatMap((t) => Object.keys(t.state.tree.nodes)));
      const cols = [...ids].sort((a, b) => Number(a) - Number(b));
      const rows = 1 + Math.max(0, ...rec.steps.flatMap((t) => Object.values(t.state.depth)));
      const trace = rec.steps.map((t) => ({ ...t, state: { ...t.state, cols, rows } }));
      return { trace, after: trace[trace.length - 1].state };
    },
  };
}
type Rec = ReturnType<typeof recorder>;
/** a still picture of a tree */
export function still(tree: Tree, more: Partial<BalState> = {}): BalState {
  const r = recorder(tree, more);
  r.push("", "", {});
  return r.end().after;
}

/** Heights and balances from the leaves up. Line: hb-balance. Counter: looked. */
export function traceBalances(tree: Tree): BalRun {
  const ids = idsInOrder(tree);
  const r = recorder(tree, { stale: ids });
  const walk = (id: string | null) => {
    if (id === null) return;
    const n = tree.nodes[id];
    walk(n.left);
    walk(n.right);
    const b = balanceOf(tree, id);
    const off = Math.abs(b) > 1;
    r.count();
    r.push(
      "hb-balance",
      `${id}: ύψος αριστερά ${minus(heightOf(tree, n.left))}, δεξιά ${minus(heightOf(tree, n.right))}. Διαφορά ${signed(b)}${off ? ": γέρνει πολύ" : ""}.`,
      {
        current: id,
        stale: r.s.stale.filter((y) => y !== id),
        lean: off && r.s.lean === undefined ? id : r.s.lean,
        say: `διαφορά ${signed(b)}`,
      },
    );
  };
  walk(tree.root);
  const run = r.end();
  return { ...run, after: { ...run.after, current: undefined, say: undefined } };
}

/** The pointers of one rotation. Lines: rl-up, rl-middle, rl-down, and rr-*. Counter: rotations. */
function turn(r: Rec, id: string, side: Side, outer?: string) {
  const p = side === "left" ? "rl" : "rr";
  const other: Side = side === "left" ? "right" : "left";
  const before = r.s.tree;
  const up = before.nodes[id][other]!;
  const mid = before.nodes[up][side];
  const [here, there] = side === "left" ? ["αριστερά", "δεξιά"] : ["δεξιά", "αριστερά"];
  r.push(
    `${p}-up`,
    `Περιστροφή ${here} στο ${id}: το ${there === "δεξιά" ? "δεξί" : "αριστερό"} παιδί του, το ${up}, θα πάρει τη θέση του.`,
    {
      current: undefined,
      lean: id,
      up,
      mid: undefined,
      lifted: undefined,
      stale: [...new Set([...r.s.stale, id, up, ...(outer ? [outer] : [])])],
    },
  );
  // for this one picture the old pointer of `up` is left out: it changes right after
  const loose: Tree = {
    root: before.root,
    nodes: {
      ...before.nodes,
      [id]: { ...before.nodes[id], [other]: mid },
      [up]: { ...before.nodes[up], [side]: null },
    },
  };
  r.push(
    `${p}-middle`,
    mid === null
      ? `Το ${up} δεν έχει ${here === "αριστερά" ? "αριστερό" : "δεξί"} παιδί, οπότε ο ${there === "δεξιά" ? "δεξιός" : "αριστερός"} δείκτης του ${id} γίνεται null.`
      : `Η θέση ${here} του ${up} χρειάζεται για το ${id}. Το ${mid} κρεμιέται ${there} του ${id}: είναι ανάμεσα στα δύο, άρα ταιριάζει.`,
    { tree: loose, mid: mid ?? undefined },
  );
  const tree = rotate(before, id, side);
  r.count("rotations");
  r.push(`${p}-down`, `Το ${id} κρέμεται πια ${here} του ${up}. Η σειρά των τιμών δεν άλλαξε.`, {
    tree,
    lean: undefined,
    up: undefined,
    lifted: up,
    stale: r.s.stale.filter((y) => y !== id && y !== up),
  });
}
/** One rotation on its own. */
export function traceRotation(tree: Tree, id: string, side: Side): BalRun {
  const r = recorder(tree);
  turn(r, id, side);
  return r.end();
}
/** One rotation where two are needed. Last line: hb-balance. */
export function traceWrongTurn(tree: Tree, id: string, side: Side): BalRun {
  const r = recorder(tree);
  turn(r, id, side);
  const top = r.s.lifted!;
  const b = balanceOf(r.s.tree, top);
  r.push(
    "hb-balance",
    `Τώρα γέρνει το ${top}, το ίδιο πολύ, προς την άλλη πλευρά: ${signed(b)}. Δεν κερδίσαμε τίποτα.`,
    { lean: top, lifted: undefined, mid: undefined },
  );
  return r.end();
}

/**
 * The way back up. Lines: `ok` at a node that needs nothing, then rb-inright,
 * rb-left, rb-inleft, rb-right and the lines of the rotations.
 */
function climb(r: Rec, path: string[], ok: string) {
  for (const id of [...path].reverse()) {
    const t = r.s.tree;
    const b = balanceOf(t, id);
    const todo = repairs(t, id);
    const at = {
      path: path.slice(0, path.indexOf(id) + 1),
      stale: r.s.stale.filter((y) => y !== id),
    };
    if (!todo.length) {
      r.push(ok, `Στην επιστροφή, στο ${id}: ${ahead(b)}. Εντάξει.`, {
        ...at,
        current: id,
        lifted: undefined,
        mid: undefined,
        say: signed(b),
      });
      continue;
    }
    r.push(
      b > 0 ? "rb-left" : "rb-right",
      `Στην επιστροφή, στο ${id}: ${ahead(b)}. Χρειάζεται διόρθωση εδώ.`,
      { ...at, current: undefined, lean: id, lifted: undefined, mid: undefined },
    );
    for (const x of todo) {
      if (x.at !== id)
        r.push(
          b > 0 ? "rb-inright" : "rb-inleft",
          `Το ψηλό παιδί, το ${x.at}, γέρνει προς την άλλη πλευρά. Γυρίζουμε πρώτα αυτό.`,
          { lean: id, up: x.at },
        );
      turn(r, x.at, x.side, x.at === id ? undefined : id);
    }
  }
}

/** AVL insertion. Lines: in-left, in-right, in-new, in-check, in-same. */
export function traceInsert(tree: Tree, x: number): BalRun {
  const r = recorder(tree, { x });
  const path = pathTo(tree, x);
  for (const id of path) {
    const v = Number(id);
    r.count();
    if (v === x) {
      r.push("in-same", `Το ${x} υπάρχει ήδη. Δεν αλλάζει τίποτα.`, {
        current: id,
        path,
      });
      return r.end();
    }
    const side = x < v ? "left" : "right";
    r.push(`in-${side}`, `${x} ${x < v ? "<" : ">"} ${v}: πάμε ${x < v ? "αριστερά" : "δεξιά"}.`, {
      current: id,
      path: [...r.s.path, id],
      say: `${x} ${x < v ? "<" : ">"} ${v}`,
    });
  }
  r.push(
    "in-new",
    path.length
      ? `Το ${x} μπήκε κάτω από το ${path.at(-1)}. Τα ύψη στον δρόμο του μπορεί να άλλαξαν.`
      : `Το ${x} είναι η ρίζα.`,
    { tree: withValue(tree, x), current: undefined, added: String(x), stale: path },
  );
  climb(r, path, "in-check");
  return r.end();
}

/** AVL deletion. Lines: dl-left, dl-right, dl-one, dl-two, dl-check, dl-none. */
export function traceDelete(tree: Tree, x: number): BalRun {
  const r = recorder(tree, { x });
  const id = String(x);
  for (const at of pathTo(tree, x)) {
    r.count();
    if (at === id) break;
    const side = x < Number(at) ? "left" : "right";
    r.push(
      `dl-${side}`,
      `${x} ${side === "left" ? "<" : ">"} ${at}: πάμε ${side === "left" ? "αριστερά" : "δεξιά"}.`,
      {
        current: at,
        path: [...r.s.path, at],
        say: `${x} ${side === "left" ? "<" : ">"} ${at}`,
      },
    );
  }
  if (!tree.nodes[id]) {
    r.push("dl-none", `Το ${x} δεν υπάρχει στο δέντρο.`, { current: undefined });
    return r.end();
  }
  const { path, leaves, heir } = pathOfRemoval(tree, x);
  const depth = levels(tree).findIndex((l) => l.includes(leaves));
  r.push(
    heir ? "dl-two" : "dl-one",
    heir
      ? `Το ${x} έχει δύο παιδιά. Τη θέση του παίρνει η επόμενη τιμή, το ${heir}, και ο παλιός κόμβος της φεύγει.`
      : `Το ${x} φεύγει. Τα ύψη στον δρόμο ως τη ρίζα μπορεί να μίκρυναν.`,
    {
      tree: fresh(without(tree, x)),
      current: undefined,
      path,
      stale: path,
      gone: { id: leaves, depth },
    },
  );
  climb(r, path, "dl-check");
  if (path.length === 0) return r.end();
  r.push("dl-check", `Φτάσαμε στη ρίζα. Περιστροφές: ${r.rotations}.`, {
    current: undefined,
    lifted: undefined,
    mid: undefined,
    path: [],
    gone: undefined,
  });
  return r.end();
}

/** One frame per value. Line: bd-add. Counters: looked, rotations. */
export function traceBuild(values: number[]): BalRun {
  const r = recorder(EMPTY);
  for (const x of values) {
    const before = r.s.tree;
    const path = pathTo(before, x);
    const { tree, rotations } = avlInsert(before, x);
    r.count("looked", path.length);
    r.count("rotations", rotations);
    r.push(
      "bd-add",
      rotations === 0
        ? `Μπήκε το ${x}. Κανένας κόμβος δεν γέρνει πολύ. Ύψος ${heightOf(tree)}.`
        : `Μπήκε το ${x} και χρειάστηκε ${rotations === 1 ? "μία περιστροφή" : "διπλή περιστροφή"}. Ύψος ${heightOf(tree)}.`,
      { tree, added: String(x), path: [] },
    );
  }
  return r.end();
}

/**
 * Both colour rules, from the leaves up: every subtree reports how many black
 * nodes each of its ways down has. Lines: cl-red, cl-uneven, cl-ok, cl-root.
 */
export function traceColors(tree: Tree, red: string[]): BalRun {
  const reds = new Set(red);
  const r = recorder(tree, { red });
  const walk = (id: string | null): number | null => {
    if (id === null) return 0;
    const n = tree.nodes[id];
    r.count();
    const child = [n.left, n.right].find((c) => c !== null && reds.has(c));
    if (reds.has(id) && child) {
      r.push(
        "cl-red",
        `Το ${id} είναι κόκκινο και έχει κόκκινο παιδί, το ${child}. Δεν επιτρέπεται.`,
        {
          current: undefined,
          broken: id,
          verdict: false,
        },
      );
      return null;
    }
    const l = walk(n.left);
    const right = l === null ? null : walk(n.right);
    if (l === null || right === null) return null;
    if (l !== right) {
      r.push(
        "cl-uneven",
        `Κάτω από το ${id}: ${l} μαύροι σε κάθε δρόμο αριστερά, ${right} δεξιά. Πρέπει να είναι ίσοι.`,
        { current: undefined, broken: id, verdict: false },
      );
      return null;
    }
    const mine = l + (reds.has(id) ? 0 : 1);
    r.push(
      "cl-ok",
      reds.has(id)
        ? `Το ${id} είναι κόκκινο: δεν μετρά. Κάθε δρόμος από εδώ έχει ${blackNodes(mine)}.`
        : `Το ${id} είναι μαύρο: ${l} ${l === 1 ? "μαύρος" : "μαύροι"} σε κάθε δρόμο από κάτω, και το ίδιο, ${mine}.`,
      { current: id, blacks: { ...r.s.blacks, [id]: mine } },
    );
    return mine;
  };
  const all = walk(tree.root);
  if (all !== null) {
    const ok = tree.root === null || !reds.has(tree.root);
    r.push(
      "cl-root",
      ok
        ? `Κάθε δρόμος από τη ρίζα ως το τέλος έχει ${blackNodes(all)}. Οι κανόνες ισχύουν.`
        : `Η ρίζα, το ${tree.root}, πρέπει να είναι μαύρη.`,
      { current: undefined, verdict: ok, broken: ok ? undefined : tree.root! },
    );
  }
  return r.end();
}

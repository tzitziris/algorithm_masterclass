/**
 * Segment trees: every node keeps the sum (or the minimum) of a stretch of the
 * array, the root the whole array and every leaf one cell. Node `[lo, hi]` has
 * index i, its children 2i and 2i + 1, and splits at mid = (lo + hi) / 2.
 * Build, query, point update, storage in an array, range addition with lazy
 * marks, and the prefix-sum array that the tree replaces.
 */
import type { Layout } from "@/lib/algorithms/trees/tree";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export type Op = "sum" | "min";
export const ID: Record<Op, number> = { sum: 0, min: Infinity };
export const combine = (op: Op, a: number, b: number) => (op === "sum" ? a + b : Math.min(a, b));
export const fmt = (x: number) => (x === Infinity ? "∞" : String(x));

export interface SegNode {
  id: string;
  lo: number;
  hi: number;
  index: number;
  depth: number;
  left: string | null;
  right: string | null;
}
export interface Shape {
  n: number;
  root: string;
  nodes: Record<string, SegNode>;
}

export const idOf = (lo: number, hi: number) => `${lo}-${hi}`;
export const leafId = (i: number) => idOf(i, i);
/** the cells of a node: «3» or «0–3» */
export const rangeText = (lo: number, hi: number) => (lo === hi ? `${lo}` : `${lo}–${hi}`);
export const lenOf = (nd: SegNode) => nd.hi - nd.lo + 1;

/** The nodes of a tree over `n` cells, children before parents. */
export function shapeOf(n: number): Shape {
  const nodes: Record<string, SegNode> = {};
  const make = (lo: number, hi: number, index: number, depth: number): string => {
    const id = idOf(lo, hi);
    const mid = (lo + hi) >> 1;
    const left = lo === hi ? null : make(lo, mid, 2 * index, depth + 1);
    const right = lo === hi ? null : make(mid + 1, hi, 2 * index + 1, depth + 1);
    nodes[id] = { id, lo, hi, index, depth, left, right };
    return id;
  };
  return { n, root: make(0, n - 1, 1, 0), nodes };
}
/** ids in index order: the order of the array that stores the tree */
export const byIndex = (s: Shape) =>
  Object.values(s.nodes)
    .sort((a, b) => a.index - b.index)
    .map((x) => x.id);
/** the largest index used: the array needs one more place */
export const maxIndex = (s: Shape) => Math.max(...Object.values(s.nodes).map((x) => x.index));
export const heightOf = (s: Shape) => Math.max(...Object.values(s.nodes).map((x) => x.depth));
export const under = (s: Shape, id: string): string[] => {
  const nd = s.nodes[id];
  return [id, ...[nd.left, nd.right].flatMap((c) => (c ? under(s, c) : []))];
};

/** The value of every node. */
export function valuesOf(s: Shape, cells: readonly number[], op: Op): Record<string, number> {
  const out: Record<string, number> = {};
  const walk = (id: string): number => {
    const nd = s.nodes[id];
    out[id] = nd.left && nd.right ? combine(op, walk(nd.left), walk(nd.right)) : cells[nd.lo];
    return out[id];
  };
  walk(s.root);
  return out;
}
/** What a range really adds up to, or its smallest value: the answer to check against. */
export const direct = (cells: readonly number[], op: Op, l: number, r: number) =>
  cells.slice(l, r + 1).reduce((a, b) => combine(op, a, b), ID[op]);
/** P[k] = a[0] + … + a[k] */
export const prefixSums = (cells: readonly number[]) => {
  let acc = 0;
  return cells.map((x) => (acc += x));
};

/** Cell i at column 2i, every parent over the middle of its children. */
export function segLayout(s: Shape): Layout {
  const at: Layout["at"] = {};
  const walk = (id: string): number => {
    const nd = s.nodes[id];
    const col = nd.left && nd.right ? (walk(nd.left) + walk(nd.right)) / 2 : 2 * nd.lo;
    at[id] = { col, depth: nd.depth };
    return col;
  };
  walk(s.root);
  return { cols: 2 * s.n - 1, rows: heightOf(s) + 1, at };
}
/** Only the cells, side by side on one shelf. */
export function cellLayout(n: number): Layout {
  const at: Layout["at"] = {};
  for (let i = 0; i < n; i++) at[leafId(i)] = { col: 2 * i, depth: 0 };
  return { cols: 2 * n - 1, rows: 1, at };
}

/* ---------- counts without a trace ---------- */

/** Nodes a query of [l, r] visits on n cells. */
export function queryVisits(n: number, l: number, r: number): number {
  const walk = (lo: number, hi: number): number => {
    if (r < lo || hi < l || (l <= lo && hi <= r)) return 1;
    const mid = (lo + hi) >> 1;
    return 1 + walk(lo, mid) + walk(mid + 1, hi);
  };
  return walk(0, n - 1);
}
/** Nodes an update of cell i visits on n cells: one per level of its path. */
export function updateVisits(n: number, i: number): number {
  let [lo, hi, k] = [0, n - 1, 1];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (i <= mid) hi = mid;
    else lo = mid + 1;
    k++;
  }
  return k;
}

/**
 * Cells or nodes touched per operation, on average, by 100 operations (half
 * queries, half updates, the same ones every time) on n = step, 2·step, … cells:
 * a plain array, an array of prefix sums, and a segment tree.
 */
export function mixedCosts(points: number, step: number, ops = 100) {
  return Array.from({ length: points }, (_, k) => {
    const n = (k + 1) * step;
    let s = 20261215 + k;
    const next = (m: number) => {
      s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
      return (s >> 8) % m;
    };
    let [array, prefix, tree] = [0, 0, 0];
    for (let q = 0; q < ops; q++) {
      if (q % 2 === 0) {
        const [a, b] = [next(n), next(n)];
        const [l, r] = [Math.min(a, b), Math.max(a, b)];
        array += r - l + 1;
        prefix += l === 0 ? 1 : 2;
        tree += queryVisits(n, l, r);
      } else {
        const i = next(n);
        array += 1;
        prefix += n - i;
        tree += updateVisits(n, i);
      }
    }
    return {
      n,
      array: Math.round(array / ops),
      prefix: Math.round(prefix / ops),
      tree: Math.round(tree / ops),
    };
  });
}

/* ---------- traces ---------- */

export interface SegState {
  n: number;
  op: Op;
  cells: number[];
  /** value of every node that exists so far */
  values: Record<string, number>;
  /** additions a node still owes its children */
  lazy: Record<string, number>;
  /** nodes whose value misses an addition that waits above them */
  stale: string[];
  /** the cells of the question, both ends included */
  range?: [number, number];
  /** amount added to every cell of the range */
  add?: number;
  current?: string;
  seen: string[];
  taken: string[];
  outside: string[];
  split: string[];
  /** nodes that got a new value in this run */
  changed: string[];
  cell?: number;
  was?: number;
  /** values taken whole, in order */
  pieces: number[];
  answer?: number;
  /** prefix sums under the cells, when the step is about them */
  prefix?: number[];
  /** prefix places rewritten */
  fixed: number[];
  /** nodes put in the array, by index */
  stored: string[];
  say?: string;
}
export interface SegRun {
  shape: Shape;
  trace: Trace<SegState>;
  after: SegState;
}

function recorder(shape: Shape, cells: readonly number[], op: Op, more: Partial<SegState> = {}) {
  const rec = new TraceRecorder<SegState>(["touched"]);
  let s: SegState = {
    n: shape.n,
    op,
    cells: [...cells],
    values: valuesOf(shape, cells, op),
    lazy: {},
    stale: [],
    seen: [],
    taken: [],
    outside: [],
    split: [],
    changed: [],
    pieces: [],
    fixed: [],
    stored: [],
    ...more,
  };
  return {
    get s() {
      return s;
    },
    touch: () => rec.count("touched"),
    push(line: string, message: string, next: Partial<SegState>) {
      s = { ...s, say: undefined, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): SegRun => ({ shape, trace: rec.steps, after: s }),
  };
}
export const still = (
  shape: Shape,
  cells: readonly number[],
  op: Op,
  more: Partial<SegState> = {},
) => recorder(shape, cells, op, more).s;

const span = (nd: SegNode) => (nd.lo === nd.hi ? `το κελί ${nd.lo}` : `τα κελιά ${nd.lo}–${nd.hi}`);
const node = (nd: SegNode) => `[${rangeText(nd.lo, nd.hi)}]`;

/** Change one cell of a prefix-sum array. Lines: pf-set, pf-fix, pf-done. Counter: touched. */
export function tracePrefixUpdate(cells: readonly number[], i: number, v: number): SegRun {
  const shape = shapeOf(cells.length);
  const r = recorder(shape, cells, "sum", { prefix: prefixSums(cells) });
  const delta = v - cells[i];
  const next = cells.map((x, k) => (k === i ? v : x));
  r.touch();
  r.push(
    "pf-set",
    `Το κελί ${i} γίνεται ${v} από ${cells[i]}: διαφορά ${delta > 0 ? "+" : ""}${delta}.`,
    {
      cells: next,
      cell: i,
      was: cells[i],
      values: valuesOf(shape, next, "sum"),
    },
  );
  for (let k = i; k < cells.length; k++) {
    r.touch();
    const prefix = r.s.prefix!.map((x, j) => (j === k ? x + delta : x));
    r.push(
      "pf-fix",
      `Το P[${k}] περιέχει το κελί ${i}, άρα αλλάζει: ${r.s.prefix![k]} → ${prefix[k]}.`,
      { prefix, fixed: [...r.s.fixed, k] },
    );
  }
  r.push(
    "pf-done",
    `Μία αλλαγή στο κελί ${i} ξανάγραψε ${r.s.fixed.length} από τα ${cells.length} προθέματα: όλα από το ${i} και μετά.`,
    {},
  );
  return r.end();
}

/** Children first, then their parent. Lines: bd-leaf, bd-sum. Counter: touched. */
export function traceBuild(cells: readonly number[], op: Op): SegRun {
  const shape = shapeOf(cells.length);
  const r = recorder(shape, cells, op, { values: {} });
  const walk = (id: string) => {
    const nd = shape.nodes[id];
    if (!nd.left || !nd.right) {
      r.touch();
      r.push("bd-leaf", `Φύλλο ${node(nd)}: κρατά απλώς την τιμή του κελιού, ${cells[nd.lo]}.`, {
        current: id,
        values: { ...r.s.values, [id]: cells[nd.lo] },
        stored: [...r.s.stored, id],
      });
      return;
    }
    walk(nd.left);
    walk(nd.right);
    const [a, b] = [r.s.values[nd.left], r.s.values[nd.right]];
    const v = combine(op, a, b);
    r.touch();
    r.push(
      "bd-sum",
      op === "sum"
        ? `Κόμβος ${node(nd)}: ${a} + ${b} = ${v}, το άθροισμα για ${span(nd)}.`
        : `Κόμβος ${node(nd)}: το μικρότερο από ${a} και ${b} είναι ${v}.`,
      { current: id, values: { ...r.s.values, [id]: v }, stored: [...r.s.stored, id] },
    );
  };
  walk(shape.root);
  return r.end();
}

/** Lines: qr-out, qr-in, qr-split, qr-done. Counter: touched. */
export function traceQuery(cells: readonly number[], op: Op, l: number, rr: number): SegRun {
  const shape = shapeOf(cells.length);
  const r = recorder(shape, cells, op, { range: [l, rr] });
  const walk = (id: string): number => {
    const nd = shape.nodes[id];
    r.touch();
    const seen = [...r.s.seen, id];
    if (rr < nd.lo || nd.hi < l) {
      r.push(
        "qr-out",
        `${node(nd)}: έξω από την ερώτηση. Επιστρέφει ${fmt(ID[op])}, χωρίς να κατέβει.`,
        { current: id, seen, outside: [...r.s.outside, id], say: "έξω" },
      );
      return ID[op];
    }
    const v = r.s.values[id];
    if (l <= nd.lo && nd.hi <= rr) {
      r.push(
        "qr-in",
        `${node(nd)}: ολόκληρος μέσα στην ερώτηση. Παίρνουμε την τιμή του, ${fmt(v)}, χωρίς να κατέβουμε.`,
        { current: id, seen, taken: [...r.s.taken, id], pieces: [...r.s.pieces, v], say: "μέσα" },
      );
      return v;
    }
    r.push("qr-split", `${node(nd)}: μόνο ένα μέρος του είναι μέσα. Ρωτάμε τα δύο παιδιά του.`, {
      current: id,
      seen,
      split: [...r.s.split, id],
      say: "μισός",
    });
    return combine(op, walk(nd.left!), walk(nd.right!));
  };
  const answer = walk(shape.root);
  const pieces = r.s.pieces.map(fmt);
  r.push(
    "qr-done",
    pieces.length === 1
      ? `Ένας μόνο κόμβος έδωσε όλη την απάντηση: ${pieces[0]}. Επισκεφτήκαμε ${r.s.seen.length} κόμβους.`
      : op === "sum"
        ? `${pieces.join(" + ")} = ${answer}. Επισκεφτήκαμε ${r.s.seen.length} κόμβους και πήραμε ολόκληρους ${pieces.length}.`
        : `Το μικρότερο από ${pieces.join(", ")} είναι ${fmt(answer)}. Επισκεφτήκαμε ${r.s.seen.length} κόμβους.`,
    { current: undefined, answer },
  );
  return r.end();
}

/** Lines: up-down, up-leaf, up-fix. Counter: touched. */
export function traceUpdate(cells: readonly number[], op: Op, i: number, v: number): SegRun {
  const shape = shapeOf(cells.length);
  const r = recorder(shape, cells, op, { cell: i });
  const walk = (id: string) => {
    const nd = shape.nodes[id];
    r.touch();
    if (!nd.left || !nd.right) {
      r.push("up-leaf", `Το φύλλο ${node(nd)} είναι το κελί ${i}: ${cells[i]} → ${v}.`, {
        current: id,
        seen: [...r.s.seen, id],
        cells: r.s.cells.map((x, k) => (k === i ? v : x)),
        was: cells[i],
        values: { ...r.s.values, [id]: v },
        changed: [id],
      });
      return;
    }
    const mid = (nd.lo + nd.hi) >> 1;
    const side = i <= mid ? nd.left : nd.right;
    r.push(
      "up-down",
      `${node(nd)}: το κελί ${i} είναι στο ${i <= mid ? "αριστερό" : "δεξί"} μισό, ${node(shape.nodes[side])}.`,
      { current: id, seen: [...r.s.seen, id] },
    );
    walk(side);
    const [a, b] = [r.s.values[nd.left], r.s.values[nd.right]];
    const value = combine(op, a, b);
    r.push(
      "up-fix",
      `Στην επιστροφή ο ${node(nd)} ξαναϋπολογίζεται: ${r.s.values[id]} → ${value}.`,
      { current: id, values: { ...r.s.values, [id]: value }, changed: [...r.s.changed, id] },
    );
  };
  walk(shape.root);
  return r.end();
}

/** Every node in index order, with its children and parent. Line: ar-slot. Counter: touched. */
export function traceStorage(cells: readonly number[], op: Op): SegRun {
  const shape = shapeOf(cells.length);
  const r = recorder(shape, cells, op);
  for (const id of byIndex(shape)) {
    const nd = shape.nodes[id];
    r.touch();
    const kids = nd.left ? `παιδιά στις θέσεις ${2 * nd.index} και ${2 * nd.index + 1}` : "φύλλο";
    r.push(
      "ar-slot",
      `tree[${nd.index}] = ${fmt(r.s.values[id])}, για ${span(nd)}: ${kids}${nd.index > 1 ? `, γονιός στη θέση ${nd.index >> 1}` : ""}.`,
      { current: id, stored: [...r.s.stored, id] },
    );
  }
  return r.end();
}

/** Add `v` to every cell of [l, rr], marking whole nodes. Lines: lz-out, lz-tag, lz-split, lz-fix, lz-done. */
export function traceRangeAdd(cells: readonly number[], l: number, rr: number, v: number): SegRun {
  const shape = shapeOf(cells.length);
  const r = recorder(shape, cells, "sum", { range: [l, rr], add: v });
  const walk = (id: string) => {
    const nd = shape.nodes[id];
    r.touch();
    const seen = [...r.s.seen, id];
    if (rr < nd.lo || nd.hi < l) {
      r.push("lz-out", `${node(nd)}: έξω από το εύρος. Δεν αλλάζει.`, {
        current: id,
        seen,
        outside: [...r.s.outside, id],
        say: "έξω",
      });
      return;
    }
    if (l <= nd.lo && nd.hi <= rr) {
      const was = r.s.values[id];
      const value = was + v * lenOf(nd);
      const below = under(shape, id).slice(1);
      r.push(
        "lz-tag",
        `${node(nd)}: ολόκληρος μέσα. Το άθροισμά του αυξάνεται κατά ${v} × ${lenOf(nd)} = ${v * lenOf(nd)}, άρα ${was} → ${value}. ${below.length ? `Οι ${below.length} κόμβοι από κάτω του δεν αγγίζονται: κρατά σημάδι +${v} γι' αυτούς.` : "Είναι φύλλο, δεν χρειάζεται σημάδι."}`,
        {
          current: id,
          seen,
          taken: [...r.s.taken, id],
          // the array itself has the addition at once; only nodes below wait
          cells: r.s.cells.map((x, k) => (k >= nd.lo && k <= nd.hi ? x + v : x)),
          values: { ...r.s.values, [id]: value },
          lazy: below.length ? { ...r.s.lazy, [id]: (r.s.lazy[id] ?? 0) + v } : r.s.lazy,
          stale: [...r.s.stale, ...below],
          changed: [...r.s.changed, id],
          say: below.length ? `σημάδι +${v}` : "μέσα",
        },
      );
      return;
    }
    r.push("lz-split", `${node(nd)}: μόνο ένα μέρος του είναι μέσα. Κατεβαίνουμε στα δύο παιδιά.`, {
      current: id,
      seen,
      split: [...r.s.split, id],
      say: "μισός",
    });
    walk(nd.left!);
    walk(nd.right!);
    const value = r.s.values[nd.left!] + r.s.values[nd.right!];
    r.push(
      "lz-fix",
      `Στην επιστροφή ο ${node(nd)} ξαναϋπολογίζεται: ${r.s.values[id]} → ${value}.`,
      {
        current: id,
        values: { ...r.s.values, [id]: value },
        changed: [...r.s.changed, id],
      },
    );
  };
  walk(shape.root);
  r.push(
    "lz-done",
    `Επισκεφτήκαμε ${r.s.seen.length} κόμβους. Χωρίς σημάδια θα αλλάζαμε ένα ένα ${rr - l + 1} κελιά, το καθένα με τον δρόμο του ως τη ρίζα.`,
    { current: undefined },
  );
  return r.end();
}

/**
 * State after `traceRangeAdd`, then a sum query that hands the marks down
 * when it has to go below them. Lines: lq-out, lq-in, lq-push, lq-split, lq-done.
 */
export function traceLazyQuery(after: SegState, l: number, rr: number): SegRun {
  const shape = shapeOf(after.n);
  const r = recorder(shape, after.cells, "sum", {
    values: after.values,
    lazy: after.lazy,
    stale: after.stale,
    range: [l, rr],
  });
  const walk = (id: string): number => {
    const nd = shape.nodes[id];
    r.touch();
    const seen = [...r.s.seen, id];
    if (rr < nd.lo || nd.hi < l) {
      r.push("lq-out", `${node(nd)}: έξω από την ερώτηση. Επιστρέφει 0.`, {
        current: id,
        seen,
        outside: [...r.s.outside, id],
        say: "έξω",
      });
      return 0;
    }
    const v = r.s.values[id];
    if (l <= nd.lo && nd.hi <= rr) {
      r.push("lq-in", `${node(nd)}: ολόκληρος μέσα. Η τιμή του, ${v}, είναι ήδη σωστή.`, {
        current: id,
        seen,
        taken: [...r.s.taken, id],
        pieces: [...r.s.pieces, v],
        say: "μέσα",
      });
      return v;
    }
    const tag = r.s.lazy[id];
    if (tag) {
      const kids = [nd.left!, nd.right!];
      const values = { ...r.s.values };
      const lazy = { ...r.s.lazy };
      delete lazy[id];
      for (const c of kids) {
        values[c] += tag * lenOf(shape.nodes[c]);
        if (shape.nodes[c].left) lazy[c] = (lazy[c] ?? 0) + tag;
      }
      const fresh = new Set(kids);
      r.push(
        "lq-push",
        `${node(nd)} κρατά σημάδι +${tag} και πρέπει να κατέβουμε. Πρώτα το δίνει στα παιδιά: ${kids.map((c) => `${r.s.values[c]} → ${values[c]}`).join(", ")}.`,
        {
          current: id,
          seen,
          values,
          lazy,
          stale: r.s.stale.filter((x) => !fresh.has(x)),
          changed: [...r.s.changed, ...kids],
          say: "δίνει +" + tag,
        },
      );
    }
    r.push("lq-split", `${node(nd)}: μόνο ένα μέρος του είναι μέσα. Ρωτάμε τα δύο παιδιά.`, {
      current: id,
      seen: tag ? r.s.seen : seen,
      split: [...r.s.split, id],
      say: "μισός",
    });
    return walk(nd.left!) + walk(nd.right!);
  };
  const answer = walk(shape.root);
  r.push(
    "lq-done",
    `Άθροισμα ${answer}. Το σημάδι κατέβηκε μόνο όσο χρειάστηκε. Οι υπόλοιποι κόμβοι από κάτω περιμένουν ακόμη.`,
    { current: undefined, answer },
  );
  return r.end();
}

/** Nodes a query of [l, r] visits on each level, the root first. */
export function visitsPerLevel(n: number, l: number, r: number): number[] {
  const out: number[] = [];
  const walk = (lo: number, hi: number, depth: number) => {
    out[depth] = (out[depth] ?? 0) + 1;
    if (r < lo || hi < l || (l <= lo && hi <= r)) return;
    const mid = (lo + hi) >> 1;
    walk(lo, mid, depth + 1);
    walk(mid + 1, hi, depth + 1);
  };
  walk(0, n - 1, 0);
  return Array.from(out, (x) => x ?? 0);
}

/**
 * Divide & Conquer lesson: merge sort and recursive binary search, executed
 * for real and recorded as micro-steps over a tree of half-open ranges
 * [lo, hi). Node ids are preorder (call order), so they are identical in
 * every snapshot and the scene can lay the whole tree out once.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export type NodeStatus = "hidden" | "open" | "split" | "base" | "merging" | "done";

export interface RangeNode {
  id: number;
  lo: number;
  hi: number;
  depth: number;
  parent: number | null;
}

export interface NodeState {
  status: NodeStatus;
  /** current contents of the range (original order until merged) */
  values: number[];
  /** post-order rank in which the node finished (1-based) */
  order?: number;
}

export interface MergeFocus {
  /** node being merged */
  node: number;
  /** positions (within the parent range, 0-based) already written */
  written: number;
  /** heads compared: offsets inside the left / right child */
  i?: number;
  j?: number;
  /** which head was taken in this micro-step */
  took?: "left" | "right";
}

export interface DCState {
  nodes: Record<number, NodeState>;
  /** node the step is about */
  active?: number;
  merge?: MergeFocus;
  /** binary search: probed index and its value */
  probe?: { node: number; mid: number; cmp: "equal" | "less" | "greater" };
  /** binary search: nodes thrown away */
  discarded?: number[];
  result?: string;
}

/** Deterministic default inputs (distinct values, unsorted). */
const POOL = [38, 27, 43, 3, 9, 82, 10, 16, 55, 21, 64, 7, 30, 49, 12, 71];
export function defaultInput(n: number): number[] {
  return POOL.slice(0, Math.max(1, Math.min(POOL.length, n)));
}

/** The full tree of ranges for an input of length n (preorder ids). */
export function buildTree(n: number): RangeNode[] {
  const nodes: RangeNode[] = [];
  const visit = (lo: number, hi: number, depth: number, parent: number | null) => {
    const id = nodes.length;
    nodes.push({ id, lo, hi, depth, parent });
    if (hi - lo > 1) {
      const mid = lo + Math.floor((hi - lo) / 2);
      visit(lo, mid, depth + 1, id);
      visit(mid, hi, depth + 1, id);
    }
  };
  if (n > 0) visit(0, n, 0, null);
  return nodes;
}

export const childrenOf = (tree: RangeNode[], id: number) => tree.filter((t) => t.parent === id);
export const levelsOf = (tree: RangeNode[]) =>
  tree.length ? Math.max(...tree.map((t) => t.depth)) + 1 : 0;

export function mergeSort(a: readonly number[]): number[] {
  if (a.length <= 1) return [...a];
  const mid = Math.floor(a.length / 2);
  const l = mergeSort(a.slice(0, mid));
  const r = mergeSort(a.slice(mid));
  const out: number[] = [];
  let i = 0;
  let j = 0;
  while (i < l.length && j < r.length) out.push(l[i] <= r[j] ? l[i++] : r[j++]);
  while (i < l.length) out.push(l[i++]);
  while (j < r.length) out.push(r[j++]);
  return out;
}

export interface MergeTrace {
  tree: RangeNode[];
  trace: Trace<DCState>;
  /** index of the last divide-only step (all nodes open/base, nothing merged) in `divide` */
  divide: Trace<DCState>;
  /** merge writes per depth (what the merges at that depth wrote) */
  writesPerDepth: number[];
}

/**
 * Merge sort, recorded micro-step by micro-step. `trace` is the real
 * execution order (depth first: the left half is sorted before the right
 * half is even split). `divide` contains only the call/split/base events of
 * the same execution, in the same order, to show the shape of the work.
 */
export function traceMergeSort(input: readonly number[]): MergeTrace {
  const tree = buildTree(input.length);
  const r = new TraceRecorder<DCState>(["calls", "comparisons", "writes"]);
  const nodes: Record<number, NodeState> = Object.fromEntries(
    tree.map((t) => [t.id, { status: "hidden" as NodeStatus, values: input.slice(t.lo, t.hi) }]),
  );
  const divide: Trace<DCState> = [];
  const writesPerDepth = Array.from({ length: levelsOf(tree) }, () => 0);
  let order = 0;
  const snap = (extra: Partial<DCState> = {}): DCState => ({
    nodes: Object.fromEntries(
      Object.entries(nodes).map(([k, v]) => [k, { ...v, values: [...v.values] }]),
    ),
    ...extra,
  });
  const push = (
    line: string,
    message: string,
    extra: Partial<DCState> = {},
    why?: string,
    isDivide = false,
  ) => {
    r.push({ state: snap(extra), line, message, why });
    if (isDivide) divide.push(r.steps[r.steps.length - 1]);
  };

  const solve = (id: number) => {
    const t = tree[id];
    nodes[id].status = "open";
    r.count("calls");
    const range = `[${t.lo}, ${t.hi})`;
    if (t.hi - t.lo <= 1) {
      nodes[id].status = "base";
      nodes[id].order = ++order;
      push(
        "base",
        `Το ${range} έχει ${t.hi - t.lo} στοιχείο: είναι ήδη ταξινομημένο. **Base case**, καμία δουλειά.`,
        { active: id },
        undefined,
        true,
      );
      return;
    }
    const [L, R] = childrenOf(tree, id);
    nodes[id].status = "split";
    push(
      "split",
      `Το ${range} (${t.hi - t.lo} στοιχεία) χωρίζεται στη μέση: [${L.lo}, ${L.hi}) και [${R.lo}, ${R.hi}).`,
      { active: id },
      "Η διαίρεση κοστίζει O(1): υπολογίζουμε μόνο το mid.",
      true,
    );
    solve(L.id);
    solve(R.id);
    // combine: merge the two sorted halves into this range
    const left = nodes[L.id].values;
    const right = nodes[R.id].values;
    const out: number[] = [];
    let i = 0;
    let j = 0;
    nodes[id].status = "merging";
    nodes[id].values = [];
    push(
      "merge",
      `Συγχώνευση στο ${range}: δύο ταξινομημένα μισά, ${left.length} + ${right.length} στοιχεία.`,
      { active: id, merge: { node: id, written: 0, i, j } },
    );
    while (i < left.length || j < right.length) {
      let took: "left" | "right";
      if (i < left.length && j < right.length) {
        r.count("comparisons");
        took = left[i] <= right[j] ? "left" : "right";
      } else took = i < left.length ? "left" : "right";
      const v = took === "left" ? left[i] : right[j];
      const both = i < left.length && j < right.length;
      out.push(v);
      nodes[id].values = [...out];
      r.count("writes");
      writesPerDepth[t.depth] += 1;
      push(
        both ? (took === "left" ? "take-left" : "take-right") : "rest",
        both
          ? `${left[i]} ${took === "left" ? "≤" : ">"} ${right[j]}: γράφουμε το **${v}** από το ${took === "left" ? "αριστερό" : "δεξί"} μισό.`
          : `Το ${took === "left" ? "δεξί" : "αριστερό"} μισό άδειασε: αντιγράφουμε το **${v}** χωρίς σύγκριση.`,
        { active: id, merge: { node: id, written: out.length, i, j, took } },
      );
      if (took === "left") i++;
      else j++;
    }
    nodes[id].status = "done";
    nodes[id].order = ++order;
    push(
      "done",
      `Το ${range} είναι ταξινομημένο: [${out.join(", ")}]. Επιστρέφει στον γονιό του.`,
      { active: id },
      id === 0
        ? "Και τα δύο μισά τελειώνουν πάντα πριν από το σύνολο στο οποίο ανήκουν."
        : undefined,
    );
  };

  if (tree.length) solve(0);
  return { tree, trace: r.steps, divide, writesPerDepth };
}

export interface SearchTrace {
  /** the ranges visited, as nodes of a search tree laid out like the merge tree */
  tree: RangeNode[];
  trace: Trace<DCState>;
  found: number;
}

/**
 * Recursive binary search on a sorted array, over the same [lo, hi) ranges
 * as merge sort's tree (mid = lo + ⌊(hi − lo)/2⌋, children [lo, mid) and
 * [mid, hi)): at each level it keeps only the half that can hold the target.
 */
export function traceBinarySearch(sorted: readonly number[], target: number): SearchTrace {
  const tree = buildTree(sorted.length);
  const r = new TraceRecorder<DCState>(["calls", "comparisons"]);
  const nodes: Record<number, NodeState> = Object.fromEntries(
    tree.map((t) => [t.id, { status: "hidden" as NodeStatus, values: sorted.slice(t.lo, t.hi) }]),
  );
  const discarded: number[] = [];
  const snap = (extra: Partial<DCState> = {}): DCState => ({
    nodes: Object.fromEntries(Object.entries(nodes).map(([k, v]) => [k, { ...v }])),
    discarded: [...discarded],
    ...extra,
  });
  let found = -1;
  let id = 0;
  while (tree[id]) {
    const t = tree[id];
    nodes[id].status = "open";
    r.count("calls");
    if (t.hi - t.lo === 1) {
      r.count("comparisons");
      const eq = sorted[t.lo] === target;
      if (eq) found = t.lo;
      nodes[id].status = eq ? "done" : "base";
      r.push({
        state: snap({
          active: id,
          probe: {
            node: id,
            mid: t.lo,
            cmp: eq ? "equal" : sorted[t.lo] < target ? "less" : "greater",
          },
          result: eq ? `θέση ${t.lo}` : "δεν βρέθηκε",
        }),
        line: eq ? "found" : "missing",
        message: eq
          ? `a[${t.lo}] = ${target}: **βρέθηκε** στη θέση ${t.lo}.`
          : `Έμεινε μόνο το a[${t.lo}] = ${sorted[t.lo]} ≠ ${target}: το ${target} **δεν υπάρχει**.`,
      });
      break;
    }
    const [L, R] = childrenOf(tree, id);
    const mid = R.lo; // first index of the right half
    r.count("comparisons");
    const goRight = target >= sorted[mid];
    nodes[id].status = "split";
    discarded.push(goRight ? L.id : R.id);
    r.push({
      state: snap({
        active: id,
        probe: {
          node: id,
          mid,
          cmp: target === sorted[mid] ? "equal" : target > sorted[mid] ? "greater" : "less",
        },
      }),
      line: goRight ? "right" : "left",
      message: goRight
        ? `${target} ≥ a[${mid}] = ${sorted[mid]}: κρατάμε το δεξί μισό [${R.lo}, ${R.hi}), πετάμε το [${L.lo}, ${L.hi}).`
        : `${target} < a[${mid}] = ${sorted[mid]}: κρατάμε το αριστερό μισό [${L.lo}, ${L.hi}), πετάμε το [${R.lo}, ${R.hi}).`,
      why: "Μία σύγκριση αρκεί για να αποκλείσει ένα ολόκληρο μισό: ένας κόμβος ανά επίπεδο.",
    });
    id = goRight ? R.id : L.id;
  }
  return { tree, trace: r.steps, found };
}

/** Per depth: how many ranges and how many elements (the "shape" of the work). */
export function levelShape(
  tree: RangeNode[],
): { depth: number; pieces: number; elements: number; maxSize: number }[] {
  return Array.from({ length: levelsOf(tree) }, (_, d) => {
    const at = tree.filter((t) => t.depth === d);
    return {
      depth: d,
      pieces: at.length,
      elements: at.reduce((s, t) => s + t.hi - t.lo, 0),
      maxSize: Math.max(...at.map((t) => t.hi - t.lo)),
    };
  });
}

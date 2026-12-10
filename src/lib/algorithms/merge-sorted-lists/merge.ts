/**
 * Merging two sorted linked lists with a dummy node, executed for real and
 * recorded. Nodes keep their heap address; only `next` pointers (and the
 * dummy's) are rewritten. Every comparison, splice and tail move is a step.
 */
import { hex } from "@/lib/algorithms/linked-lists/list";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export { hex };

export type Side = "a" | "b";

export interface MNode {
  id: string;
  v: number;
  addr: number;
  next: string | null;
  from: Side;
}

export const DUMMY = "dummy";

export interface MergeState {
  /** list A's nodes, then list B's */
  nodes: MNode[];
  /** fronts of the two lists (the variables a and b) */
  a: string | null;
  b: string | null;
  /** the dummy node exists (from init until the result is returned) */
  dummy: boolean;
  dummyNext: string | null;
  /** last node of the result so far: DUMMY or a node id */
  tail?: string;
  /** ids already spliced into the result, in order */
  merged: string[];
  /** the two fronts are being compared */
  comparing?: boolean;
  /** pointer written in this step; same = it already held that value */
  wrote?: { from: string; to: string | null; same: boolean };
  /** set once the merge returns */
  head?: string | null;
  /** column of every node in the final order (1-based; the dummy is column 0) */
  col: Record<string, number>;
}

export interface MergeRun {
  trace: Trace<MergeState>;
  after: MergeState;
}

/** The expected order (stable: on a tie, A first), used to place every node in its final column. */
export function mergedOrder(a: number[], b: number[]): string[] {
  const out: string[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? `a${i++}` : `b${j++}`);
  while (i < a.length) out.push(`a${i++}`);
  while (j < b.length) out.push(`b${j++}`);
  return out;
}

export function makeLists(a: number[], b: number[], addrs: number[]): MergeState {
  const mk = (vals: number[], side: Side, off: number): MNode[] =>
    vals.map((v, i) => ({
      id: `${side}${i}`,
      v,
      addr: addrs[off + i],
      next: i + 1 < vals.length ? `${side}${i + 1}` : null,
      from: side,
    }));
  const col = Object.fromEntries(mergedOrder(a, b).map((id, k) => [id, k + 1]));
  return {
    nodes: [...mk(a, "a", 0), ...mk(b, "b", a.length)],
    a: a.length ? "a0" : null,
    b: b.length ? "b0" : null,
    dummy: false,
    dummyNext: null,
    merged: [],
    col,
  };
}

/** Values reachable from `start` (a node id or DUMMY) through next. */
export function valuesFrom(s: MergeState, start: string | null | undefined): number[] {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const out: number[] = [];
  const seen = new Set<string>();
  let id = start === DUMMY ? s.dummyNext : (start ?? null);
  while (id && !seen.has(id)) {
    seen.add(id);
    const n = byId.get(id)!;
    out.push(n.v);
    id = n.next;
  }
  return out;
}

const val = (s: MergeState, id: string | null | undefined) =>
  !id ? "null" : id === DUMMY ? "dummy" : String(s.nodes.find((n) => n.id === id)!.v);

const nextOf = (s: MergeState, id: string) =>
  id === DUMMY ? s.dummyNext : s.nodes.find((n) => n.id === id)!.next;

function write(s: MergeState, from: string, to: string | null): MergeState {
  const same = nextOf(s, from) === to;
  const wrote = { from, to, same };
  if (from === DUMMY) return { ...s, dummyNext: to, wrote };
  return { ...s, nodes: s.nodes.map((n) => (n.id === from ? { ...n, next: to } : n)), wrote };
}

/** Lines: init, compare, take-a, take-b, advance, rest, done. Counters: comparisons, writes, kept. */
export function traceMerge(lists: MergeState): MergeRun {
  const rec = new TraceRecorder<MergeState>(["comparisons", "writes", "kept"]);
  let s: MergeState = { ...lists, dummy: true, dummyNext: null, tail: DUMMY, merged: [] };
  rec.push({
    state: s,
    line: "init",
    message: `Ένας ψεύτικος κόμβος (dummy) στέκεται πριν από το αποτέλεσμα, και ο tail ξεκινά από εκεί. Μπροστά: a = ${val(s, s.a)}, b = ${val(s, s.b)}.`,
  });
  const count = (same: boolean) => rec.count(same ? "kept" : "writes");
  while (s.a && s.b) {
    const va = Number(val(s, s.a));
    const vb = Number(val(s, s.b));
    const takeA = va <= vb;
    s = { ...s, comparing: true, wrote: undefined };
    rec.count("comparisons");
    rec.push({
      state: s,
      line: "compare",
      message: `a.value = ${va} ${takeA ? (va === vb ? "=" : "<") : ">"} b.value = ${vb}: πάει ο ${takeA ? va : vb}${
        va === vb
          ? " (στην ισοπαλία πρώτα από την A, για να μείνουν οι ίσες τιμές στη σειρά τους)"
          : ""
      }.`,
    });
    const node = (takeA ? s.a : s.b)!;
    s = write({ ...s, comparing: false }, s.tail!, node);
    count(s.wrote!.same);
    s = {
      ...s,
      merged: [...s.merged, node],
      a: takeA ? nextOf(s, node) : s.a,
      b: takeA ? s.b : nextOf(s, node),
    };
    rec.push({
      state: s,
      line: takeA ? "take-a" : "take-b",
      message: s.wrote!.same
        ? `tail.next = ${val(s, node)}: ο ${val(s, s.tail)} έδειχνε ήδη εκεί, γιατί είναι από την ίδια λίστα. Κανένας δείκτης δεν αλλάζει. Ο ${takeA ? "a" : "b"} προχωρά στον ${val(s, takeA ? s.a : s.b)}.`
        : `tail.next = ${val(s, node)}: ο ${val(s, s.tail)} δείχνει τώρα στον ${val(s, node)}. Ο ${takeA ? "a" : "b"} προχωρά στον ${val(s, takeA ? s.a : s.b)}.`,
    });
    s = { ...s, tail: node, wrote: undefined };
    rec.push({
      state: s,
      line: "advance",
      message: `tail = tail.next: ο tail πάει στον ${val(s, node)}.`,
    });
  }
  const rest = s.a ?? s.b;
  s = write({ ...s, comparing: false }, s.tail!, rest);
  count(s.wrote!.same);
  const restIds: string[] = [];
  for (let id = rest; id; id = nextOf(s, id)) restIds.push(id);
  s = { ...s, merged: [...s.merged, ...restIds] };
  rec.push({
    state: s,
    line: "rest",
    message: rest
      ? `Η ${s.a ? "B" : "A"} τελείωσε. tail.next = ${val(s, rest)}: ό,τι έμεινε από την ${s.a ? "A" : "B"} (${restIds.map((id) => val(s, id)).join(", ")}) είναι ήδη ταξινομημένο και δεμένο, οπότε μπαίνει ολόκληρο με μία εγγραφή.`
      : "Και οι δύο λίστες είναι κενές: tail.next = null.",
  });
  s = { ...s, head: s.dummyNext, dummy: false, wrote: undefined, tail: s.tail };
  rec.push({
    state: s,
    line: "done",
    message: `Επιστρέφεται το dummy.next: ${valuesFrom(s, s.head).join(" → ") || "κενή λίστα"}. Ο dummy δεν χρειάζεται πια.`,
  });
  return { trace: rec.steps, after: s };
}

export { val as valueOf };

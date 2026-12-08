/**
 * Doubly linked list lesson, executed for real and recorded. Nodes live at
 * fixed heap addresses; `next` and `prev` pointers (plus `head` and `tail`)
 * put them in order. Every pointer write is its own step, so the scene can
 * show the moments in between, when the list reads differently forwards and
 * backwards.
 */
import { hex } from "@/lib/algorithms/linked-lists/list";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export { hex };

export interface DNode {
  id: string;
  v: number;
  /** heap address (bytes) */
  addr: number;
  next: string | null;
  prev: string | null;
}

export type Field = "next" | "prev";

export interface DListState {
  /** every node that exists: reachable or not */
  nodes: DNode[];
  head: string | null;
  tail: string | null;
  /** traversal pointer (or the node you are holding) */
  cur?: string | null;
  /** nodes already visited by a traversal, in visiting order */
  visited?: string[];
  /** node just created, drawn outside the chain until it is linked forwards */
  fresh?: string;
  /** where a node outside the forward chain is drawn: after this node, or at the end */
  anchor?: string | "front";
  /** pointer written in this step: a node field, or head/tail */
  wrote?: { from: string; field?: Field; to: string | null };
  /** node removed (or being removed) from the forward chain */
  gone?: string;
}

export interface DListRun {
  trace: Trace<DListState>;
  after: DListState;
}

export function makeDList(values: number[], addrs: number[]): DListState {
  const ids = values.map((v) => `n${v}`);
  return {
    nodes: values.map((v, i) => ({
      id: ids[i],
      v,
      addr: addrs[i],
      next: ids[i + 1] ?? null,
      prev: ids[i - 1] ?? null,
    })),
    head: ids[0] ?? null,
    tail: ids.at(-1) ?? null,
  };
}

function walk(s: Pick<DListState, "nodes">, start: string | null, field: Field): string[] {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const out: string[] = [];
  const seen = new Set<string>();
  for (let id = start; id && !seen.has(id); id = byId.get(id)?.[field] ?? null) {
    seen.add(id);
    out.push(id);
  }
  return out;
}

/** Ids reachable from head through next, in order. */
export const forward = (s: Pick<DListState, "nodes" | "head">) => walk(s, s.head, "next");
/** Ids reachable from tail through prev, in order (last first). */
export const backward = (s: Pick<DListState, "nodes" | "tail">) => walk(s, s.tail, "prev");

const valOf = (s: DListState, ids: string[]) => {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  return ids.map((id) => byId.get(id)!.v);
};
export const valuesFwd = (s: DListState) => valOf(s, forward(s));
export const valuesBack = (s: DListState) => valOf(s, backward(s));

/** Forwards and backwards readings agree (the list is consistent). */
export function consistent(s: DListState): boolean {
  const f = forward(s);
  const b = backward(s);
  return f.length === b.length && f.every((id, i) => id === b[b.length - 1 - i]);
}

const clone = (s: DListState): DListState => ({
  nodes: s.nodes.map((n) => ({ ...n })),
  head: s.head,
  tail: s.tail,
});
const nodeOf = (s: DListState, id: string) => s.nodes.find((n) => n.id === id)!;
const vOf = (s: DListState, id: string | null) => (id ? String(nodeOf(s, id).v) : "null");
const fwd = (s: DListState) => valuesFwd(s).join(" ⇄ ") || "κενή";

/** walk_back(): start at the tail and follow prev pointers. */
export function traceWalkBack(list: DListState): DListRun {
  const s = clone(list);
  const r = new TraceRecorder<DListState>(["hops"]);
  const visited: string[] = [];
  let cur = s.tail;
  if (cur) visited.push(cur);
  r.push({
    state: { ...clone(s), cur, visited: [...visited] },
    line: "start",
    message: cur
      ? `cur = tail: ξεκινάμε από τον τελευταίο κόμβο (${vOf(s, cur)}), χωρίς να περάσουμε από κανέναν άλλο.`
      : "Η λίστα είναι κενή: tail = null.",
  });
  while (cur) {
    const prev = nodeOf(s, cur).prev;
    r.count("hops");
    cur = prev;
    if (cur) visited.push(cur);
    r.push({
      state: { ...clone(s), cur, visited: [...visited] },
      line: cur ? "hop" : "done",
      message: cur
        ? `cur = cur.prev → ${hex(nodeOf(s, cur).addr)}: κόμβος ${vOf(s, cur)}. Πίσω ως τώρα: ${valOf(s, visited).join(", ")}.`
        : `cur = cur.prev = null: φτάσαμε πριν από το head. Η λίστα ανάποδα: **${valOf(s, visited).join(", ")}**.`,
    });
  }
  return { trace: r.steps, after: s };
}

/** remove(node): node.prev.next = node.next, then node.next.prev = node.prev. */
export function traceRemove(list: DListState, id: string): DListRun {
  const s = clone(list);
  const r = new TraceRecorder<DListState>(["writes"]);
  const node = nodeOf(s, id);
  const anchor = node.prev ?? "front";
  if (node.prev) {
    nodeOf(s, node.prev).next = node.next;
    r.count("writes");
    r.push({
      state: { ...clone(s), gone: id, anchor, wrote: { from: node.prev, field: "next", to: node.next } },
      line: "unlink-next",
      message: `node.prev.next = node.next: ο ${vOf(s, node.prev)} δείχνει μπροστά στον ${vOf(s, node.next)}. Μπροστά η λίστα διαβάζεται ${valuesFwd(s).join(" → ")}, αλλά πίσω ακόμη ${valuesBack(s).join(" ← ")}.`,
    });
  } else {
    s.head = node.next;
    r.count("writes");
    r.push({
      state: { ...clone(s), gone: id, anchor, wrote: { from: "head", to: node.next } },
      line: "head",
      message: `Ο ${node.v} είναι πρώτος: head = node.next (${vOf(s, node.next)}).`,
    });
  }
  if (node.next) {
    nodeOf(s, node.next).prev = node.prev;
    r.count("writes");
    r.push({
      state: { ...clone(s), gone: id, anchor, wrote: { from: node.next, field: "prev", to: node.prev } },
      line: "unlink-prev",
      message: `node.next.prev = node.prev: ο ${vOf(s, node.next)} δείχνει πίσω στον ${vOf(s, node.prev)}. Κανείς δεν δείχνει πια στον ${node.v}: **${fwd(s)}**, με ${r.counters.writes} εγγραφές και καμία διάσχιση.`,
    });
  } else {
    s.tail = node.prev;
    r.count("writes");
    r.push({
      state: { ...clone(s), gone: id, anchor, wrote: { from: "tail", to: node.prev } },
      line: "tail",
      message: `Ο ${node.v} είναι τελευταίος: tail = node.prev (${vOf(s, node.prev)}). Λίστα: **${fwd(s)}**.`,
    });
  }
  return { trace: r.steps, after: { ...s, nodes: s.nodes.filter((n) => n.id !== id) } };
}

/**
 * insert_after(prev, value): node.prev = prev, node.next = prev.next,
 * node.next.prev = node (or tail = node), prev.next = node.
 */
export function traceInsertAfter(
  list: DListState,
  prevId: string,
  value: number,
  addr: number,
): DListRun {
  const s = clone(list);
  const r = new TraceRecorder<DListState>(["writes"]);
  const prev = nodeOf(s, prevId);
  const id = `n${value}`;
  s.nodes.push({ id, v: value, addr, next: null, prev: null });
  const node = nodeOf(s, id);
  const at = { fresh: id, anchor: prevId };
  r.push({
    state: { ...clone(s), ...at },
    line: "create",
    message: `Νέος κόμβος ${value} στη διεύθυνση ${hex(addr)}, με δύο δείκτες null. Δεν ανήκει ακόμη στη λίστα.`,
  });
  node.prev = prevId;
  r.count("writes");
  r.push({
    state: { ...clone(s), ...at, wrote: { from: id, field: "prev", to: prevId } },
    line: "set-prev",
    message: `node.prev = prev: ο ${value} δείχνει πίσω στον ${prev.v}. Η λίστα δεν το ξέρει ακόμη.`,
  });
  node.next = prev.next;
  r.count("writes");
  r.push({
    state: { ...clone(s), ...at, wrote: { from: id, field: "next", to: prev.next } },
    line: "set-next",
    message: `node.next = prev.next: ο ${value} δείχνει μπροστά στον ${vOf(s, prev.next)}. Ο νέος κόμβος ξέρει και τους δύο γείτονες· κανείς τους δεν ξέρει αυτόν.`,
  });
  if (prev.next) {
    const after = nodeOf(s, prev.next);
    after.prev = id;
    r.count("writes");
    r.push({
      state: { ...clone(s), ...at, wrote: { from: after.id, field: "prev", to: id } },
      line: "fix-back",
      message: `node.next.prev = node: ο ${after.v} δείχνει πίσω στον ${value}. Πίσω η λίστα τον βλέπει ήδη (${valuesBack(s).join(" ← ")}), μπροστά όχι ακόμη.`,
    });
  } else {
    s.tail = id;
    r.count("writes");
    r.push({
      state: { ...clone(s), ...at, wrote: { from: "tail", to: id } },
      line: "tail",
      message: `Ο ${prev.v} ήταν τελευταίος: tail = node.`,
    });
  }
  prev.next = id;
  r.count("writes");
  r.push({
    state: { ...clone(s), fresh: id, wrote: { from: prevId, field: "next", to: id } },
    line: "fix-fwd",
    message: `prev.next = node: ο ${prev.v} δείχνει μπροστά στον ${value}. Λίστα: **${fwd(s)}**, με ${r.counters.writes} εγγραφές δεικτών.`,
  });
  return { trace: r.steps, after: s };
}

/** push_back(value): node.prev = tail, tail.next = node, tail = node. */
export function tracePushBack(list: DListState, value: number, addr: number): DListRun {
  const s = clone(list);
  const r = new TraceRecorder<DListState>(["writes"]);
  const id = `n${value}`;
  s.nodes.push({ id, v: value, addr, next: null, prev: null });
  const node = nodeOf(s, id);
  const anchor = s.tail ?? "front";
  r.push({
    state: { ...clone(s), fresh: id, anchor },
    line: "create",
    message: `Νέος κόμβος ${value} στη διεύθυνση ${hex(addr)}, με δύο δείκτες null.`,
  });
  const oldTail = s.tail;
  node.prev = oldTail;
  r.count("writes");
  r.push({
    state: { ...clone(s), fresh: id, anchor, wrote: { from: id, field: "prev", to: oldTail } },
    line: "set-prev",
    message: `node.prev = tail: ο ${value} δείχνει πίσω στον σημερινό τελευταίο (${vOf(s, oldTail)}).`,
  });
  if (oldTail) {
    nodeOf(s, oldTail).next = id;
    r.count("writes");
    r.push({
      state: { ...clone(s), fresh: id, wrote: { from: oldTail, field: "next", to: id } },
      line: "link",
      message: `tail.next = node: ο ${vOf(s, oldTail)} δείχνει μπροστά στον ${value}.`,
    });
  } else {
    s.head = id;
    r.count("writes");
    r.push({
      state: { ...clone(s), fresh: id, wrote: { from: "head", to: id } },
      line: "head",
      message: `Η λίστα ήταν κενή: head = node.`,
    });
  }
  s.tail = id;
  r.count("writes");
  r.push({
    state: { ...clone(s), fresh: id, wrote: { from: "tail", to: id } },
    line: "tail",
    message: `tail = node: το τέλος είναι πια ο ${value}. **${fwd(s)}**, με ${r.counters.writes} εγγραφές και καμία διάσχιση.`,
  });
  return { trace: r.steps, after: s };
}

/** pop_back(): tail = tail.prev, tail.next = null. */
export function tracePopBack(list: DListState): DListRun {
  const s = clone(list);
  const r = new TraceRecorder<DListState>(["writes"]);
  const old = s.tail;
  if (!old) {
    r.push({ state: clone(s), line: "tail", message: "Η λίστα είναι κενή: δεν υπάρχει τι να αφαιρεθεί." });
    return { trace: r.steps, after: s };
  }
  const oldNode = nodeOf(s, old);
  const anchor = oldNode.prev ?? "front";
  s.tail = oldNode.prev;
  r.count("writes");
  r.push({
    state: { ...clone(s), gone: old, anchor, wrote: { from: "tail", to: s.tail } },
    line: "tail",
    message: `tail = tail.prev: το tail πηγαίνει στον ${vOf(s, s.tail)}, κατευθείαν μέσω του δείκτη prev του ${oldNode.v}.`,
  });
  if (s.tail) {
    nodeOf(s, s.tail).next = null;
    r.count("writes");
    r.push({
      state: { ...clone(s), gone: old, anchor, wrote: { from: s.tail, field: "next", to: null } },
      line: "cut",
      message: `tail.next = null: ο ${vOf(s, s.tail)} είναι πια ο τελευταίος. Ο ${oldNode.v} βγήκε: **${fwd(s)}**, O(1).`,
    });
  } else {
    s.head = null;
    r.count("writes");
    r.push({
      state: { ...clone(s), gone: old, anchor, wrote: { from: "head", to: null } },
      line: "head",
      message: `Ήταν ο μόνος κόμβος: head = null. Η λίστα είναι κενή.`,
    });
  }
  return { trace: r.steps, after: { ...s, nodes: s.nodes.filter((n) => n.id !== old) } };
}

/** Reference: plain array model of the same operations. */
export function arrayModel(values: number[]) {
  return {
    back: () => [...values].reverse(),
    remove: (i: number) => values.filter((_, k) => k !== i),
    insertAfter: (i: number, v: number) => [...values.slice(0, i + 1), v, ...values.slice(i + 1)],
    pushBack: (v: number) => [...values, v],
    popBack: () => values.slice(0, -1),
  };
}

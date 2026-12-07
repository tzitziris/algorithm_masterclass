/**
 * Singly linked list lesson, executed for real and recorded. Nodes live at
 * fixed heap addresses; only `next` pointers (and `head`) put them in order.
 * Every operation records each pointer write as its own step, so the scene
 * can show the order of the writes (and why the order matters).
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface LNode {
  id: string;
  v: number;
  /** heap address (bytes) */
  addr: number;
  /** id of the next node, or null */
  next: string | null;
}

export interface ListState {
  /** every node that exists: reachable from head or not */
  nodes: LNode[];
  head: string | null;
  /** traversal pointer */
  cur?: string | null;
  /** node just created and not yet (or just) linked */
  fresh?: string;
  /** where a not-yet-linked node is drawn: after this node, or before the head */
  anchor?: string | "front";
  /** pointer written in this step */
  wrote?: { from: string; to: string | null };
  /** node just bypassed (unreachable, waiting for the garbage collector) */
  gone?: string;
}

export interface ListRun {
  trace: Trace<ListState>;
  /** the list after the operation */
  after: ListState;
}

export const hex = (a: number) => `0x${a.toString(16).toUpperCase().padStart(2, "0")}`;

export function makeList(values: number[], addrs: number[]): ListState {
  const ids = values.map((v) => `n${v}`);
  return {
    nodes: values.map((v, i) => ({ id: ids[i], v, addr: addrs[i], next: ids[i + 1] ?? null })),
    head: ids[0] ?? null,
  };
}

/** Ids reachable from head, in list order. */
export function order(s: Pick<ListState, "nodes" | "head">): string[] {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const out: string[] = [];
  const seen = new Set<string>();
  for (let id = s.head; id && !seen.has(id); id = byId.get(id)?.next ?? null) {
    seen.add(id);
    out.push(id);
  }
  return out;
}

export const valuesOf = (s: ListState) => {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  return order(s).map((id) => byId.get(id)!.v);
};

const clone = (s: ListState): ListState => ({
  nodes: s.nodes.map((n) => ({ ...n })),
  head: s.head,
});
const nodeOf = (s: ListState, id: string) => s.nodes.find((n) => n.id === id)!;
const arrow = (s: ListState) => valuesOf(s).join(" → ");

/** get(head, k): start at the head and follow k pointers. */
export function traceGet(list: ListState, k: number): ListRun {
  const s = clone(list);
  const ids = order(s);
  const r = new TraceRecorder<ListState>(["hops"]);
  r.push({
    state: { ...clone(s), cur: s.head },
    line: "start",
    message: `cur = head: ξεκινάμε από τον πρώτο κόμβο (${nodeOf(s, ids[0]).v}). Δεν υπάρχει άλλος τρόπος να μπεις στη λίστα.`,
    vars: { k, i: 0 },
  });
  for (let i = 1; i <= k && i < ids.length; i++) {
    r.count("hops");
    const n = nodeOf(s, ids[i]);
    r.push({
      state: { ...clone(s), cur: ids[i] },
      line: "hop",
      message: `cur = cur.next → ${hex(n.addr)}: κόμβος ${n.v}. Άλμα ${i} από ${k}.`,
      vars: { k, i },
    });
  }
  const target = nodeOf(s, ids[Math.min(k, ids.length - 1)]);
  r.push({
    state: { ...clone(s), cur: target.id },
    line: "done",
    message: `Ο κόμβος στη θέση ${k} έχει τιμή **${target.v}**, μετά από ${r.counters.hops} άλματα. Ο πίνακας θα πήγαινε εκεί με ένα.`,
  });
  return { trace: r.steps, after: s };
}

/** insert_after(prev, value): new node, node.next = prev.next, prev.next = node. */
export function traceInsertAfter(
  list: ListState,
  prevId: string,
  value: number,
  addr: number,
): ListRun {
  const s = clone(list);
  const r = new TraceRecorder<ListState>(["writes"]);
  const prev = nodeOf(s, prevId);
  const id = `n${value}`;
  s.nodes.push({ id, v: value, addr, next: null });
  r.push({
    state: { ...clone(s), fresh: id, anchor: prevId },
    line: "create",
    message: `Νέος κόμβος ${value} στη διεύθυνση ${hex(addr)}, όπου υπήρχε ελεύθερος χώρος. Κανείς δεν δείχνει σε αυτόν: δεν ανήκει ακόμη στη λίστα.`,
    vars: { value },
  });
  const node = nodeOf(s, id);
  node.next = prev.next;
  r.count("writes");
  const nextV = prev.next ? nodeOf(s, prev.next).v : null;
  r.push({
    state: { ...clone(s), fresh: id, anchor: prevId, wrote: { from: id, to: prev.next } },
    line: "link-next",
    message: `node.next = prev.next: ο ${value} δείχνει στον ${nextV ?? "null"}. Η λίστα είναι ακόμη ${arrow(s)}· τίποτα δεν χάθηκε.`,
  });
  prev.next = id;
  r.count("writes");
  r.push({
    state: { ...clone(s), fresh: id, wrote: { from: prevId, to: id } },
    line: "link-prev",
    message: `prev.next = node: ο ${prev.v} δείχνει στον ${value}. Λίστα: **${arrow(s)}**, με δύο εγγραφές δεικτών.`,
  });
  return { trace: r.steps, after: s };
}

/** delete_after(prev): prev.next = prev.next.next. */
export function traceDeleteAfter(list: ListState, prevId: string): ListRun {
  const s = clone(list);
  const r = new TraceRecorder<ListState>(["writes"]);
  const prev = nodeOf(s, prevId);
  const victim = prev.next ? nodeOf(s, prev.next) : null;
  if (!victim) {
    r.push({
      state: clone(s),
      line: "bypass",
      message: "Δεν υπάρχει επόμενος κόμβος για διαγραφή.",
    });
    return { trace: r.steps, after: s };
  }
  prev.next = victim.next;
  r.count("writes");
  r.push({
    state: {
      ...clone(s),
      gone: victim.id,
      anchor: prevId,
      wrote: { from: prevId, to: victim.next },
    },
    line: "bypass",
    message: `prev.next = prev.next.next: ο ${prev.v} δείχνει κατευθείαν στον ${victim.next ? nodeOf(s, victim.next).v : "null"}. Ο ${victim.v} δείχνει ακόμη μπροστά, αλλά **κανείς δεν δείχνει σε αυτόν**: βγήκε από τη λίστα (${arrow(s)}).`,
  });
  return { trace: r.steps, after: { ...s, nodes: s.nodes.filter((n) => n.id !== victim.id) } };
}

/** push_front(value): new node, node.next = head, head = node. */
export function tracePushFront(list: ListState, value: number, addr: number): ListRun {
  const s = clone(list);
  const r = new TraceRecorder<ListState>(["writes"]);
  const id = `n${value}`;
  s.nodes.push({ id, v: value, addr, next: null });
  r.push({
    state: { ...clone(s), fresh: id, anchor: "front" },
    line: "create",
    message: `Νέος κόμβος ${value} στη διεύθυνση ${hex(addr)}.`,
  });
  nodeOf(s, id).next = s.head;
  r.count("writes");
  r.push({
    state: { ...clone(s), fresh: id, anchor: "front", wrote: { from: id, to: s.head } },
    line: "link-next",
    message: `node.next = head: ο ${value} δείχνει στον σημερινό πρώτο κόμβο.`,
  });
  s.head = id;
  r.count("writes");
  r.push({
    state: { ...clone(s), fresh: id, wrote: { from: "head", to: id } },
    line: "head",
    message: `head = node: η λίστα ξεκινά τώρα από τον ${value}: **${arrow(s)}**. O(1), όσο μεγάλη κι αν είναι.`,
  });
  return { trace: r.steps, after: s };
}

/** Reference: plain array model of the same operations. */
export function arrayModel(values: number[]) {
  return {
    insertAfter: (i: number, v: number) => [...values.slice(0, i + 1), v, ...values.slice(i + 1)],
    deleteAfter: (i: number) => [...values.slice(0, i + 1), ...values.slice(i + 2)],
    pushFront: (v: number) => [v, ...values],
  };
}

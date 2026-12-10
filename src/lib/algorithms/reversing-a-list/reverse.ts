/**
 * Reversing a singly linked list in place, executed for real and recorded.
 * Nodes keep their heap address and their place on the stage; only `next`
 * pointers (and head) are rewritten. Every cursor move and every pointer
 * write is its own step.
 */
import { hex } from "@/lib/algorithms/linked-lists/list";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export { hex };

export interface RNode {
  id: string;
  v: number;
  addr: number;
  next: string | null;
}

export interface RevState {
  /** every node, in its original order (= where it stands on the stage) */
  nodes: RNode[];
  head: string | null;
  /** cursors; undefined = not in use, null = pointing at nothing */
  prev?: string | null;
  cur?: string | null;
  nxt?: string | null;
  /** reverse between l and r: the node before the range and the one after it */
  before?: string | null;
  after?: string | null;
  /** nodes whose pointer has already been turned round */
  done: string[];
  /** pointer written in this step */
  wrote?: { from: string; to: string | null };
  /** nodes nobody can reach any more (the "forgot next" bug) */
  lost?: string[];
  /** reverse between: indices l..r */
  range?: [number, number];
}

export interface RevRun {
  trace: Trace<RevState>;
  after: RevState;
}

export function makeRevList(values: number[], addrs: number[]): RevState {
  const ids = values.map((v) => `n${v}`);
  return {
    nodes: values.map((v, i) => ({ id: ids[i], v, addr: addrs[i], next: ids[i + 1] ?? null })),
    head: ids[0] ?? null,
    done: [],
  };
}

/** Ids reachable from `start` through next, each once. */
export function walkFrom(s: Pick<RevState, "nodes">, start: string | null | undefined): string[] {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const out: string[] = [];
  const seen = new Set<string>();
  for (let id = start ?? null; id && !seen.has(id); id = byId.get(id)?.next ?? null) {
    seen.add(id);
    out.push(id);
  }
  return out;
}

export const valuesFrom = (s: Pick<RevState, "nodes">, start: string | null | undefined) =>
  walkFrom(s, start).map((id) => s.nodes.find((n) => n.id === id)!.v);

const valOf = (s: RevState, id: string | null | undefined) =>
  id ? String(s.nodes.find((n) => n.id === id)!.v) : "null";

const setNext = (s: RevState, from: string, to: string | null): RevState => ({
  ...s,
  nodes: s.nodes.map((n) => (n.id === from ? { ...n, next: to } : n)),
  wrote: { from, to },
});

const nextOf = (s: RevState, id: string) => s.nodes.find((n) => n.id === id)!.next;

/** The three-cursor reversal. Lines: init, save, turn, advance, head. */
export function traceReverse(list: RevState): RevRun {
  const rec = new TraceRecorder<RevState>(["writes"]);
  let s: RevState = {
    ...list,
    prev: null,
    cur: list.head,
    nxt: undefined,
    done: [],
    wrote: undefined,
  };
  rec.push({
    state: s,
    line: "init",
    message: `prev = null (δεν υπάρχει τίποτα πριν από τον πρώτο) και cur = head (${valOf(s, s.cur)}).`,
  });
  while (s.cur) {
    const cur = s.cur;
    s = { ...s, nxt: nextOf(s, cur), wrote: undefined };
    rec.push({
      state: s,
      line: "save",
      message: `next = cur.next: κρατάς τον ${valOf(s, s.nxt)} πριν πειράξεις τον δείκτη του ${valOf(s, cur)}.`,
    });
    s = { ...setNext(s, cur, s.prev ?? null), done: [...s.done, cur] };
    rec.count("writes");
    rec.push({
      state: s,
      line: "turn",
      message: `cur.next = prev: ο ${valOf(s, cur)} δείχνει τώρα ${s.prev ? `πίσω στον ${valOf(s, s.prev)}` : "στο null"}.`,
    });
    s = { ...s, prev: cur, cur: s.nxt, wrote: undefined };
    rec.push({
      state: s,
      line: "advance",
      message: s.cur
        ? `prev = cur, cur = next: ο prev πάει στον ${valOf(s, s.prev)} και ο cur στον ${valOf(s, s.cur)}.`
        : `prev = cur, cur = next: ο prev πάει στον ${valOf(s, s.prev)} και ο cur βγαίνει στο null. Ο βρόχος τελειώνει.`,
    });
  }
  s = { ...s, head: s.prev ?? null, nxt: undefined, wrote: { from: "head", to: s.prev ?? null } };
  rec.count("writes");
  rec.push({
    state: s,
    line: "head",
    message: `head = prev: η λίστα ξεκινά πια από τον ${valOf(s, s.head)} και διαβάζεται ${valuesFrom(s, s.head).join(" → ") || "κενή"}.`,
  });
  return { trace: rec.steps, after: s };
}

/** The classic bug: the pointer is turned before the rest is saved. Lines: init, turn, advance, head. */
export function traceReverseBroken(list: RevState): RevRun {
  const rec = new TraceRecorder<RevState>(["writes"]);
  let s: RevState = { ...list, prev: null, cur: list.head, done: [], wrote: undefined };
  rec.push({
    state: s,
    line: "init",
    message: `prev = null, cur = head (${valOf(s, s.cur)}). Αυτή τη φορά χωρίς next.`,
  });
  while (s.cur) {
    const cur = s.cur;
    s = { ...setNext(s, cur, s.prev ?? null), done: [...s.done, cur] };
    rec.count("writes");
    const reach = new Set([...walkFrom(s, cur), ...walkFrom(s, s.prev)]);
    const lost = s.nodes.filter((n) => !reach.has(n.id)).map((n) => n.id);
    s = { ...s, lost };
    rec.push({
      state: s,
      line: "turn",
      message: `cur.next = prev: ο ${valOf(s, cur)} δείχνει ${s.prev ? `στον ${valOf(s, s.prev)}` : "στο null"}. ${
        lost.length
          ? `Κανείς δεν δείχνει πια στον ${valOf(s, lost[0])}: ${lost.length} κόμβοι χάθηκαν.`
          : ""
      }`,
    });
    s = { ...s, prev: cur, cur: nextOf(s, cur), wrote: undefined };
    rec.push({
      state: s,
      line: "advance",
      message: `prev = cur, cur = cur.next. Όμως ο cur.next μόλις έγινε ${valOf(s, s.cur)}: ο cur ${
        s.cur ? "γυρίζει πίσω" : "βγαίνει στο null"
      } αντί να προχωρήσει.`,
    });
  }
  s = { ...s, head: s.prev ?? null, wrote: { from: "head", to: s.prev ?? null } };
  rec.count("writes");
  rec.push({
    state: s,
    line: "head",
    message: `head = prev: η «αντεστραμμένη» λίστα είναι μόνο ${valuesFrom(s, s.head).join(" → ")}. Οι υπόλοιποι κόμβοι υπάρχουν ακόμη στη μνήμη, αλλά κανείς δεν τους φτάνει.`,
  });
  return { trace: rec.steps, after: s };
}

/**
 * Reverse positions l..r (0-based, inclusive). The range is reversed with the
 * same loop, but prev starts at the node after the range, so the reversed
 * piece is already joined to the rest; then the node before the range (or
 * head) points at its new first node. Lines: find, save, turn, advance, link.
 */
export function traceReverseBetween(list: RevState, l: number, r: number): RevRun {
  const rec = new TraceRecorder<RevState>(["writes"]);
  const order = walkFrom(list, list.head);
  const before = l > 0 ? order[l - 1] : null;
  const after = order[r + 1] ?? null;
  let s: RevState = {
    ...list,
    before,
    after,
    prev: after,
    cur: order[l],
    nxt: undefined,
    done: [],
    wrote: undefined,
    range: [l, r],
  };
  rec.push({
    state: s,
    line: "find",
    message: `Το κομμάτι είναι ${order
      .slice(l, r + 1)
      .map((id) => valOf(s, id))
      .join(
        " → ",
      )}. before = ${valOf(s, before)}, after = ${valOf(s, after)}· ο prev ξεκινά από τον after, ώστε το κομμάτι να μείνει δεμένο με τη συνέχεια.`,
  });
  for (let i = l; i <= r; i++) {
    const cur = s.cur!;
    s = { ...s, nxt: nextOf(s, cur), wrote: undefined };
    rec.push({ state: s, line: "save", message: `next = cur.next (${valOf(s, s.nxt)}).` });
    s = { ...setNext(s, cur, s.prev ?? null), done: [...s.done, cur] };
    rec.count("writes");
    rec.push({
      state: s,
      line: "turn",
      message: `cur.next = prev: ο ${valOf(s, cur)} δείχνει στον ${valOf(s, s.prev)}.`,
    });
    s = { ...s, prev: cur, cur: s.nxt, wrote: undefined };
    rec.push({
      state: s,
      line: "advance",
      message: `prev = ${valOf(s, s.prev)}, cur = ${valOf(s, s.cur)}.`,
    });
  }
  if (before) s = setNext(s, before, s.prev ?? null);
  else s = { ...s, head: s.prev ?? null, wrote: { from: "head", to: s.prev ?? null } };
  s = { ...s, nxt: undefined };
  rec.count("writes");
  rec.push({
    state: s,
    line: "link",
    message: `${before ? `before.next = prev: ο ${valOf(s, before)} δείχνει στον ${valOf(s, s.prev)}` : `head = prev (${valOf(s, s.prev)})`}. Η λίστα: ${valuesFrom(s, s.head).join(" → ")}.`,
  });
  return { trace: rec.steps, after: s };
}

/**
 * A deque on a growing circular array (what ArrayDeque does), executed for real
 * and recorded. Every state carries both views of the same thing: the items in
 * order with a fixed position on the rail, and the ring buffer underneath.
 */
import { makeRing, type RingState } from "@/lib/algorithms/circular-buffer/ring";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface DItem {
  id: string;
  label: string;
  /** fixed place on the rail: addFirst goes one to the left of the front, addLast one to the right of the back */
  pos: number;
}
export type Side = "first" | "last";

export interface DequeState {
  /** front → back */
  items: DItem[];
  ring: RingState;
  /** an item that has arrived at one end and is not coupled yet */
  gate?: { side: Side; item: DItem };
  /** items that left from each end, in the order they left */
  outFirst: DItem[];
  outLast: DItem[];
  hot?: string;
  /** the hot item is being read, it has not left yet */
  reading?: boolean;
  side?: Side;
  result?: string;
  error?: string;
  grew?: { from: number; to: number };
  /** palindrome check */
  cmp?: { a: string; b: string; ok: boolean };
  verdict?: boolean;
  /** pairs already found equal by the palindrome check */
  matched?: number;
  /** first and last position ever used in this run: the rail's extent */
  view: { lo: number; hi: number };
}

export type DOp =
  | { kind: "add"; side: Side; label: string }
  | { kind: "remove"; side: Side }
  | { kind: "peek"; side: Side };

export interface DRun {
  trace: Trace<DequeState>;
  before: DequeState;
  after: DequeState;
}

export function makeDeque(
  labels: string[],
  cap: number,
  view?: { lo: number; hi: number },
): DequeState {
  const ring = makeRing(cap);
  labels.forEach((l, k) => {
    ring.data[k] = l;
    ring.writes[k] = 1;
  });
  return {
    items: labels.map((label, pos) => ({ id: `d${pos}-${label}`, label, pos })),
    ring: {
      ...ring,
      size: labels.length,
      tail: labels.length % cap,
      tailTurns: labels.length,
    },
    outFirst: [],
    outLast: [],
    view: view ?? { lo: 0, hi: Math.max(0, labels.length - 1) },
  };
}

const clear = {
  gate: undefined,
  hot: undefined,
  reading: undefined,
  side: undefined,
  result: undefined,
  error: undefined,
  grew: undefined,
  cmp: undefined,
  verdict: undefined,
} as const;
const ringClear = {
  hot: undefined,
  moved: undefined,
  wrapped: undefined,
  result: undefined,
  error: undefined,
} as const;

const NAME = {
  add: { first: "addFirst", last: "addLast" },
  remove: { first: "removeFirst", last: "removeLast" },
  peek: { first: "peekFirst", last: "peekLast" },
} as const;
const END = { first: "μπροστά", last: "πίσω" } as const;

/** The ring copied, in deque order, into one twice as long. */
function grow(r: RingState): RingState {
  const cap = r.cap * 2;
  const data: (string | null)[] = Array(cap).fill(null);
  for (let i = 0; i < r.size; i++) data[i] = r.data[(r.head + i) % r.cap];
  return {
    ...makeRing(cap),
    data,
    writes: data.map((v) => (v === null ? 0 : 1)),
    size: r.size,
    tail: r.size,
    tailTurns: r.size,
    out: r.out,
  };
}

/**
 * Lines: af-grow, af-head, af-write · al-grow, al-cell, al-write ·
 * rf-empty, rf-read, rf-head · rl-empty, rl-read, rl-size · kf-peek, kl-peek.
 * Counters: ops, copies.
 */
export function traceDeque(start: DequeState, ops: DOp[]): DRun {
  const rec = new TraceRecorder<DequeState>(["ops", "copies"]);
  let s: DequeState = { ...start, ...clear, ring: { ...start.ring, ...ringClear } };
  let seq = start.items.length + start.outFirst.length + start.outLast.length;
  const push = (line: string, message: string) => rec.push({ state: s, line, message });

  for (const op of ops) {
    rec.count("ops");
    const first = op.side === "first";
    const end = END[op.side];
    if (op.kind === "add") {
      const p = first ? "af" : "al";
      if (s.ring.size === s.ring.cap) {
        const from = s.ring.cap;
        rec.count("copies", s.ring.size);
        s = {
          ...s,
          ...clear,
          ring: grow(s.ring),
          grew: { from, to: from * 2 },
        };
        push(
          `${p}-grow`,
          `Ο πίνακας γέμισε (${from} από ${from}). Νέος ${from * 2} κελιών, και τα ${from} στοιχεία αντιγράφονται με τη σειρά του deque: ο head γυρίζει στο 0.`,
        );
      }
      const r = s.ring;
      const item: DItem = {
        id: `d${seq++}-${op.label}`,
        label: op.label,
        pos: s.items.length
          ? first
            ? s.items[0].pos - 1
            : s.items.at(-1)!.pos + 1
          : Math.round((s.view.lo + s.view.hi) / 2),
      };
      const cell = first ? (r.head - 1 + r.cap) % r.cap : (r.head + r.size) % r.cap;
      s = {
        ...s,
        ...clear,
        gate: { side: op.side, item },
        side: op.side,
        hot: item.id,
        ring: first
          ? {
              ...r,
              ...ringClear,
              head: cell,
              headTurns: r.headTurns - 1,
              moved: "head",
              wrapped: cell === r.cap - 1 ? "back" : undefined,
            }
          : { ...r, ...ringClear },
      };
      push(
        first ? "af-head" : "al-cell",
        first
          ? `addFirst(${op.label}): ο head κάνει ένα βήμα πίσω, (${r.head} − 1 + ${r.cap}) mod ${r.cap} = ${cell}.`
          : `addLast(${op.label}): το επόμενο ελεύθερο κελί είναι (${r.head} + ${r.size}) mod ${r.cap} = ${cell}.`,
      );
      const tail = first ? s.ring.tail : (cell + 1) % r.cap;
      s = {
        ...s,
        ...clear,
        items: first ? [item, ...s.items] : [...s.items, item],
        side: op.side,
        hot: item.id,
        ring: {
          ...s.ring,
          ...ringClear,
          data: r.data.map((v, k) => (k === cell ? op.label : v)),
          writes: r.writes.map((w, k) => (k === cell ? w + 1 : w)),
          size: r.size + 1,
          tail,
          tailTurns: r.tailTurns + (first ? 0 : 1),
          hot: { cell, how: "write" },
        },
      };
      push(
        `${p}-write`,
        `data[${cell}] = ${op.label}. Το ${op.label} είναι τώρα ${first ? "πρώτο" : "τελευταίο"}, και κανένα άλλο δεν μετακινήθηκε. size = ${s.ring.size}.`,
      );
      continue;
    }

    const x = first ? s.items[0] : s.items.at(-1);
    const r = s.ring;
    if (!x) {
      const name = NAME[op.kind][op.side];
      s = {
        ...s,
        ...clear,
        side: op.side,
        error: `${name}() σε άδειο deque`,
        ring: { ...r, ...ringClear, error: "άδειος: size = 0" },
      };
      push(
        first ? "rf-empty" : "rl-empty",
        `${name}(): το deque είναι άδειο, δεν υπάρχει κανένα στοιχείο ${end}. Σφάλμα.`,
      );
      continue;
    }
    const cell = first ? r.head : (r.head + r.size - 1) % r.cap;
    s = {
      ...s,
      ...clear,
      hot: x.id,
      reading: true,
      side: op.side,
      result: x.label,
      ring: { ...r, ...ringClear, hot: { cell, how: "read" } },
    };
    if (op.kind === "peek") {
      push(
        first ? "kf-peek" : "kl-peek",
        `${NAME.peek[op.side]}(): ${end} είναι το ${x.label}, στο κελί ${cell}. Δεν φεύγει.`,
      );
      continue;
    }
    push(
      first ? "rf-read" : "rl-read",
      first
        ? `removeFirst(): ο head είναι στο ${cell}. Διαβάζουμε το ${x.label}.`
        : `removeLast(): το τελευταίο είναι στο κελί (${r.head} + ${r.size} − 1) mod ${r.cap} = ${cell}. Διαβάζουμε το ${x.label}.`,
    );
    const head = first ? (r.head + 1) % r.cap : r.head;
    s = {
      ...s,
      ...clear,
      items: first ? s.items.slice(1) : s.items.slice(0, -1),
      outFirst: first ? [...s.outFirst, x] : s.outFirst,
      outLast: first ? s.outLast : [...s.outLast, x],
      hot: x.id,
      side: op.side,
      result: x.label,
      ring: {
        ...r,
        ...ringClear,
        head,
        headTurns: r.headTurns + (first ? 1 : 0),
        tail: first ? r.tail : cell,
        tailTurns: r.tailTurns - (first ? 0 : 1),
        size: r.size - 1,
        moved: first ? "head" : "tail",
        wrapped: first && head === 0 ? true : !first && cell === r.cap - 1 ? "back" : undefined,
        out: [...r.out, x.label],
      },
    };
    push(
      first ? "rf-head" : "rl-size",
      first
        ? `Ο head προχωρά στο ${head}. Βγήκε το ${x.label} από ${end}. size = ${s.ring.size}.`
        : `Μόνο το size μικραίνει, σε ${s.ring.size}. Βγήκε το ${x.label} από ${end}.`,
    );
  }
  return withView(rec.steps, { ...start, ...clear }, s);
}

/** All frames of a run share one rail, long enough for every position used. */
function withView(trace: Trace<DequeState>, before: DequeState, after: DequeState): DRun {
  let { lo, hi } = before.view;
  for (const { state } of trace)
    for (const x of [...state.items, ...(state.gate ? [state.gate.item] : [])]) {
      lo = Math.min(lo, x.pos);
      hi = Math.max(hi, x.pos);
    }
  const view = { lo, hi };
  return {
    trace: trace.map((t) => ({ ...t, state: { ...t.state, view } })),
    before: { ...before, view },
    after: { ...after, view },
  };
}

/**
 * Is the word a palindrome? Its letters go into a deque, then one comes off
 * each end and the two are compared.
 * Lines: pl-fill, pl-loop, pl-front, pl-back, pl-cmp, pl-yes. Counter: pairs.
 */
export function tracePalindrome(word: string): DRun & { verdict: boolean } {
  const rec = new TraceRecorder<DequeState>(["pairs"]);
  const letters = [...word];
  const before = makeDeque(letters, Math.max(6, letters.length));
  let s = before;
  rec.push({
    state: s,
    line: "pl-fill",
    message: `Τα ${letters.length} γράμματα μπήκαν με addLast, με τη σειρά.`,
  });
  // the palindrome scene only needs the rail, so the ring keeps its first state
  while (s.items.length > 1) {
    const a = s.items[0];
    const b = s.items.at(-1)!;
    s = {
      ...s,
      ...clear,
      items: s.items.slice(1),
      outFirst: [...s.outFirst, a],
      hot: a.id,
      side: "first",
      result: a.label,
    };
    rec.push({ state: s, line: "pl-front", message: `Από μπροστά βγαίνει το ${a.label}.` });
    s = {
      ...s,
      ...clear,
      items: s.items.slice(0, -1),
      outLast: [...s.outLast, b],
      hot: b.id,
      side: "last",
      result: b.label,
    };
    rec.push({ state: s, line: "pl-back", message: `Από πίσω βγαίνει το ${b.label}.` });
    const ok = a.label === b.label;
    rec.count("pairs");
    s = {
      ...s,
      ...clear,
      cmp: { a: a.label, b: b.label, ok },
      ...(ok ? {} : { verdict: false }),
    };
    if (ok) s = { ...s, matched: (s.matched ?? 0) + 1 };
    rec.push({
      state: s,
      line: "pl-cmp",
      message: ok
        ? `${a.label} = ${b.label}: ταιριάζουν. Έμειναν ${s.items.length}.`
        : `${a.label} ≠ ${b.label}: δεν είναι παλίνδρομο. Αποτέλεσμα: false, χωρίς να δούμε τα υπόλοιπα.`,
    });
    if (!ok) return { trace: rec.steps, before, after: s, verdict: false };
  }
  s = { ...s, ...clear, verdict: true };
  rec.push({
    state: s,
    line: "pl-yes",
    message:
      s.items.length === 1
        ? `Έμεινε ένα γράμμα, το ${s.items[0].label}. Δεν έχει με ποιο να διαφωνήσει: true.`
        : "Δεν έμεινε κανένα γράμμα, όλα ταίριαξαν: true.",
  });
  return { trace: rec.steps, before, after: s, verdict: true };
}

/** Reference model for tests. */
export function modelDeque(start: string[], ops: DOp[]) {
  const d = [...start];
  const results: (string | null)[] = [];
  for (const op of ops) {
    const f = op.side === "first";
    if (op.kind === "add") {
      if (f) d.unshift(op.label);
      else d.push(op.label);
    } else if (op.kind === "peek") results.push((f ? d[0] : d.at(-1)) ?? null);
    else results.push((f ? d.shift() : d.pop()) ?? null);
  }
  return { deque: d, results };
}

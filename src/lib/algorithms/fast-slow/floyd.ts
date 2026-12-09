/**
 * Fast & slow pointers (Floyd), executed for real and recorded. A singly
 * linked list whose last node may point back into the list; two cursors walk
 * it, slow one hop per round and fast two. Each round is one trace step, so
 * the scene can show where both stand and which pointers each one followed.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface FNode {
  id: string;
  v: number;
  next: string | null;
}

export interface Round {
  k: number;
  slow: number;
  /** null: fast fell off the end */
  fast: number | null;
  /** inside the loop: hops fast still needs to reach slow */
  gap: number | null;
}

export type Phase = "middle" | "cycle" | "entry";

export interface FSState {
  nodes: FNode[];
  head: string | null;
  slow: string | null;
  /** null: fast ran off the end of the list */
  fast: string | null;
  slowHops: number;
  fastHops: number;
  /** nodes whose `next` each cursor followed in the last round */
  slowTrail: string[];
  fastTrail: string[];
  rounds: Round[];
  phase: Phase;
  /** where the two cursors met */
  met?: string;
  /** first node of the loop, once found */
  entry?: string;
  /** the walk is over (fast hit the end, or the answer is known) */
  ended?: boolean;
}

export interface FSRun {
  trace: Trace<FSState>;
  after: FSState;
}

/** A list of `values`; the last node points to index `loopTo` (or to null). */
export function makeList(values: number[], loopTo: number | null = null): FSState {
  const ids = values.map((v) => `n${v}`);
  return {
    nodes: values.map((v, i) => ({
      id: ids[i],
      v,
      next: ids[i + 1] ?? (loopTo !== null && i === values.length - 1 ? ids[loopTo] : null),
    })),
    head: ids[0] ?? null,
    slow: ids[0] ?? null,
    fast: ids[0] ?? null,
    slowHops: 0,
    fastHops: 0,
    slowTrail: [],
    fastTrail: [],
    rounds: [],
    phase: "middle",
  };
}

const nextOf = (s: Pick<FSState, "nodes">) => {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  return (id: string | null) => (id ? (byId.get(id)?.next ?? null) : null);
};

export const valueOf = (s: Pick<FSState, "nodes">, id: string | null) =>
  id ? s.nodes.find((n) => n.id === id)!.v : null;

/** Reachable ids from head, each once, in walking order. */
export function walkOrder(s: Pick<FSState, "nodes" | "head">): string[] {
  const next = nextOf(s);
  const out: string[] = [];
  const seen = new Set<string>();
  for (let id = s.head; id && !seen.has(id); id = next(id)) {
    seen.add(id);
    out.push(id);
  }
  return out;
}

/**
 * Shape of the list: mu = nodes before the loop, lambda = nodes in the loop
 * (0 when the list ends in null), entry = first node of the loop.
 */
export function shape(s: Pick<FSState, "nodes" | "head">) {
  const order = walkOrder(s);
  const last = order.at(-1);
  const back = last ? nextOf(s)(last) : null;
  if (!back) return { mu: order.length, lambda: 0, entry: null as string | null, order };
  const mu = order.indexOf(back);
  return { mu, lambda: order.length - mu, entry: back, order };
}

/** Hops fast still needs to reach slow, when both are inside the loop. */
export function gapOf(s: FSState, fast: string | null, slow: string | null): number | null {
  const { mu, lambda, order } = shape(s);
  if (!lambda || !fast || !slow) return null;
  const loop = order.slice(mu);
  const a = loop.indexOf(fast);
  const b = loop.indexOf(slow);
  if (a < 0 || b < 0) return null;
  return (b - a + lambda) % lambda;
}

const v = (s: FSState, id: string | null) => (id ? String(valueOf(s, id)) : "null");
const nodesWord = (k: number) => (k === 1 ? "κόμβο" : "κόμβους");

/** Middle of a list without a loop: slow ends on the middle (the second one for even length). */
export function traceMiddle(list: FSState): FSRun {
  const next = nextOf(list);
  const rec = new TraceRecorder<FSState>(["rounds"]);
  let s: FSState = {
    ...list,
    slow: list.head,
    fast: list.head,
    slowHops: 0,
    fastHops: 0,
    slowTrail: [],
    fastTrail: [],
    rounds: [],
    phase: "middle",
    met: undefined,
    entry: undefined,
    ended: false,
  };
  rec.push({
    state: s,
    line: "start",
    message: `Ο slow και ο fast ξεκινούν από το head (${v(s, s.head)}).`,
  });
  const limit = list.nodes.length + 1;
  while (s.fast && next(s.fast) && s.rounds.length < limit) {
    const slow = next(s.slow);
    const mid = next(s.fast);
    const fast = next(mid);
    rec.count("rounds");
    const k = s.rounds.length + 1;
    s = {
      ...s,
      slowTrail: [s.slow!],
      fastTrail: [s.fast, mid!],
      slow,
      fast,
      slowHops: s.slowHops + 1,
      fastHops: s.fastHops + 2,
      rounds: [...s.rounds, { k, slow: valueOf(s, slow)!, fast: valueOf(s, fast), gap: null }],
    };
    rec.push({
      state: s,
      line: "hop",
      message: `Γύρος ${k}: ο slow πάει στο ${v(s, slow)} (1 άλμα) και ο fast ${
        fast ? `στο ${v(s, fast)}` : "πέφτει στο null"
      } (2 άλματα).`,
    });
  }
  s = { ...s, slowTrail: [], fastTrail: [], ended: true };
  const n = walkOrder(s).length;
  rec.push({
    state: s,
    line: "done",
    message:
      n === 1
        ? `Ένας μόνο κόμβος: ο ίδιος είναι το μέσο (${v(s, s.slow)}).`
        : s.fast === null
          ? `Ο fast βγήκε στο null. Με ${n} κόμβους υπάρχουν δύο μεσαίοι, και ο slow στέκεται στον δεύτερο: ${v(s, s.slow)}.`
          : `Ο fast είναι στον τελευταίο κόμβο και δεν έχει δύο άλματα να κάνει. Ο slow στέκεται στο μέσο: ${v(s, s.slow)}.`,
  });
  return { trace: rec.steps, after: s };
}

/** Floyd's loop check: the cursors meet only if the list bends back on itself. */
export function traceCycle(list: FSState): FSRun {
  const next = nextOf(list);
  const rec = new TraceRecorder<FSState>(["rounds"]);
  let s: FSState = {
    ...list,
    slow: list.head,
    fast: list.head,
    slowHops: 0,
    fastHops: 0,
    slowTrail: [],
    fastTrail: [],
    rounds: [],
    phase: "cycle",
    met: undefined,
    entry: undefined,
    ended: false,
  };
  rec.push({
    state: s,
    line: "start",
    message: `Πάλι και οι δύο από το head (${v(s, s.head)}).`,
  });
  while (s.fast && next(s.fast)) {
    const slow = next(s.slow);
    const mid = next(s.fast);
    const fast = next(mid);
    rec.count("rounds");
    const k = s.rounds.length + 1;
    const gap = gapOf(s, fast, slow);
    s = {
      ...s,
      slowTrail: [s.slow!],
      fastTrail: [s.fast, mid!],
      slow,
      fast,
      slowHops: s.slowHops + 1,
      fastHops: s.fastHops + 2,
      rounds: [...s.rounds, { k, slow: valueOf(s, slow)!, fast: valueOf(s, fast), gap }],
    };
    if (slow === fast) {
      s = { ...s, met: slow!, ended: true };
      rec.push({
        state: s,
        line: "meet",
        message: `Γύρος ${k}: ο slow πάει στο ${v(s, slow)} και ο fast επίσης στο ${v(s, fast)}. Στον ίδιο κόμβο: η λίστα έχει κύκλο.`,
      });
      return { trace: rec.steps, after: s };
    }
    rec.push({
      state: s,
      line: "hop",
      message: `Γύρος ${k}: ο slow πάει στο ${v(s, slow)} και ο fast ${
        fast ? `στο ${v(s, fast)}` : "πέφτει στο null"
      }.${gap !== null ? ` Μέσα στον κύκλο ο fast είναι ${gap} ${nodesWord(gap)} πίσω από τον slow.` : ""}`,
    });
  }
  s = { ...s, slowTrail: [], fastTrail: [], ended: true };
  rec.push({
    state: s,
    line: "none",
    message: `Ο fast έφτασε στο τέλος (${s.fast ? `στον ${v(s, s.fast)}, χωρίς επόμενο` : "null"}): η λίστα δεν έχει κύκλο.`,
  });
  return { trace: rec.steps, after: s };
}

/**
 * Second phase: slow goes back to the head, fast stays where they met, and
 * both take one hop per round. They meet again at the first node of the loop,
 * after exactly mu hops.
 */
export function traceEntry(meet: FSState): FSRun {
  if (!meet.met) throw new Error("traceEntry needs the state where the cursors met");
  const next = nextOf(meet);
  const rec = new TraceRecorder<FSState>(["hops"]);
  let s: FSState = {
    ...meet,
    slow: meet.head,
    fast: meet.met,
    slowHops: 0,
    fastHops: 0,
    slowTrail: [],
    fastTrail: [],
    rounds: [],
    phase: "entry",
    entry: undefined,
    ended: false,
  };
  rec.push({
    state: s,
    line: "reset",
    message: `Ο slow ξαναγυρίζει στο head (${v(s, s.head)}). Ο fast μένει στο σημείο συνάντησης (${v(s, s.met!)}) και από εδώ και πέρα κάνει κι αυτός ένα άλμα τη φορά.`,
  });
  while (s.slow !== s.fast) {
    const slow = next(s.slow);
    const fast = next(s.fast);
    rec.count("hops");
    const k = s.rounds.length + 1;
    s = {
      ...s,
      slowTrail: [s.slow!],
      fastTrail: [s.fast!],
      slow,
      fast,
      slowHops: s.slowHops + 1,
      fastHops: s.fastHops + 1,
      rounds: [...s.rounds, { k, slow: valueOf(s, slow)!, fast: valueOf(s, fast), gap: null }],
    };
    rec.push({
      state: s,
      line: "hop",
      message: `Άλμα ${k}: ο slow πάει στο ${v(s, slow)} και ο fast στο ${v(s, fast)}.`,
    });
  }
  const hops = s.rounds.length;
  s = { ...s, slowTrail: [], fastTrail: [], entry: s.slow!, ended: true };
  rec.push({
    state: s,
    line: "found",
    message:
      hops === 0
        ? `Ο slow και ο fast είναι ήδη μαζί στο head (${v(s, s.slow)}): ο κύκλος ξεκινά από τον πρώτο κόμβο.`
        : `Συναντήθηκαν στο ${v(s, s.slow)}: εκεί αρχίζει ο κύκλος. ${hops} ${hops === 1 ? "άλμα" : "άλματα"}, όσοι και οι κόμβοι πριν από τον κύκλο.`,
  });
  return { trace: rec.steps, after: s };
}

/** Reference answers for tests: brute force with a visited set. */
export function bruteForce(s: FSState) {
  const order = walkOrder(s);
  const { mu, lambda, entry } = shape(s);
  return {
    middle: lambda ? null : order[Math.floor(order.length / 2)],
    hasCycle: lambda > 0,
    entry,
    mu,
    lambda,
  };
}

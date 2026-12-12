/**
 * A queue on a fixed array whose end is joined to its beginning, executed for
 * real and recorded. Items never move: head and tail do. A cell that was read
 * keeps its old value until something is written over it, as a real array does.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface RingState {
  cap: number;
  /** what is physically in each cell; null = never written */
  data: (string | null)[];
  /** how many times each cell was written (a new value is a new cube) */
  writes: number[];
  head: number;
  tail: number;
  size: number;
  /** total advances of each index: the hands of the clock only ever turn forward */
  headTurns: number;
  tailTurns: number;
  /** cell touched in this step, and how */
  hot?: { cell: number; how: "write" | "read" };
  /** index advanced in this step */
  moved?: "head" | "tail";
  /** the advance went from the last cell to cell 0 ("back": from cell 0 to the last one) */
  wrapped?: boolean | "back";
  result?: string;
  /** value destroyed by an overwrite */
  lost?: string;
  error?: string;
  /** everything dequeued so far */
  out: string[];
}

export type RingOp =
  /** `put` overwrites the oldest item when full; `enqueue` refuses */
  { kind: "enqueue" | "put"; label: string } | { kind: "dequeue" };

export interface RingRun {
  trace: Trace<RingState>;
  before: RingState;
  after: RingState;
}

export const makeRing = (cap: number): RingState => ({
  cap,
  data: Array(cap).fill(null),
  writes: Array(cap).fill(0),
  head: 0,
  tail: 0,
  size: 0,
  headTurns: 0,
  tailTurns: 0,
  out: [],
});

/** Cells of the live items, oldest first: (head + i) mod cap. */
export const liveCells = (s: RingState) =>
  Array.from({ length: s.size }, (_, i) => (s.head + i) % s.cap);
export const liveValues = (s: RingState) => liveCells(s).map((c) => s.data[c]!);

const clear = {
  hot: undefined,
  moved: undefined,
  wrapped: undefined,
  result: undefined,
  lost: undefined,
  error: undefined,
} as const;

/**
 * Lines: en-full, en-write, en-tail · dq-empty, dq-read, dq-head ·
 * pt-write, pt-tail, pt-head. Counters: ops, writes (cells written), moves (always 0).
 */
export function traceRing(start: RingState, ops: RingOp[]): RingRun {
  const rec = new TraceRecorder<RingState>(["ops", "writes"]);
  let s: RingState = { ...start, ...clear };
  const before = s;
  const next = (i: number) => (i + 1) % s.cap;
  const sum = (i: number) =>
    `(${i} + 1) mod ${s.cap} = ${next(i)}${next(i) === 0 ? ". Πίσω στην αρχή" : ""}`;

  const write = (label: string) => {
    const cell = s.tail;
    const lost = s.size === s.cap ? s.data[cell]! : undefined;
    s = {
      ...s,
      ...clear,
      data: s.data.map((v, k) => (k === cell ? label : v)),
      writes: s.writes.map((w, k) => (k === cell ? w + 1 : w)),
      hot: { cell, how: "write" },
      lost,
    };
    rec.count("writes");
    return { cell, lost };
  };

  for (const op of ops) {
    rec.count("ops");
    if (op.kind === "dequeue") {
      if (s.size === 0) {
        s = { ...s, ...clear, error: "άδειος: size = 0" };
        rec.push({
          state: s,
          line: "dq-empty",
          message: "dequeue(): size = 0, δεν υπάρχει τίποτα να βγει. Σφάλμα.",
        });
        continue;
      }
      const cell = s.head;
      const x = s.data[cell]!;
      s = { ...s, ...clear, hot: { cell, how: "read" }, result: x };
      rec.push({
        state: s,
        line: "dq-read",
        message: `dequeue(): ο head είναι στο ${cell}. Διαβάζουμε data[${cell}] = ${x}.`,
      });
      const calc = sum(cell);
      s = {
        ...s,
        ...clear,
        head: next(cell),
        headTurns: s.headTurns + 1,
        size: s.size - 1,
        moved: "head",
        wrapped: next(cell) === 0,
        result: x,
        out: [...s.out, x],
      };
      rec.push({
        state: s,
        line: "dq-head",
        message: `head = ${calc}. Το κελί ${cell} είναι πάλι ελεύθερο. size = ${s.size}.`,
      });
      continue;
    }
    const full = s.size === s.cap;
    if (op.kind === "enqueue") {
      if (full) {
        s = { ...s, ...clear, error: `γεμάτος: size = ${s.cap}` };
        rec.push({
          state: s,
          line: "en-full",
          message: `enqueue(${op.label}): size = ${s.cap}, όσο και η χωρητικότητα. Δεν χωρά, σφάλμα.`,
        });
        continue;
      }
      const { cell } = write(op.label);
      rec.push({
        state: s,
        line: "en-write",
        message: `enqueue(${op.label}): ο tail είναι στο ${cell}. Γράφουμε data[${cell}] = ${op.label}.`,
      });
      const calc = sum(cell);
      s = {
        ...s,
        ...clear,
        tail: next(cell),
        tailTurns: s.tailTurns + 1,
        size: s.size + 1,
        moved: "tail",
        wrapped: next(cell) === 0,
      };
      rec.push({ state: s, line: "en-tail", message: `tail = ${calc}. size = ${s.size}.` });
    } else {
      const { cell, lost } = write(op.label);
      rec.push({
        state: s,
        line: "pt-write",
        message: full
          ? `put(${op.label}): ο buffer είναι γεμάτος, άρα ο tail δείχνει στο παλιότερο, το ${lost}. Γράφουμε από πάνω του.`
          : `put(${op.label}): υπάρχει χώρος. Γράφουμε data[${cell}] = ${op.label}.`,
      });
      const calc = sum(cell);
      s = {
        ...s,
        ...clear,
        tail: next(cell),
        tailTurns: s.tailTurns + 1,
        size: full ? s.size : s.size + 1,
        moved: "tail",
        wrapped: next(cell) === 0,
        lost,
      };
      rec.push({
        state: s,
        line: "pt-tail",
        message: `tail = ${calc}.${full ? " Ο head δείχνει ακόμη στο κελί που μόλις χάθηκε." : ` size = ${s.size}.`}`,
      });
      if (full) {
        s = {
          ...s,
          ...clear,
          head: s.tail,
          headTurns: s.headTurns + 1,
          moved: "head",
          wrapped: s.tail === 0,
          lost,
        };
        rec.push({
          state: s,
          line: "pt-head",
          message: `head = tail = ${s.tail}: το παλιότερο είναι τώρα το ${s.data[s.head]}. Το ${lost} χάθηκε, το size μένει ${s.size}.`,
        });
      }
    }
  }
  return { trace: rec.steps, before, after: s };
}

/** Reference model for tests. */
export function modelRing(cap: number, ops: RingOp[]) {
  const q: string[] = [];
  const out: string[] = [];
  let errors = 0;
  for (const op of ops) {
    if (op.kind === "dequeue") {
      const x = q.shift();
      if (x === undefined) errors++;
      else out.push(x);
    } else if (q.length < cap) q.push(op.label);
    else if (op.kind === "put") {
      q.shift();
      q.push(op.label);
    } else errors++;
  }
  return { queue: q, out, errors };
}

/**
 * Two queues, executed for real and recorded.
 *
 * `traceQueue` is a linked queue with front and rear pointers: an item that
 * has joined never moves, only pointers are written. `traceArrayDequeue` is
 * the naive one: an array whose front is always slot 0, so every dequeue
 * shifts everybody else one place.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface QItem {
  id: string;
  label: string;
  /** column on the shelf it stands on: arrival number (linked), slot (array), or order of leaving (output) */
  col: number;
}

export interface QState {
  kind: "linked" | "array";
  /** front → rear */
  items: QItem[];
  /** ids the two pointers hold; null = null pointer */
  front: string | null;
  rear: string | null;
  /** next arrivals, in order */
  input: QItem[];
  /** items that left, in the order they left */
  output: QItem[];
  /** columns of the queue's shelf */
  cells: number;
  hot?: string;
  peeked?: boolean;
  /** `next` pointer written in this step, from → to */
  linked?: [string, string];
  /** pointer (front / rear) written in this step */
  wrote?: "front" | "rear";
  result?: string;
  error?: string;
}

export type QOp = { kind: "enqueue"; label: string } | { kind: "dequeue" } | { kind: "peek" };

export interface QRun {
  trace: Trace<QState>;
  before: QState;
  after: QState;
}

export function makeQueue(
  labels: string[],
  waiting: string[] = [],
  kind: QState["kind"] = "linked",
): QState {
  const items = labels.map((label, col) => ({ id: `q${col}-${label}`, label, col }));
  const input = waiting.map((label, k) => {
    const col = labels.length + k;
    return { id: `q${col}-${label}`, label, col };
  });
  return {
    kind,
    items,
    front: items[0]?.id ?? null,
    rear: items.at(-1)?.id ?? null,
    input,
    output: [],
    cells: Math.max(5, labels.length + waiting.length),
  };
}

const clear = {
  hot: undefined,
  peeked: undefined,
  linked: undefined,
  wrote: undefined,
  result: undefined,
  error: undefined,
} as const;

/**
 * Runs a script on the linked queue.
 * Lines: en-link, en-first, en-rear, pk-peek, pk-empty, dq-empty, dq-take, dq-front, dq-clear.
 * Counters: ops, writes (next / front / rear pointer writes).
 */
export function traceQueue(start: QState, ops: QOp[]): QRun {
  const rec = new TraceRecorder<QState>(["ops", "writes"]);
  // arrivals still to come, taken from the tray first and from the script after that
  const arrived = start.items.length + start.output.length;
  const pending = ops.filter((o) => o.kind === "enqueue").map((o) => o.label);
  const input =
    start.input.length > 0
      ? start.input
      : pending.map((label, k) => ({ id: `q${arrived + k}-${label}`, label, col: arrived + k }));
  let s: QState = {
    ...start,
    ...clear,
    input,
    cells: Math.max(start.cells, arrived + input.length),
  };
  const before = s;

  for (const op of ops) {
    rec.count("ops");
    if (op.kind === "enqueue") {
      const x = s.input[0];
      if (!x || x.label !== op.label) throw new Error(`enqueue(${op.label}): not next in the tray`);
      const old = s.rear;
      const rest = s.input.slice(1);
      rec.count("writes");
      if (old === null) {
        s = { ...s, ...clear, items: [x], input: rest, front: x.id, hot: x.id, wrote: "front" };
        rec.push({
          state: s,
          line: "en-first",
          message: `enqueue(${x.label}): η ουρά ήταν άδεια, άρα ο front δείχνει στο ${x.label}.`,
        });
      } else {
        const last = s.items.at(-1)!;
        s = { ...s, ...clear, items: [...s.items, x], input: rest, hot: x.id, linked: [old, x.id] };
        rec.push({
          state: s,
          line: "en-link",
          message: `enqueue(${x.label}): ο τελευταίος, το ${last.label}, δείχνει τώρα στο ${x.label}. Κανείς άλλος δεν άλλαξε.`,
        });
      }
      s = { ...s, ...clear, rear: x.id, hot: x.id, wrote: "rear" };
      rec.count("writes");
      rec.push({
        state: s,
        line: "en-rear",
        message: `Ο rear δείχνει στο ${x.label}. Περιμένουν ${s.items.length}.`,
      });
    } else if (op.kind === "peek") {
      const f = s.items[0];
      s = f
        ? { ...s, ...clear, hot: f.id, peeked: true, result: f.label }
        : { ...s, ...clear, error: "peek() σε άδεια ουρά" };
      rec.push({
        state: s,
        line: f ? "pk-peek" : "pk-empty",
        message: f
          ? `peek(): πρώτο στη σειρά είναι το ${f.label}. Δεν φεύγει, η ουρά μένει ίδια.`
          : "peek() σε άδεια ουρά: δεν υπάρχει πρώτος. Σφάλμα.",
      });
    } else {
      const f = s.items[0];
      if (!f) {
        s = { ...s, ...clear, error: "dequeue() σε άδεια ουρά" };
        rec.push({
          state: s,
          line: "dq-empty",
          message:
            "dequeue() σε άδεια ουρά: ο front είναι null, δεν υπάρχει κανείς να φύγει. Σφάλμα.",
        });
        continue;
      }
      s = { ...s, ...clear, hot: f.id, peeked: true, result: f.label };
      rec.push({
        state: s,
        line: "dq-take",
        message: `dequeue(): ο front δείχνει στο ${f.label}, που περιμένει περισσότερο απ' όλους. Κρατάμε την τιμή του.`,
      });
      const items = s.items.slice(1);
      s = {
        ...s,
        ...clear,
        items,
        front: items[0]?.id ?? null,
        output: [...s.output, { ...f, col: s.output.length }],
        hot: f.id,
        wrote: "front",
        result: f.label,
      };
      rec.count("writes");
      rec.push({
        state: s,
        line: "dq-front",
        message: items.length
          ? `Ο front προχωρά στο ${items[0].label}. Το ${f.label} βγήκε, και κανείς από όσους περιμένουν δεν κουνήθηκε.`
          : `Ο front γίνεται null: το ${f.label} ήταν το τελευταίο.`,
      });
      if (items.length === 0) {
        s = { ...s, rear: null, wrote: "rear" };
        rec.count("writes");
        rec.push({
          state: s,
          line: "dq-clear",
          message:
            "Η ουρά άδειασε, άρα και ο rear πρέπει να γίνει null. Αλλιώς θα έδειχνε σε κάποιον που έφυγε.",
        });
      }
    }
  }
  return { trace: rec.steps, before, after: s };
}

/**
 * `times` dequeues on an array whose front is slot 0.
 * Lines: ar-empty, ar-take, ar-shift, ar-size. Counters: ops, moves.
 */
export function traceArrayDequeue(labels: string[], times = 1): QRun {
  const rec = new TraceRecorder<QState>(["ops", "moves"]);
  let s = makeQueue(labels, [], "array");
  const before = s;
  for (let k = 0; k < times; k++) {
    rec.count("ops");
    const f = s.items[0];
    if (!f) {
      s = { ...s, ...clear, error: "dequeue() σε άδεια ουρά" };
      rec.push({ state: s, line: "ar-empty", message: "Ο πίνακας είναι άδειος. Σφάλμα." });
      break;
    }
    s = {
      ...s,
      ...clear,
      items: s.items.slice(1),
      output: [...s.output, { ...f, col: s.output.length }],
      hot: f.id,
      result: f.label,
    };
    rec.push({
      state: s,
      line: "ar-take",
      message: `Φεύγει το ${f.label} από τη θέση [0]. Τώρα η [0] είναι κενή, αλλά ο πρώτος πρέπει να είναι πάντα εκεί.`,
    });
    for (let i = 0; i < s.items.length; i++) {
      const x = s.items[i];
      const items = s.items.map((y, j) => (j === i ? { ...y, col: i } : y));
      s = { ...s, ...clear, items, hot: x.id, result: f.label };
      rec.count("moves");
      rec.push({
        state: s,
        line: "ar-shift",
        message: `Το ${x.label} μετακινείται από τη θέση [${i + 1}] στην [${i}].`,
      });
    }
    s = {
      ...s,
      ...clear,
      front: s.items[0]?.id ?? null,
      rear: s.items.at(-1)?.id ?? null,
      result: f.label,
    };
    rec.push({
      state: s,
      line: "ar-size",
      message: `Για να φύγει ένας, μετακινήθηκαν ${s.items.length}. Με n στην ουρά: n − 1 μετακινήσεις σε κάθε dequeue.`,
    });
  }
  return { trace: rec.steps, before, after: s };
}

/** A script on an array whose front is slot 0: how many items get shifted. */
export function arrayMoves(ops: QOp[], start: string[] = []): number {
  const data = [...start];
  let moves = 0;
  for (const op of ops) {
    if (op.kind === "enqueue") data.push(op.label);
    else if (op.kind === "dequeue" && data.length > 0) {
      for (let i = 1; i < data.length; i++) {
        data[i - 1] = data[i];
        moves++;
      }
      data.length--;
    }
  }
  return moves;
}

/** Reference model for tests. */
export function modelQueue(start: string[], ops: QOp[]) {
  const q = [...start];
  const results: (string | null)[] = [];
  const left: string[] = [];
  for (const op of ops) {
    if (op.kind === "enqueue") q.push(op.label);
    else if (op.kind === "peek") results.push(q[0] ?? null);
    else {
      const x = q.shift();
      results.push(x ?? null);
      if (x !== undefined) left.push(x);
    }
  }
  return { queue: q, results, left };
}

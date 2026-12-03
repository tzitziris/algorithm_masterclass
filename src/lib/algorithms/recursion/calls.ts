/**
 * Call-stack machine for the Recursion lesson. Each function is executed for
 * real and every call, base case, return and multiplication is recorded as a
 * micro-step with a snapshot of the call stack (and, for Fibonacci, of the
 * call tree). The visual lesson only replays these traces.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

/** How many frames the drawn stack has room for. */
export const CAPACITY = 6;

export type FnName = "fact" | "factBroken" | "factLoop" | "fib";

export interface Frame {
  fn: FnName;
  arg: number;
  status: "running" | "waiting" | "returning";
  /** call this frame is waiting for, e.g. "fact(2)" */
  waitingFor?: string;
  /** value being returned */
  ret?: number;
  /** short note, e.g. "3 × 2 = 6" */
  note?: string;
  /** local variables (loop version) */
  locals?: Record<string, number>;
}

export interface CallNode {
  id: number;
  k: number;
  parent: number | null;
  depth: number;
}

export interface TreeState {
  nodes: CallNode[];
  /** node id → returned value */
  done: Record<number, number>;
  /** ids from the root to the running call (= the call stack) */
  path: number[];
  /** calls answered from the memo table (memoised version only) */
  memoHits?: number[];
}

export interface StackState {
  frames: Frame[];
  capacity: number;
  overflow?: boolean;
  result?: number;
  tree?: TreeState;
}

const label = (fn: FnName, k: number) => `${fn === "factBroken" ? "fact" : fn}(${k})`;
export const frameLabel = (f: Frame) => label(f.fn, f.arg);

function snapshot(frames: Frame[], extra: Partial<StackState> = {}): StackState {
  return {
    frames: frames.map((f) => ({ ...f, locals: f.locals && { ...f.locals } })),
    capacity: CAPACITY,
    ...extra,
  };
}

export function factorial(n: number): number {
  let acc = 1;
  for (let i = 2; i <= n; i++) acc *= i;
  return acc;
}

export function fibonacci(n: number): number {
  let a = 0;
  let b = 1;
  for (let i = 0; i < n; i++) [a, b] = [b, a + b];
  return a;
}

/** Calls made by naive recursive fib(n): 2·fib(n+1) − 1. */
export function fibCalls(n: number): number {
  return 2 * fibonacci(n + 1) - 1;
}

export type FactMilestone = "first" | "piled" | "base" | "firstReturn" | "unwound" | "result";

export interface FactTrace {
  trace: Trace<StackState>;
  /** index of the trace step reached at each milestone */
  at: Record<FactMilestone, number>;
}

/** Recursive factorial with base case `n <= 1`. */
export function traceFactorial(n: number): FactTrace {
  const r = new TraceRecorder<StackState>(["calls", "returns", "maxDepth"]);
  const frames: Frame[] = [];
  const at = {} as Record<FactMilestone, number>;
  const mark = (m: FactMilestone) => (at[m] = r.steps.length - 1);
  const depth = () => (r.counters.maxDepth = Math.max(r.counters.maxDepth, frames.length));

  const call = (k: number): number => {
    frames.forEach((f) => (f.status = "waiting"));
    frames.push({ fn: "fact", arg: k, status: "running" });
    r.count("calls");
    depth();
    r.push({
      state: snapshot(frames),
      line: "enter",
      message: `Κλήση \`fact(${k})\`: νέο frame στην κορυφή της στοίβας.`,
      vars: { n: k },
    });
    if (k === n) mark("first");
    const me = frames[frames.length - 1];
    if (k <= 1) {
      me.status = "returning";
      me.ret = 1;
      me.note = "βάση: επιστρέφει 1";
      r.push({
        state: snapshot(frames),
        line: "base",
        message: `\`fact(${k})\`: n ≤ 1, άρα **base case**. Απαντά αμέσως 1, χωρίς νέα κλήση.`,
        why: "Η βάση είναι το σημείο όπου η στοίβα σταματά να μεγαλώνει.",
        vars: { n: k },
      });
      mark("base");
      frames.pop();
      r.count("returns");
      return 1;
    }
    me.status = "waiting";
    me.waitingFor = `fact(${k - 1})`;
    r.push({
      state: snapshot(frames),
      line: "call",
      message: `\`fact(${k})\` δεν μπορεί να τελειώσει χωρίς το \`fact(${k - 1})\`: το καλεί και **περιμένει**.`,
      why: "Ακόμη δεν έχει γίνει κανένας πολλαπλασιασμός: η στοίβα θυμάται μόνο ποιος περιμένει ποιον.",
      vars: { n: k },
    });
    if (k === 2 || (n === 2 && k === n)) mark("piled");
    const v = call(k - 1);
    me.status = "returning";
    me.waitingFor = undefined;
    me.ret = k * v;
    me.note = `${k} × ${v} = ${k * v}`;
    frames.forEach((f, i) => (f.status = i === frames.length - 1 ? "returning" : "waiting"));
    r.push({
      state: snapshot(frames, k === n ? { result: k * v } : {}),
      line: "mul",
      message: `Το \`fact(${k - 1})\` επέστρεψε ${v}. Τώρα το \`fact(${k})\` κάνει τη δική του μικρή δουλειά: ${k} × ${v} = **${k * v}**.`,
      why: k === 2 ? "Οι απαντήσεις γυρίζουν με την αντίστροφη σειρά από τις κλήσεις." : undefined,
      vars: { n: k, [`fact(${k - 1})`]: v },
    });
    if (k === 2) mark("firstReturn");
    if (k === n - 1) mark("unwound");
    if (k === n) mark("result");
    frames.pop();
    r.count("returns");
    if (frames.length) frames[frames.length - 1].status = "running";
    return k * v;
  };

  call(n);
  // degenerate inputs: make every milestone defined and monotone
  const order: FactMilestone[] = ["first", "piled", "base", "firstReturn", "unwound", "result"];
  let prev = 0;
  for (const m of order) {
    if (at[m] === undefined || at[m] < prev)
      at[m] = m === "result" ? r.steps.length - 1 : Math.max(prev, at[m] ?? prev);
    prev = at[m];
  }
  return { trace: r.steps, at };
}

/** Factorial without a base case: calls never stop until the stack overflows. */
export function traceBroken(n: number, capacity = CAPACITY): Trace<StackState> {
  const r = new TraceRecorder<StackState>(["calls", "returns", "maxDepth"]);
  const frames: Frame[] = [];
  let k = n;
  for (;;) {
    frames.forEach((f) => {
      f.status = "waiting";
    });
    if (frames.length) frames[frames.length - 1].waitingFor = `fact(${k})`;
    frames.push({ fn: "factBroken", arg: k, status: "running" });
    r.count("calls");
    r.counters.maxDepth = frames.length;
    if (frames.length > capacity) {
      r.push({
        state: snapshot(frames, { overflow: true }),
        line: "overflow",
        message: `Το \`fact(${k})\` χρειάζεται frame, αλλά η στοίβα είναι γεμάτη: **StackOverflowError**.`,
        why: "Χωρίς base case καμία κλήση δεν επιστρέφει, άρα κανένα frame δεν ελευθερώνεται.",
        vars: { n: k, frames: frames.length },
      });
      return r.steps;
    }
    r.push({
      state: snapshot(frames),
      line: "call",
      message: `\`fact(${k})\` καλεί \`fact(${k - 1})\`: δεν υπάρχει έλεγχος που να σταματά.`,
      vars: { n: k, frames: frames.length },
    });
    k -= 1;
  }
}

/** The same computation with a loop: one frame, two local variables. */
export function traceLoop(n: number): Trace<StackState> {
  const r = new TraceRecorder<StackState>(["calls", "returns", "maxDepth", "iterations"]);
  const f: Frame = { fn: "factLoop", arg: n, status: "running", locals: { acc: 1 } };
  r.count("calls");
  r.counters.maxDepth = 1;
  r.push({
    state: snapshot([f]),
    line: "init",
    message: "Ένα frame· η τοπική μεταβλητή `acc = 1`.",
    vars: { n, acc: 1 },
  });
  for (let i = 2; i <= n; i++) {
    f.locals = { i, acc: f.locals!.acc * i };
    f.note = `i = ${i} · acc = ${f.locals.acc}`;
    r.count("iterations");
    r.push({
      state: snapshot([f]),
      line: "mul",
      message: `i = ${i}: acc = ${f.locals.acc}. Το ίδιο frame, απλώς άλλες τιμές.`,
      vars: { n, i, acc: f.locals.acc },
    });
  }
  f.status = "returning";
  f.ret = f.locals!.acc;
  f.note = `επιστρέφει ${f.ret}`;
  r.count("returns");
  r.push({
    state: snapshot([f], { result: f.ret }),
    line: "ret",
    message: `Επιστρέφει **${f.ret}**. Μέγιστο βάθος στοίβας: 1.`,
    vars: { n, acc: f.ret },
  });
  return r.steps;
}

/**
 * Recursive Fibonacci, recording the call tree. With `memo`, a call whose
 * value is already known returns at once (a leaf marked in `memoHits`).
 */
export function traceFib(n: number, memo = false): Trace<StackState> {
  const r = new TraceRecorder<StackState>(["calls", "returns", "maxDepth", "repeats"]);
  const nodes: CallNode[] = [];
  const done: Record<number, number> = {};
  const path: number[] = [];
  const frames: Frame[] = [];
  const computed = new Set<number>();
  const known: Record<number, number> = {};
  const memoHits: number[] = [];
  const snap = (extra: Partial<StackState> = {}) =>
    snapshot(frames, {
      tree: {
        nodes: nodes.map((x) => ({ ...x })),
        done: { ...done },
        path: [...path],
        memoHits: [...memoHits],
      },
      ...extra,
    });

  const call = (k: number, parent: number | null): number => {
    const id = nodes.length;
    nodes.push({ id, k, parent, depth: path.length });
    path.push(id);
    frames.forEach((f) => (f.status = "waiting"));
    frames.push({ fn: "fib", arg: k, status: "running" });
    r.count("calls");
    if (computed.has(k)) r.count("repeats");
    r.counters.maxDepth = Math.max(r.counters.maxDepth, frames.length);
    r.push({
      state: snap(),
      line: "enter",
      message: computed.has(k)
        ? `Κλήση \`fib(${k})\`, **ξανά**: το έχουμε ήδη υπολογίσει σε άλλο κλαδί.`
        : `Κλήση \`fib(${k})\`.`,
      vars: { n: k, depth: frames.length },
    });
    let v: number;
    if (memo && k >= 2 && known[k] !== undefined) {
      v = known[k];
      memoHits.push(id);
      frames[frames.length - 1].status = "returning";
      frames[frames.length - 1].ret = v;
      r.push({
        state: snap(),
        line: "base",
        message: `\`fib(${k})\` είναι ήδη γνωστό (${v}): επιστρέφει αμέσως από τη μνήμη.`,
        vars: { n: k },
      });
    } else if (k < 2) {
      v = k;
      frames[frames.length - 1].status = "returning";
      frames[frames.length - 1].ret = v;
      r.push({
        state: snap(),
        line: "base",
        message: `\`fib(${k})\` = ${k} (base case).`,
        vars: { n: k },
      });
    } else {
      frames[frames.length - 1].status = "waiting";
      frames[frames.length - 1].waitingFor = `fib(${k - 1}) + fib(${k - 2})`;
      const a = call(k - 1, id);
      frames[frames.length - 1].status = "running";
      const b = call(k - 2, id);
      v = a + b;
      const me = frames[frames.length - 1];
      me.status = "returning";
      me.ret = v;
      me.waitingFor = undefined;
      me.note = `${a} + ${b} = ${v}`;
      r.push({
        state: snap(),
        line: "add",
        message: `\`fib(${k})\` = ${a} + ${b} = **${v}**.`,
        vars: { n: k, [`fib(${k - 1})`]: a, [`fib(${k - 2})`]: b },
      });
    }
    done[id] = v;
    computed.add(k);
    known[k] = v;
    path.pop();
    frames.pop();
    r.count("returns");
    if (frames.length) frames[frames.length - 1].status = "running";
    return v;
  };

  const v = call(n, null);
  r.push({
    state: snap({ result: v }),
    line: "add",
    message: `Τέλος: fib(${n}) = **${v}** με ${r.counters.calls} κλήσεις.`,
    vars: { n },
  });
  return r.steps;
}

/** x position of every node of a call tree (leaves left to right, parents centred). */
export function layoutTree(nodes: CallNode[]): Record<number, number> {
  const children: Record<number, number[]> = {};
  for (const nd of nodes) if (nd.parent !== null) (children[nd.parent] ??= []).push(nd.id);
  const x: Record<number, number> = {};
  let next = 0;
  const visit = (id: number) => {
    const ch = children[id] ?? [];
    if (ch.length === 0) x[id] = next++;
    else {
      ch.forEach(visit);
      x[id] = (x[ch[0]] + x[ch[ch.length - 1]]) / 2;
    }
  };
  if (nodes.length) visit(0);
  return x;
}

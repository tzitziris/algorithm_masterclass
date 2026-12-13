/**
 * Maximum (or minimum) of every window of k consecutive values, executed for
 * real and recorded, two ways: scanning each window afresh, and one pass with a
 * deque of the indices that can still win. Values on the deque are strictly
 * monotonic from front to back, so its front is always the answer.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export type Goal = "max" | "min";

export interface MQState {
  a: number[];
  k: number;
  goal: Goal;
  /** element that has just entered the window */
  i?: number;
  /** current window, inclusive */
  win?: [number, number];
  /** candidate indices, front → back */
  d: number[];
  /** index of the winner of each finished window, in window order */
  out: number[];
  /** the back of the deque (or, in the scan, the best so far) compared with another element */
  compare?: { with: number; beats: boolean };
  /** left the deque in this step: its place in the window ended, or it was beaten */
  expired?: number;
  popped?: number;
  hot?: number;
  /** a window's answer was written in this step */
  answer?: number;
  /** scanning: best index so far and the element being looked at */
  scan?: { best: number; j?: number };
  done?: boolean;
}

export interface MQRun {
  trace: Trace<MQState>;
  before: MQState;
  after: MQState;
}

const WORD = {
  max: { best: "μέγιστο", sign: "≤", beaten: "δεν είναι μεγαλύτερο από" },
  min: { best: "ελάχιστο", sign: "≥", beaten: "δεν είναι μικρότερο από" },
} as const;

/**
 * One pass with a deque. Lines, prefixed mq- (max) or mn- (min):
 * init, for, old, cmp, pop, push, best, done. Counters: cmp, push, pop (from either end).
 */
export function traceWindow(a: number[], k: number, goal: Goal = "max"): MQRun {
  const rec = new TraceRecorder<MQState>(["cmp", "push", "pop"]);
  const p = goal === "max" ? "mq" : "mn";
  const w = WORD[goal];
  const loses = (x: number, y: number) => (goal === "max" ? x <= y : x >= y);
  const before: MQState = { a, k, goal, d: [], out: [] };
  let s = before;
  const push = (line: string, message: string) =>
    rec.push({ state: s, line: `${p}-${line}`, message });
  push("init", "Άδειο deque: κανένας υποψήφιος ακόμη.");

  for (let i = 0; i < a.length; i++) {
    const base = { a, k, goal, i, win: [Math.max(0, i - k + 1), i] as [number, number] };
    s = { ...base, d: s.d, out: s.out };
    push(
      "for",
      i < k - 1
        ? `Μπαίνει το ${a[i]}, στη θέση [${i}]. Το παράθυρο δεν γέμισε ακόμη.`
        : `Το παράθυρο είναι τώρα [${i - k + 1}] … [${i}]. Μπαίνει το ${a[i]}${i >= k ? `, φεύγει το ${a[i - k]}` : ""}.`,
    );
    const front = s.d[0];
    if (front !== undefined && front <= i - k) {
      s = { ...base, d: s.d.slice(1), out: s.out, expired: front };
      rec.count("pop");
      push(
        "old",
        `Το ${a[front]} στη θέση [${front}] είναι έξω από το παράθυρο: βγαίνει από μπροστά, κι ας ήταν το ${w.best}.`,
      );
    }
    while (s.d.length > 0) {
      const back = s.d.at(-1)!;
      const beats = loses(a[back], a[i]);
      rec.count("cmp");
      s = { ...base, d: s.d, out: s.out, compare: { with: back, beats } };
      push(
        "cmp",
        beats
          ? `Πίσω είναι το ${a[back]}. ${a[back]} ${w.sign} ${a[i]}, και είναι παλιότερο: δεν θα ξαναγίνει ποτέ ${w.best}.`
          : `Πίσω είναι το ${a[back]}. Το ${a[i]} ${w.beaten} αυτό, αλλά είναι νεότερο: μένουν και τα δύο.`,
      );
      if (!beats) break;
      s = { ...base, d: s.d.slice(0, -1), out: s.out, popped: back };
      rec.count("pop");
      push("pop", `Το ${a[back]} βγαίνει από πίσω.`);
    }
    s = { ...base, d: [...s.d, i], out: s.out, hot: i };
    rec.count("push");
    push("push", `Το ${a[i]} μπαίνει πίσω. Υποψήφιοι: ${s.d.map((j) => a[j]).join(", ")}.`);
    if (i >= k - 1) {
      s = { ...base, d: s.d, out: [...s.out, s.d[0]], answer: s.d[0] };
      push(
        "best",
        `Ο πρώτος στο deque είναι το ${w.best} του παραθύρου: ${a[s.d[0]]}. Δεν χρειάστηκε να κοιτάξουμε τα υπόλοιπα.`,
      );
    }
  }
  s = { a, k, goal, d: s.d, out: s.out, done: true };
  push("done", `Τέλος. Απαντήσεις: ${s.out.map((j) => a[j]).join(", ")}.`);
  return { trace: rec.steps, before, after: s };
}

/** The plain way: look at all k values of every window. Lines: bf-win, bf-cmp, bf-best. Counter: cmp. */
export function traceWindowScan(a: number[], k: number): MQRun {
  const rec = new TraceRecorder<MQState>(["cmp"]);
  const before: MQState = { a, k, goal: "max", d: [], out: [], scan: { best: 0 } };
  let s = before;
  for (let lo = 0; lo + k <= a.length; lo++) {
    const base = { a, k, goal: "max" as const, d: [], win: [lo, lo + k - 1] as [number, number] };
    let best = lo;
    s = { ...base, out: s.out, scan: { best } };
    rec.push({
      state: s,
      line: "bf-win",
      message: `Παράθυρο [${lo}] … [${lo + k - 1}]: ξεκινάμε από την αρχή του, με το ${a[lo]}.`,
    });
    for (let j = lo + 1; j < lo + k; j++) {
      rec.count("cmp");
      const beats = a[j] > a[best];
      const old = best;
      if (beats) best = j;
      s = { ...base, out: s.out, scan: { best, j }, compare: { with: old, beats } };
      rec.push({
        state: s,
        line: "bf-cmp",
        message: beats
          ? `${a[j]} > ${a[old]}: νέο μέγιστο.`
          : `Το ${a[j]} δεν είναι μεγαλύτερο από το ${a[old]}.`,
      });
    }
    s = { ...base, out: [...s.out, best], scan: { best }, answer: best };
    rec.push({ state: s, line: "bf-best", message: `Μέγιστο του παραθύρου: ${a[best]}.` });
  }
  s = { a, k, goal: "max", d: [], out: s.out, scan: { best: 0 }, done: true };
  return { trace: rec.steps, before, after: s };
}

/** Comparisons only, for large inputs (no recording). */
export function countWindowComparisons(a: number[], k: number): { scan: number; deque: number } {
  let deque = 0;
  const d: number[] = [];
  let head = 0;
  a.forEach((x, i) => {
    if (head < d.length && d[head] <= i - k) head++;
    while (d.length > head) {
      deque++;
      if (a[d[d.length - 1]] > x) break;
      d.pop();
    }
    d.push(i);
  });
  return { scan: Math.max(0, a.length - k + 1) * (k - 1), deque };
}

/** By definition (reference for tests). */
export const windowBest = (a: number[], k: number, goal: Goal) =>
  Array.from({ length: a.length - k + 1 }, (_, i) =>
    goal === "max" ? Math.max(...a.slice(i, i + k)) : Math.min(...a.slice(i, i + k)),
  );

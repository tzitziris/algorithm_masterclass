/**
 * "Next greater element", executed for real and recorded, two ways: scanning
 * to the right of every element, and one pass with a stack of the indices that
 * still wait for an answer. Values on the stack never increase from bottom to top.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface MSState {
  a: number[];
  /** element being read */
  i?: number;
  /** indices still waiting, bottom → top */
  stack: number[];
  /** index of the answer; null = no greater element exists; undefined = not known yet */
  ans: (number | null | undefined)[];
  /** top of the stack (or, in the scan, element j) compared with a[i] */
  compare?: { with: number; greater: boolean };
  /** index that moved or was answered in this step */
  hot?: number;
  /** index whose answer was found in this step */
  answered?: number;
  /** the plain scan has no stack */
  scan?: boolean;
  done?: boolean;
}

export interface MSRun {
  trace: Trace<MSState>;
  before: MSState;
  after: MSState;
  /** deepest the stack ever got */
  depth: number;
}

/** How an answer is worded: the value itself, or how many steps away it is. */
export type Mode = "value" | "days";

/**
 * One pass with a stack. Lines (prefixed ng- or, in "days" mode, dt-):
 * init, for, while, pop, push, done. Counters: cmp, push, pop.
 */
export function traceNextGreater(a: number[], mode: Mode = "value"): MSRun {
  const rec = new TraceRecorder<MSState>(["cmp", "push", "pop"]);
  const p = mode === "value" ? "ng" : "dt";
  const before: MSState = { a, stack: [], ans: a.map(() => undefined) };
  let s = before;
  let depth = 0;
  const push = (line: string, message: string) =>
    rec.push({ state: s, line: `${p}-${line}`, message });
  push("init", "Άδεια στοίβα: κανείς δεν περιμένει ακόμη απάντηση.");

  for (let i = 0; i < a.length; i++) {
    s = { a, i, stack: s.stack, ans: s.ans };
    push(
      "for",
      `Φτάνει το ${a[i]}, στη θέση [${i}]. Μήπως είναι η απάντηση για κάποιον που περιμένει;`,
    );
    while (s.stack.length > 0) {
      const top = s.stack.at(-1)!;
      const greater = a[top] < a[i];
      rec.count("cmp");
      s = { a, i, stack: s.stack, ans: s.ans, compare: { with: top, greater } };
      push(
        "while",
        greater
          ? `Κορυφή: ${a[top]}. ${a[top]} < ${a[i]}, άρα το ${a[i]} είναι αυτό που περίμενε.`
          : `Κορυφή: ${a[top]}. Δεν είναι μικρότερο από το ${a[i]}, άρα συνεχίζει να περιμένει. Όσοι είναι από κάτω είναι τουλάχιστον ίσοι με αυτό: δεν τους κοιτάμε.`,
      );
      if (!greater) break;
      const ans = s.ans.map((v, k) => (k === top ? i : v));
      s = { a, i, stack: s.stack.slice(0, -1), ans, hot: top, answered: top };
      rec.count("pop");
      push(
        "pop",
        mode === "value"
          ? `pop: η απάντηση για το ${a[top]} στη θέση [${top}] είναι ${a[i]}.`
          : `pop: η μέρα [${top}] περίμενε ${i} − ${top} = ${i - top} ${i - top === 1 ? "μέρα" : "μέρες"}.`,
      );
    }
    s = { a, i, stack: [...s.stack, i], ans: s.ans, hot: i };
    depth = Math.max(depth, s.stack.length);
    rec.count("push");
    push(
      "push",
      `push: το ${a[i]} περιμένει τώρα το δικό του. Στη στοίβα: ${s.stack.map((k) => a[k]).join(", ")}.`,
    );
  }
  const left = s.stack;
  s = {
    a,
    stack: left,
    ans: s.ans.map((v) => (v === undefined ? null : v)),
    done: true,
  };
  push(
    "done",
    left.length === 0
      ? "Τέλος."
      : `Τέλος. ${left.length === 1 ? `Το ${a[left[0]]} έμεινε` : `Τα ${left.map((k) => a[k]).join(", ")} έμειναν`} στη στοίβα: δεν υπάρχει μεγαλύτερο μετά.`,
  );
  return { trace: rec.steps, before, after: s, depth };
}

/**
 * The plain way: for each element, look right until something greater shows up.
 * Lines: bf-for, bf-cmp, bf-found, bf-none. Counter: cmp.
 */
export function traceScan(a: number[]): MSRun {
  const rec = new TraceRecorder<MSState>(["cmp"]);
  const before: MSState = { a, stack: [], ans: a.map(() => undefined), scan: true };
  let s = before;
  for (let i = 0; i < a.length; i++) {
    s = { a, i, stack: [], ans: s.ans, scan: true };
    rec.push({ state: s, line: "bf-for", message: `Για το ${a[i]}: κοιτάμε προς τα δεξιά.` });
    let found: number | null = null;
    for (let j = i + 1; j < a.length; j++) {
      const greater = a[j] > a[i];
      rec.count("cmp");
      s = { a, i, stack: [], ans: s.ans, scan: true, compare: { with: j, greater } };
      rec.push({
        state: s,
        line: "bf-cmp",
        message: greater
          ? `${a[j]} > ${a[i]}: βρέθηκε.`
          : `Το ${a[j]} δεν είναι μεγαλύτερο από το ${a[i]}. Συνεχίζουμε.`,
      });
      if (greater) {
        found = j;
        break;
      }
    }
    s = {
      a,
      i,
      stack: [],
      ans: s.ans.map((v, k) => (k === i ? found : v)),
      scan: true,
      answered: i,
      hot: i,
    };
    rec.push({
      state: s,
      line: found === null ? "bf-none" : "bf-found",
      message:
        found === null
          ? `Δεν υπάρχει μεγαλύτερο μετά το ${a[i]}.`
          : `Απάντηση για το ${a[i]}: ${a[found]}.`,
    });
  }
  s = { a, stack: [], ans: s.ans, scan: true, done: true };
  return { trace: rec.steps, before, after: s, depth: 0 };
}

/** Comparisons only, for large n (no recording). */
export function countComparisons(a: number[]): { scan: number; stack: number } {
  let scan = 0;
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++) {
      scan++;
      if (a[j] > a[i]) break;
    }
  let stack = 0;
  const st: number[] = [];
  for (const x of a) {
    while (st.length > 0) {
      stack++;
      if (st[st.length - 1] >= x) break;
      st.pop();
    }
    st.push(x);
  }
  return { scan, stack };
}

/** The four variants by definition (reference for tests and the recap table). */
export function nearest(a: number[], dir: "next" | "prev", cmp: "greater" | "smaller") {
  return a.map((x, i) => {
    const step = dir === "next" ? 1 : -1;
    for (let j = i + step; j >= 0 && j < a.length; j += step)
      if (cmp === "greater" ? a[j] > x : a[j] < x) return j;
    return null;
  });
}

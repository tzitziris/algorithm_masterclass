/**
 * A stack on top of an array (like ArrayDeque or a hand-written ArrayStack),
 * executed for real and recorded. push / pop / peek are single steps; a push
 * into a full array first grows it (copying every item), and a pop on an empty
 * stack is recorded as the error it is.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface Item {
  id: string;
  label: string;
}

export interface StackState {
  /** bottom → top; items[i] lives in slot i of the array */
  items: Item[];
  /** length of the backing array */
  cap: number;
  /** the next item waiting to be pushed */
  input: Item | null;
  /** popped items, in the order they came out */
  output: Item[];
  /** item that moved or was looked at in this step */
  hot?: string;
  peeked?: boolean;
  error?: string;
  grew?: { from: number; to: number };
  /** what peek / pop handed back */
  result?: string;
}

export type StackOp = { kind: "push"; label: string } | { kind: "pop" } | { kind: "peek" };

export interface StackRun {
  trace: Trace<StackState>;
  after: StackState;
  /** the state the run started from (with the first item on the input tray) */
  before: StackState;
}

export const item = (label: string, id: string): Item => ({ id, label });

export function makeStack(labels: string[], cap: number, input: string | null = null): StackState {
  return {
    items: labels.map((l, i) => item(l, `s${i}-${l}`)),
    cap,
    input: input === null ? null : item(input, `in-${input}`),
    output: [],
  };
}

const top = (s: StackState) => s.items.at(-1);

/**
 * Runs a script of operations. The next push waits on the input tray.
 * Lines are full code labels: ps-grow, ps-push, pp-pop, pp-underflow, pk-peek.
 * Counters: ops, copies.
 */
export function traceStack(start: StackState, ops: StackOp[]): StackRun {
  const rec = new TraceRecorder<StackState>(["ops", "copies"]);
  const pushes = ops.filter((o): o is Extract<StackOp, { kind: "push" }> => o.kind === "push");
  let pushIdx = 0;
  const nextInput = (): Item | null =>
    pushIdx < pushes.length
      ? item(pushes[pushIdx].label, `in${pushIdx}-${pushes[pushIdx].label}`)
      : null;
  let s: StackState = {
    ...start,
    input: start.input ?? nextInput(),
    hot: undefined,
    peeked: false,
    error: undefined,
    grew: undefined,
    result: undefined,
  };
  const before = s;
  const reset = () => ({
    hot: undefined,
    peeked: false,
    error: undefined,
    grew: undefined,
    result: undefined,
  });

  for (const op of ops) {
    if (op.kind === "push") {
      const it =
        s.input && s.input.label === op.label
          ? s.input
          : item(op.label, `in${pushIdx}-${op.label}`);
      if (s.items.length === s.cap) {
        const to = s.cap * 2;
        rec.count("copies", s.items.length);
        s = { ...s, ...reset(), cap: to, grew: { from: s.cap, to } };
        rec.push({
          state: s,
          line: "ps-grow",
          message: `Ο πίνακας είναι γεμάτος (${s.items.length} από ${s.grew!.from}). Νέος πίνακας ${to} θέσεων, και τα ${s.items.length} στοιχεία αντιγράφονται σε αυτόν.`,
        });
      }
      pushIdx++;
      s = { ...s, ...reset(), items: [...s.items, it], input: nextInput(), hot: it.id };
      rec.count("ops");
      rec.push({
        state: s,
        line: "ps-push",
        message: `push(${it.label}): μπαίνει στη θέση [${s.items.length - 1}], πάνω-πάνω. Μέγεθος ${s.items.length}.`,
      });
    } else if (op.kind === "peek") {
      const t = top(s);
      rec.count("ops");
      s = t
        ? { ...s, ...reset(), hot: t.id, peeked: true, result: t.label }
        : { ...s, ...reset(), error: "peek() σε άδεια στοίβα" };
      rec.push({
        state: s,
        line: t ? "pk-peek" : "pp-underflow",
        message: t
          ? `peek(): στην κορυφή είναι το ${t.label}, στη θέση [${s.items.length - 1}]. Δεν βγαίνει, η στοίβα μένει ίδια.`
          : "peek() σε άδεια στοίβα: δεν υπάρχει κορυφή. Σφάλμα.",
      });
    } else {
      const t = top(s);
      rec.count("ops");
      if (!t) {
        s = { ...s, ...reset(), error: "pop() σε άδεια στοίβα" };
        rec.push({
          state: s,
          line: "pp-underflow",
          message:
            "pop() σε άδεια στοίβα: δεν υπάρχει τίποτα να βγει. Η Java πετά εξαίρεση· γι' αυτό ελέγχεις πρώτα isEmpty().",
        });
        continue;
      }
      s = {
        ...s,
        ...reset(),
        items: s.items.slice(0, -1),
        output: [...s.output, t],
        hot: t.id,
        result: t.label,
      };
      rec.push({
        state: s,
        line: "pp-pop",
        message: `pop(): βγαίνει το ${t.label}, που μπήκε τελευταίο. Μέγεθος ${s.items.length}.`,
      });
    }
  }
  return { trace: rec.steps, after: s, before };
}

/** Reference model for tests. */
export function modelStack(start: string[], ops: StackOp[]) {
  const st = [...start];
  const out: (string | null)[] = [];
  for (const op of ops) {
    if (op.kind === "push") st.push(op.label);
    else if (op.kind === "peek") out.push(st.at(-1) ?? null);
    else out.push(st.pop() ?? null);
  }
  return { stack: st, results: out };
}

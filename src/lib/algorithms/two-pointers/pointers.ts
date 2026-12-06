/**
 * Two Pointers lesson: three real two-pointer algorithms, recorded step by step.
 *  - pair sum on a sorted array (pointers move toward each other; every look
 *    rules out a whole row or column of the pair grid),
 *  - in-place reversal (opposite ends, swap and step in),
 *  - remove duplicates from a sorted array (slow writer, fast reader).
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

/** A row or column of the pair grid ruled out by one look. */
export interface Cut {
  kind: "row" | "col";
  /** index whose pairs are ruled out (row = as left element, col = as right element) */
  at: number;
  /** remaining span at the time of the cut: pairs (i, j) with lo ≤ i < j ≤ hi */
  lo: number;
  hi: number;
}

export interface PairState {
  values: number[];
  left: number;
  right: number;
  sum?: number;
  verdict?: "big" | "small" | "hit";
  /** values ruled out for good */
  out: number[];
  cuts: Cut[];
  found?: [number, number];
  done?: boolean;
}

export interface PairRun {
  trace: Trace<PairState>;
  found: [number, number] | null;
  looks: number;
}

/** Two-ended squeeze for a pair with sum `target` in the sorted array `a`. */
export function tracePairSum(a: readonly number[], target: number): PairRun {
  const values = [...a];
  const r = new TraceRecorder<PairState>(["looks"]);
  let left = 0;
  let right = values.length - 1;
  const out: number[] = [];
  const cuts: Cut[] = [];
  const snap = (p: Partial<PairState>): PairState => ({
    values,
    left,
    right,
    out: [...out],
    cuts: cuts.map((c) => ({ ...c })),
    ...p,
  });
  while (left < right) {
    const sum = values[left] + values[right];
    r.count("looks");
    if (sum === target) {
      r.push({
        state: snap({ sum, verdict: "hit", found: [left, right] }),
        line: "found",
        message: `${values[left]} + ${values[right]} = ${sum} = ${target}: το ζεύγος είναι στις θέσεις **${left}** και **${right}**.`,
        vars: { left, right, sum },
      });
      return { trace: r.steps, found: [left, right], looks: r.counters.looks };
    }
    if (sum > target) {
      r.push({
        state: snap({ sum, verdict: "big" }),
        line: "right",
        message: `${values[left]} + ${values[right]} = ${sum} > ${target}. Το ${values[right]} είναι πολύ μεγάλο ακόμη και με το μικρότερο που απομένει: βγαίνει, ο **right** πάει μέσα.`,
        vars: { left, right, sum },
      });
      cuts.push({ kind: "col", at: right, lo: left, hi: right });
      out.push(right);
      right--;
    } else {
      r.push({
        state: snap({ sum, verdict: "small" }),
        line: "left",
        message: `${values[left]} + ${values[right]} = ${sum} < ${target}. Το ${values[left]} είναι πολύ μικρό ακόμη και με το μεγαλύτερο που απομένει: βγαίνει, ο **left** πάει μέσα.`,
        vars: { left, right, sum },
      });
      cuts.push({ kind: "row", at: left, lo: left, hi: right });
      out.push(left);
      left++;
    }
  }
  r.push({
    state: snap({ done: true }),
    line: "missing",
    message: `Οι δείκτες συναντήθηκαν (left = right = ${left}) χωρίς άθροισμα ${target}: **δεν υπάρχει** τέτοιο ζεύγος.`,
    vars: { left, right },
  });
  return { trace: r.steps, found: null, looks: r.counters.looks };
}

/** Number of pairs i < j among n values. */
export const pairCount = (n: number) => (n * (n - 1)) / 2;

/** Brute force: how many pairs the naive double loop checks before it stops. */
export function bruteLooks(a: readonly number[], target: number): number {
  let looks = 0;
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++) {
      looks++;
      if (a[i] + a[j] === target) return looks;
    }
  return looks;
}

export interface SwapState {
  values: number[];
  left: number;
  right: number;
  /** indexes swapped in this step */
  swapped?: [number, number];
  /** indexes already in their final place */
  settled: number[];
  done?: boolean;
}

/** In-place reversal with two pointers from both ends. */
export function traceReverse(a: readonly number[]): Trace<SwapState> {
  const values = [...a];
  const r = new TraceRecorder<SwapState>(["swaps"]);
  let left = 0;
  let right = values.length - 1;
  const settled: number[] = [];
  while (left < right) {
    [values[left], values[right]] = [values[right], values[left]];
    r.count("swaps");
    settled.push(left, right);
    r.push({
      state: { values: [...values], left, right, swapped: [left, right], settled: [...settled] },
      line: "swap",
      message: `Ανταλλαγή a[${left}] ↔ a[${right}]: ${values[right]} ↔ ${values[left]}. Και τα δύο είναι πια στη σωστή θέση· οι δείκτες κάνουν ένα βήμα μέσα.`,
      vars: { left, right },
    });
    left++;
    right--;
  }
  if (left === right) settled.push(left);
  r.push({
    state: { values: [...values], left, right, settled: [...settled], done: true },
    line: "done",
    message: `Οι δείκτες συναντήθηκαν: ο πίνακας αντιστράφηκε με ${r.counters.swaps} ανταλλαγές και καμία επιπλέον μνήμη.`,
    vars: { left, right },
  });
  return r.steps;
}

export interface DedupeState {
  values: number[];
  /** slow pointer: next position to write */
  write: number;
  /** fast pointer: element being read */
  read: number;
  /** what happened at `read` in this step */
  action?: "keep" | "skip";
  done?: boolean;
}

/** Remove duplicates from a sorted array in place; result is values[0..write). */
export function traceDedupe(a: readonly number[]): { trace: Trace<DedupeState>; length: number } {
  const values = [...a];
  const r = new TraceRecorder<DedupeState>(["reads", "writes"]);
  let write = 0;
  for (let read = 0; read < values.length; read++) {
    r.count("reads");
    if (write === 0 || values[read] !== values[write - 1]) {
      values[write] = values[read];
      r.count("writes");
      write++;
      r.push({
        state: { values: [...values], write, read, action: "keep" },
        line: "keep",
        message: `Το ${values[read]} είναι νέο: γράφεται στη θέση ${write - 1}, ο αργός δείκτης (write) προχωρά στο ${write}.`,
        vars: { read, write },
      });
    } else {
      r.push({
        state: { values: [...values], write, read, action: "skip" },
        line: "skip",
        message: `Το ${values[read]} ίσο με το τελευταίο που κρατήσαμε: παραλείπεται. Μόνο ο γρήγορος δείκτης (read) προχωρά.`,
        vars: { read, write },
      });
    }
  }
  r.push({
    state: { values: [...values], write, read: values.length, done: true },
    line: "done",
    message: `Τέλος: τα πρώτα **${write}** κελιά είναι τα μοναδικά στοιχεία, με ένα πέρασμα και καμία επιπλέον μνήμη.`,
    vars: { write },
  });
  return { trace: r.steps, length: write };
}

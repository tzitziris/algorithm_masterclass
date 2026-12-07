/**
 * Sliding Window lesson, executed for real and recorded:
 *  - fixed window: best sum of k consecutive values (build the first window,
 *    then slide: subtract the value that leaves, add the one that enters),
 *  - variable window: longest run of characters without a repeat (grow on the
 *    right, shrink on the left while a duplicate is inside).
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface FixedState {
  values: number[];
  k: number;
  /** window [left, right] (inclusive); right < left while empty */
  left: number;
  right: number;
  sum: number;
  best: number | null;
  /** start index of the best window so far */
  bestAt: number | null;
  /** completed window sums, by start index */
  sums: number[];
  /** index that just left / entered the window */
  leaving?: number;
  entering?: number;
  /** text of the update, e.g. "13 − 4 + 1 = 10" */
  formula?: string;
  improved?: boolean;
}

export interface FixedRun {
  trace: Trace<FixedState>;
  sums: number[];
  best: number;
  bestAt: number;
  /** element additions/subtractions performed */
  ops: number;
}

/** Best sum of k consecutive values with a sliding window. */
export function traceFixedWindow(a: readonly number[], k: number): FixedRun {
  const values = [...a];
  const n = values.length;
  if (k < 1 || k > n) throw new RangeError("k must be in 1..n");
  const r = new TraceRecorder<FixedState>(["ops", "windows"]);
  const sums: number[] = [];
  let sum = 0;
  let best: number | null = null;
  let bestAt: number | null = null;
  const snap = (p: Partial<FixedState>): FixedState => ({
    values,
    k,
    left: 0,
    right: -1,
    sum,
    best,
    bestAt,
    sums: [...sums],
    ...p,
  });

  for (let i = 0; i < k; i++) {
    sum += values[i];
    r.count("ops");
    const full = i === k - 1;
    if (full) {
      sums.push(sum);
      best = sum;
      bestAt = 0;
      r.count("windows");
    }
    r.push({
      state: snap({ left: 0, right: i, entering: i, improved: full }),
      line: "init",
      message: full
        ? `Το πρώτο παράθυρο είναι γεμάτο: ${values.slice(0, k).join(" + ")} = **${sum}**. Είναι το καλύτερο μέχρι τώρα, γιατί είναι το μόνο.`
        : `Χτίζουμε το πρώτο παράθυρο με τον συνηθισμένο τρόπο: + ${values[i]} → ${sum}.`,
      vars: { i, sum },
    });
  }
  for (let left = 1; left + k - 1 < n; left++) {
    const out = left - 1;
    const inn = left + k - 1;
    const prev = sum;
    sum = sum - values[out] + values[inn];
    r.count("ops", 2);
    r.count("windows");
    sums.push(sum);
    const improved = sum > best!;
    if (improved) {
      best = sum;
      bestAt = left;
    }
    const formula = `${prev} − ${values[out]} + ${values[inn]} = ${sum}`;
    r.push({
      state: snap({ left, right: inn, leaving: out, entering: inn, formula, improved }),
      line: improved ? "best" : "slide",
      message: improved
        ? `Ολίσθηση: ${formula}. Ξεπερνά το προηγούμενο καλύτερο, άρα γίνεται το νέο **καλύτερο**.`
        : `Ολίσθηση: ${formula}. Φεύγει το ${values[out]}, μπαίνει το ${values[inn]}· τα μεσαία δεν ξαναπροστίθενται.`,
      vars: { left, sum, best: best! },
    });
  }
  return { trace: r.steps, sums, best: best!, bestAt: bestAt!, ops: r.counters.ops };
}

/** Additions the naive approach performs: every window summed from scratch. */
export const naiveOps = (n: number, k: number) => k * (n - k + 1);
/** Additions/subtractions of the sliding window: k for the first window, 2 per slide. */
export const slidingOps = (n: number, k: number) => k + 2 * (n - k);

export interface VarState {
  chars: string[];
  left: number;
  /** last index inside the window; right < left while empty */
  right: number;
  /** what happened in this step */
  action?: "grow" | "shrink";
  /** index of the character that caused a shrink (a repeat) */
  repeat?: number;
  best: number;
  bestRange: [number, number] | null;
  improved?: boolean;
}

export interface VarRun {
  trace: Trace<VarState>;
  best: number;
  bestRange: [number, number] | null;
}

/** Longest run without a repeated character: grow right, shrink left while a duplicate is inside. */
export function traceLongestUnique(s: string): VarRun {
  const chars = [...s];
  const r = new TraceRecorder<VarState>(["grows", "shrinks"]);
  const inWindow = new Set<string>();
  let left = 0;
  let best = 0;
  let bestRange: [number, number] | null = null;
  for (let right = 0; right < chars.length; right++) {
    const c = chars[right];
    while (inWindow.has(c)) {
      inWindow.delete(chars[left]);
      r.count("shrinks");
      r.push({
        state: {
          chars,
          left: left + 1,
          right: right - 1,
          action: "shrink",
          repeat: right,
          best,
          bestRange,
        },
        line: "shrink",
        message: `Το «${c}» υπάρχει ήδη στο παράθυρο. Βγάζουμε από αριστερά το «${chars[left]}»: ο left πάει στο ${left + 1}.`,
        vars: { left: left + 1, right },
      });
      left++;
    }
    inWindow.add(c);
    r.count("grows");
    const len = right - left + 1;
    const improved = len > best;
    if (improved) {
      best = len;
      bestRange = [left, right];
    }
    r.push({
      state: { chars, left, right, action: "grow", best, bestRange, improved },
      line: improved ? "best" : "grow",
      message: improved
        ? `Μπαίνει το «${c}»: παράθυρο «${chars.slice(left, right + 1).join("")}», μήκος **${len}**, το νέο μέγιστο.`
        : `Μπαίνει το «${c}»: παράθυρο «${chars.slice(left, right + 1).join("")}», μήκος ${len} (μέγιστο ${best}).`,
      vars: { left, right, best },
    });
  }
  return { trace: r.steps, best, bestRange };
}

/** Brute force reference: longest substring with all-distinct characters. */
export function longestUniqueBrute(s: string): number {
  let best = 0;
  for (let i = 0; i < s.length; i++)
    for (let j = i; j < s.length; j++) {
      const part = s.slice(i, j + 1);
      if (new Set(part).size === part.length) best = Math.max(best, part.length);
    }
  return best;
}

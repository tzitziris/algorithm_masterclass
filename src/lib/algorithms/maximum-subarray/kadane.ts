/**
 * Maximum Subarray lesson, executed for real and recorded:
 *  - Kadane: carry the best run ending here; drop it when it goes into debt,
 *  - the same answer from the prefix staircase: best rise above the lowest
 *    point seen before.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface KadaneState {
  values: number[];
  /** cell just processed (−1 before the walk) */
  i: number;
  /** best run ending at each processed cell, before any drop (dp[i]) */
  dp: number[];
  /** cells where the run was dropped (went below zero) */
  drops: number[];
  /** start of the current run */
  runStart: number;
  /** current run after this step (0 after a drop) */
  run: number;
  best: number;
  bestRange: [number, number] | null;
  improved?: boolean;
  dropped?: boolean;
}

export interface KadaneRun {
  trace: Trace<KadaneState>;
  best: number;
  bestRange: [number, number];
}

/** Kadane's algorithm (best initialised to a[0] so all-negative inputs work). */
export function traceKadane(a: readonly number[]): KadaneRun {
  const values = [...a];
  const r = new TraceRecorder<KadaneState>(["steps"]);
  let run = 0;
  let runStart = 0;
  let best = values[0];
  let bestRange: [number, number] = [0, 0];
  const dp: number[] = [];
  const drops: number[] = [];
  for (let i = 0; i < values.length; i++) {
    run += values[i];
    dp.push(run);
    r.count("steps");
    const improved = run > best || i === 0;
    if (improved) {
      best = run;
      bestRange = [runStart, i];
    }
    const dropped = run < 0;
    const before = run;
    if (dropped) drops.push(i);
    const state: KadaneState = {
      values,
      i,
      dp: [...dp],
      drops: [...drops],
      runStart,
      run: dropped ? 0 : run,
      best,
      bestRange: [...bestRange],
      improved,
      dropped,
    };
    r.push({
      state,
      line: dropped ? "drop" : improved ? "best" : "add",
      message: dropped
        ? `+ (${values[i]}) → run = ${before}: σε χρέος. Ένα αρνητικό κομμάτι μόνο θα βάραινε ό,τι ακολουθεί, οπότε το **πετάμε** (run = 0). Καλύτερο μέχρι τώρα: ${best}.`
        : improved
          ? `+ ${values[i]} → run = ${run}: **νέο καλύτερο** (κομμάτι ${runStart}…${i}).`
          : `+ (${values[i]}) → run = ${run}. Θετικό, οπότε το κρατάμε· το καλύτερο μένει ${best}.`,
      vars: { i, run: dropped ? 0 : run, best },
    });
    if (dropped) {
      run = 0;
      runStart = i + 1;
    }
  }
  return { trace: r.steps, best, bestRange };
}

/** Brute force reference: best sum over all non-empty stretches. */
export function maxSubarrayBrute(a: readonly number[]): number {
  let best = -Infinity;
  for (let i = 0; i < a.length; i++) {
    let s = 0;
    for (let j = i; j < a.length; j++) best = Math.max(best, (s += a[j]));
  }
  return best;
}

export const stretchCount = (n: number) => (n * (n + 1)) / 2;

export interface RiseState {
  values: number[];
  /** P[0..k]: P[0] = 0, P[j+1] = a[0] + … + a[j] */
  prefix: number[];
  /** last prefix index processed */
  j: number;
  /** index (in prefix) of the lowest point seen before j */
  low: number;
  best: number;
  /** best rise: prefix indexes [from, to] */
  bestRise: [number, number];
  improved?: boolean;
  newLow?: boolean;
}

/** Best stretch = biggest rise of the prefix staircase over its lowest earlier point. */
export function traceRise(a: readonly number[]): { trace: Trace<RiseState>; best: number } {
  const values = [...a];
  const prefix = [0];
  for (const v of values) prefix.push(prefix[prefix.length - 1] + v);
  const r = new TraceRecorder<RiseState>(["steps"]);
  let low = 0;
  let best = -Infinity;
  let bestRise: [number, number] = [0, 1];
  for (let j = 1; j < prefix.length; j++) {
    const rise = prefix[j] - prefix[low];
    const improved = rise > best;
    if (improved) {
      best = rise;
      bestRise = [low, j];
    }
    r.count("steps");
    const newLow = prefix[j] < prefix[low];
    const lowBefore = low;
    if (newLow) low = j;
    r.push({
      state: { values, prefix, j, low: lowBefore, best, bestRise: [...bestRise], improved, newLow },
      line: improved ? "best" : newLow ? "low" : "rise",
      message: `P[${j}] = ${prefix[j]}, χαμηλότερο πριν = P[${lowBefore}] = ${prefix[lowBefore]}: άνοδος ${rise}.${improved ? ` **Νέα μέγιστη άνοδος** (κομμάτι ${lowBefore}…${j - 1}).` : ""}${newLow ? ` Νέο χαμηλότερο σημείο: P[${j}].` : ""}`,
      vars: { j, rise, best },
    });
  }
  return { trace: r.steps, best };
}

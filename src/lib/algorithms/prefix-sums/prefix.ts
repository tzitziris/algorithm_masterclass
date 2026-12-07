/**
 * Prefix Sums lesson. totals[k] = a[0] + … + a[k] (inclusive running total);
 * "before cell 0" is the sentinel 0, so sum(i, j) = before(i) subtracted from
 * totals[j] with no special case. Everything is executed and recorded.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface PrefixState {
  values: number[];
  /** running totals built so far (length ≤ n) */
  totals: number[];
  /** stretch being summed or asked about, inclusive */
  range?: [number, number];
  /** cells already added one by one (naive sum) */
  added?: number[];
  /** column just written */
  writing?: number;
  /** columns changed by an update (amount added on top) */
  bumped?: { at: number; by: number }[];
  /** value cell that changed */
  changed?: number;
  /** count-k: current column, columns that matched, target level */
  current?: number;
  matches?: number[];
  level?: number;
  /** text of the computation shown above the scene */
  formula?: string;
}

/** Inclusive running totals. */
export function prefixTotals(a: readonly number[]): number[] {
  const t: number[] = [];
  let s = 0;
  for (const v of a) t.push((s += v));
  return t;
}

/** Total of everything before cell i (0 for i = 0: the sentinel). */
export const before = (totals: readonly number[], i: number) => (i === 0 ? 0 : totals[i - 1]);

/** Sum of a[i..j] with two totals and one subtraction. */
export function rangeSum(totals: readonly number[], i: number, j: number): number {
  return totals[j] - before(totals, i);
}

/** Adding a[i..j] one value at a time (the naive way), recorded. */
export function traceNaiveSum(a: readonly number[], i: number, j: number): Trace<PrefixState> {
  const values = [...a];
  const r = new TraceRecorder<PrefixState>(["adds"]);
  let s = 0;
  const added: number[] = [];
  for (let k = i; k <= j; k++) {
    s += values[k];
    added.push(k);
    r.count("adds");
    r.push({
      state: {
        values,
        totals: [],
        range: [i, j],
        added: [...added],
        formula: `${values.slice(i, k + 1).join(" + ")} = ${s}`,
      },
      line: "naive",
      message: `+ ${values[k]} → ${s}. Ένα-ένα: όσο πιο μακρύ το κομμάτι, τόσες περισσότερες προσθέσεις.`,
      vars: { k, s },
    });
  }
  return r.steps;
}

/** One pass that writes every running total, recorded. */
export function traceBuild(a: readonly number[]): Trace<PrefixState> {
  const values = [...a];
  const r = new TraceRecorder<PrefixState>(["adds"]);
  const totals: number[] = [];
  for (let k = 0; k < values.length; k++) {
    const prev = k === 0 ? 0 : totals[k - 1];
    totals.push(prev + values[k]);
    r.count("adds");
    r.push({
      state: {
        values,
        totals: [...totals],
        writing: k,
        formula: `total[${k}] = ${prev} + ${values[k]} = ${totals[k]}`,
      },
      line: "build",
      message:
        k === 0
          ? `total[0] = 0 + ${values[0]} = ${totals[0]}: πριν από το πρώτο κελί δεν υπάρχει τίποτα (0).`
          : `total[${k}] = total[${k - 1}] + a[${k}] = ${prev} + ${values[k]} = **${totals[k]}**: «όλα από την αρχή ως εδώ».`,
      vars: { k, total: totals[k] },
    });
  }
  return r.steps;
}

/** A range query on built totals (single recorded step). */
export function traceQuery(a: readonly number[], i: number, j: number): Trace<PrefixState> {
  const values = [...a];
  const totals = prefixTotals(values);
  const b = before(totals, i);
  const ans = totals[j] - b;
  const r = new TraceRecorder<PrefixState>(["subs"]);
  r.count("subs");
  r.push({
    state: {
      values,
      totals,
      range: [i, j],
      formula:
        i === 0
          ? `total[${j}] − 0 = ${totals[j]}`
          : `total[${j}] − total[${i - 1}] = ${totals[j]} − ${b} = ${ans}`,
    },
    line: i === 0 ? "from-start" : "query",
    message:
      i === 0
        ? `Το [0, ${j}] ξεκινά από την αρχή: πριν από αυτό υπάρχει μόνο το 0. Απάντηση: total[${j}] = **${ans}**.`
        : `Όλα ως το κελί ${j} = ${totals[j]}, όλα πριν το κελί ${i} = ${b}. Η διαφορά είναι ακριβώς το κομμάτι: **${ans}**.`,
    vars: { i, j, sum: ans },
  });
  return r.steps;
}

/** Change a[at] to `to` and repair every total from `at` on, recorded. */
export function traceUpdate(a: readonly number[], at: number, to: number): Trace<PrefixState> {
  const values = [...a];
  const totals = prefixTotals(values);
  const by = to - values[at];
  const r = new TraceRecorder<PrefixState>(["fixes"]);
  values[at] = to;
  r.push({
    state: {
      values: [...values],
      totals: [...totals],
      changed: at,
      bumped: [],
      formula: `a[${at}]: ${a[at]} → ${to}`,
    },
    line: "change",
    message: `Το a[${at}] αλλάζει από ${a[at]} σε ${to} (${by >= 0 ? "+" : ""}${by}). Όλα τα totals από το ${at} και μετά είναι πια λάθος.`,
    vars: { at, by },
  });
  const bumped: { at: number; by: number }[] = [];
  for (let k = at; k < values.length; k++) {
    totals[k] += by;
    bumped.push({ at: k, by });
    r.count("fixes");
    r.push({
      state: {
        values: [...values],
        totals: [...totals],
        changed: at,
        bumped: [...bumped],
        writing: k,
        formula: `total[${k}] ${by >= 0 ? "+" : "−"} ${Math.abs(by)} = ${totals[k]}`,
      },
      line: "fix",
      message: `Διόρθωση total[${k}] → ${totals[k]}.`,
      vars: { k, total: totals[k] },
    });
  }
  return r.steps;
}

/**
 * Count stretches with sum exactly `k`: for each j, every earlier total equal
 * to totals[j] − k starts such a stretch. A map counts totals seen so far.
 */
export function traceCountK(
  a: readonly number[],
  k: number,
): { trace: Trace<PrefixState>; count: number } {
  const values = [...a];
  const totals = prefixTotals(values);
  const r = new TraceRecorder<PrefixState>(["lookups", "found"]);
  const seen = new Map<number, number[]>([[0, [-1]]]); // total → columns (−1 = sentinel)
  let count = 0;
  for (let j = 0; j < values.length; j++) {
    const need = totals[j] - k;
    const hits = seen.get(need) ?? [];
    r.count("lookups");
    count += hits.length;
    r.count("found", hits.length);
    r.push({
      state: {
        values,
        totals,
        current: j,
        matches: [...hits],
        level: need,
        range: hits.length ? [hits[hits.length - 1] + 1, j] : undefined,
        formula: `total[${j}] − ${k} = ${totals[j]} − ${k} = ${need}`,
      },
      line: hits.length ? "hit" : "miss",
      message: hits.length
        ? `Ψάχνουμε προηγούμενο total ίσο με ${need}: υπάρχει (${hits.map((h) => (h < 0 ? "αρχή" : `μετά το ${h}`)).join(", ")}). Κάθε τέτοιο ξεκινά κομμάτι με άθροισμα ${k}. Μέχρι τώρα: **${count}**.`
        : `Ψάχνουμε προηγούμενο total ίσο με ${need}: δεν υπάρχει. Κανένα κομμάτι με άθροισμα ${k} δεν τελειώνει στο ${j}.`,
      vars: { j, need, count },
    });
    seen.set(totals[j], [...(seen.get(totals[j]) ?? []), j]);
  }
  return { trace: r.steps, count };
}

/** Brute force reference for the count of stretches with sum k. */
export function countKBrute(a: readonly number[], k: number): number {
  let c = 0;
  for (let i = 0; i < a.length; i++) {
    let s = 0;
    for (let j = i; j < a.length; j++) if ((s += a[j]) === k) c++;
  }
  return c;
}

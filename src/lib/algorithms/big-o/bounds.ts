import { binarySearchWorstSteps, pairComparisonsWorst } from "./counting";
import { GROWTH, type GrowthId } from "./growth";

/**
 * Exact worst-case step counts of the four lesson algorithms
 * (identical to what their traces count — see tests).
 */
export const STEP_COUNTERS = [
  { key: "first", label: "first(a)", cls: "O(1)", steps: () => 1 },
  {
    key: "binary",
    label: "binarySearch(a, x)",
    cls: "O(log n)",
    steps: (n: number) => binarySearchWorstSteps(n),
  },
  { key: "sum", label: "sum(a)", cls: "O(n)", steps: (n: number) => n },
  {
    key: "pairs",
    label: "hasDuplicatePair(a)",
    cls: "O(n²)",
    steps: (n: number) => pairComparisonsWorst(n),
  },
] as const;

/**
 * Smallest n0 in [1, maxN] such that f(n) ≤ c·g(n) for every n in [n0, maxN].
 * Returns null if the inequality fails at maxN (no witness in range).
 * Checking a finite range cannot *prove* an asymptotic bound; the lesson
 * pairs it with the algebraic argument.
 */
export function findN0(
  f: (n: number) => number,
  g: (n: number) => number,
  c: number,
  maxN: number,
): number | null {
  let n0: number | null = null;
  for (let n = maxN; n >= 1; n--) {
    if (f(n) <= c * g(n) + 1e-9) n0 = n;
    else break;
  }
  return n0;
}

/** Largest n with f(n) ≤ budget (f increasing). Uses log10 to avoid overflow. */
export function maxNWithin(id: GrowthId, budgetLog10: number, cap = 1e15): number | null {
  const g = GROWTH.find((x) => x.id === id)!;
  if (id === "1") return null; // unbounded: constant work never exceeds the budget
  if (g.log10f(1) > budgetLog10) return 0;
  let lo = 1;
  let hi = 2;
  while (hi < cap && g.log10f(hi) <= budgetLog10) {
    lo = hi;
    hi *= 2;
  }
  if (hi >= cap) return cap;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (g.log10f(mid) <= budgetLog10) lo = mid;
    else hi = mid;
  }
  return lo;
}

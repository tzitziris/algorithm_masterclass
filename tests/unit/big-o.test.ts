import { describe, expect, it } from "vitest";
import {
  binarySearch,
  binarySearchWorstSteps,
  first,
  hasDuplicatePair,
  pairComparisonsWorst,
  sum,
  traceBinarySearch,
  traceFirst,
  traceHasDuplicatePair,
  traceSum,
} from "@/lib/algorithms/big-o/counting";
import {
  factorial,
  formatCount,
  formatDuration,
  GROWTH,
  log10Factorial,
} from "@/lib/algorithms/big-o/growth";

const last = <T>(xs: T[]) => xs[xs.length - 1];

/** Simple seeded PRNG so randomized tests are reproducible. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("first — O(1)", () => {
  it("returns the first element or null", () => {
    expect(first([7, 8])).toBe(7);
    expect(first([-3])).toBe(-3);
    expect(first([])).toBeNull();
  });
  it("trace reads exactly once regardless of n", () => {
    for (const n of [1, 2, 10, 1000]) {
      const t = traceFirst(Array.from({ length: n }, (_, i) => i));
      expect(last(t).counters?.reads).toBe(1);
    }
    expect(last(traceFirst([])).counters?.reads).toBe(0);
  });
});

describe("binarySearch — O(log n)", () => {
  it("handles edge cases", () => {
    expect(binarySearch([], 5)).toBe(-1);
    expect(binarySearch([5], 5)).toBe(0);
    expect(binarySearch([5], 4)).toBe(-1);
    expect(binarySearch([-9, -3, 0, 4], -9)).toBe(0);
    expect(binarySearch([-9, -3, 0, 4], 4)).toBe(3);
    expect(binarySearch([-9, -3, 0, 4], 1)).toBe(-1);
  });
  it("finds some index of a duplicated value", () => {
    const a = [1, 2, 2, 2, 3];
    expect(a[binarySearch(a, 2)]).toBe(2);
  });
  it("agrees with linear search on random sorted inputs", () => {
    const rand = rng(42);
    for (let k = 0; k < 300; k++) {
      const n = Math.floor(rand() * 40);
      const a = Array.from({ length: n }, () => Math.floor(rand() * 50) - 25).sort((x, y) => x - y);
      const target = Math.floor(rand() * 60) - 30;
      const idx = binarySearch(a, target);
      if (a.includes(target)) expect(a[idx]).toBe(target);
      else expect(idx).toBe(-1);
      // The trace reaches the same conclusion and never exceeds the worst-case bound.
      const t = traceBinarySearch(a, target);
      expect(last(t).counters!.comparisons).toBeLessThanOrEqual(binarySearchWorstSteps(n));
      expect(last(t).state.result).toBe(
        idx === -1 ? "δεν βρέθηκε (-1)" : `βρέθηκε στη θέση ${idx}`,
      );
    }
  });
  it("worst case is ⌊log₂ n⌋ + 1 iterations (and is reached)", () => {
    expect(binarySearchWorstSteps(0)).toBe(0);
    expect(binarySearchWorstSteps(1)).toBe(1);
    expect(binarySearchWorstSteps(8)).toBe(4);
    expect(binarySearchWorstSteps(1_000_000)).toBe(20);
    for (const n of [1, 2, 7, 8, 16, 100]) {
      const a = Array.from({ length: n }, (_, i) => i * 2);
      // Searching for a value larger than everything forces the longest path.
      expect(last(traceBinarySearch(a, 10_000)).counters!.comparisons).toBe(
        binarySearchWorstSteps(n),
      );
    }
  });
});

describe("sum — O(n)", () => {
  it("sums including negatives and empty", () => {
    expect(sum([])).toBe(0);
    expect(sum([4])).toBe(4);
    expect(sum([3, -1, -2, 10])).toBe(10);
  });
  it("trace does exactly n additions and returns the same total", () => {
    const a = [5, -2, 9, 0, 1];
    const t = traceSum(a);
    expect(last(t).counters!.ops).toBe(a.length);
    expect(last(t).state.result).toBe(`άθροισμα = ${sum(a)}`);
    expect(t.length).toBe(a.length + 2);
  });
});

describe("hasDuplicatePair — O(n²)", () => {
  it("detects duplicates by position", () => {
    expect(hasDuplicatePair([])).toBe(false);
    expect(hasDuplicatePair([1])).toBe(false);
    expect(hasDuplicatePair([1, 1])).toBe(true);
    expect(hasDuplicatePair([3, -1, 4, -1])).toBe(true);
    expect(hasDuplicatePair([1, 2, 3])).toBe(false);
  });
  it("worst case compares all n(n-1)/2 pairs", () => {
    for (const n of [0, 1, 2, 5, 12]) {
      const a = Array.from({ length: n }, (_, i) => i);
      expect(last(traceHasDuplicatePair(a)).counters!.comparisons).toBe(pairComparisonsWorst(n));
    }
  });
  it("best case stops after the first comparison", () => {
    expect(last(traceHasDuplicatePair([4, 4, 1, 2, 3])).counters!.comparisons).toBe(1);
  });
  it("trace verdict matches the plain implementation (randomized)", () => {
    const rand = rng(7);
    for (let k = 0; k < 200; k++) {
      const a = Array.from({ length: Math.floor(rand() * 10) }, () => Math.floor(rand() * 12));
      const verdict = last(traceHasDuplicatePair(a)).line === "found";
      expect(verdict).toBe(hasDuplicatePair(a));
    }
  });
});

describe("growth helpers", () => {
  it("orders classes correctly for large n", () => {
    const n = 64;
    const vals = GROWTH.map((g) => g.log10f(n));
    for (let i = 1; i < vals.length; i++) expect(vals[i]).toBeGreaterThan(vals[i - 1]);
  });
  it("log10f is consistent with f where f is finite", () => {
    for (const g of GROWTH) {
      for (const n of [2, 10, 20]) expect(g.log10f(n)).toBeCloseTo(Math.log10(g.f(n)), 6);
    }
  });
  it("factorial and its log", () => {
    expect(factorial(0)).toBe(1);
    expect(factorial(5)).toBe(120);
    expect(() => factorial(-1)).toThrow();
    expect(log10Factorial(10)).toBeCloseTo(Math.log10(3628800), 9);
    expect(Number.isFinite(log10Factorial(1000))).toBe(true);
  });
  it("formats counts and durations", () => {
    expect(formatCount(1)).toBe("1");
    expect(formatCount(2 ** 64)).toBe("1,8 × 10¹⁹");
    expect(formatDuration(8)).toBe("1,0 s"); // 10^8 ops at 10^8 ops/s
    expect(formatDuration(1000)).toBe("περισσότερο από την ηλικία του σύμπαντος");
  });
});

import { findN0, maxNWithin, STEP_COUNTERS } from "@/lib/algorithms/big-o/bounds";

describe("bounds", () => {
  it("findN0 matches the algebra for 3n+10 ≤ c·n", () => {
    const f = (n: number) => 3 * n + 10;
    const g = (n: number) => n;
    expect(findN0(f, g, 4, 100)).toBe(10);
    expect(findN0(f, g, 5, 100)).toBe(5);
    expect(findN0(f, g, 4.5, 100)).toBe(7);
    expect(findN0(f, g, 3, 100)).toBeNull();
    expect(findN0(f, g, 13, 100)).toBe(1);
  });
  it("maxNWithin finds the 1-second limits quoted in the lesson table", () => {
    expect(maxNWithin("1", 8)).toBeNull();
    expect(maxNWithin("n", 8)).toBe(100_000_000);
    expect(maxNWithin("n2", 8)).toBe(10_000);
    expect(maxNWithin("2n", 8)).toBe(26);
    expect(maxNWithin("nfact", 8)).toBe(11);
    const nlogn = maxNWithin("nlogn", 8)!;
    expect(nlogn).toBeGreaterThan(4_000_000);
    expect(nlogn).toBeLessThan(5_000_000);
  });
  it("DoublingLab counts equal what the traces actually count", () => {
    for (const n of [1, 2, 4, 8, 16]) {
      const a = Array.from({ length: n }, (_, i) => i * 3);
      const counted = {
        first: last(traceFirst(a)).counters!.reads,
        binary: last(traceBinarySearch(a, 10_000)).counters!.comparisons,
        sum: last(traceSum(a)).counters!.ops,
        pairs: last(traceHasDuplicatePair(a)).counters!.comparisons,
      };
      for (const c of STEP_COUNTERS) expect(c.steps(n)).toBe(counted[c.key]);
    }
  });
});

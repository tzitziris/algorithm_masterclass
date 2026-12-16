import { describe, expect, it } from "vitest";
import { topkCode } from "@/content/code/top-k";
import {
  BIG,
  COUNTS,
  COSTS,
  count,
  K,
  LONG,
  LONG_K,
  prefixOf,
  RUNS,
  STREAM,
  TOPK_STEPS,
  topkCtx,
  WORDS,
} from "@/content/visual/top-k";
import { isHeap, valuesOf } from "@/lib/algorithms/binary-heaps/heap";
import {
  allWork,
  sortWork,
  topK,
  traceAll,
  traceAnswer,
  traceFrequent,
  traceTopK,
  traceWrong,
} from "@/lib/algorithms/top-k/topk";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** streams with repeats, the same ones every time */
const streams = Array.from({ length: 50 }, (_, i) =>
  Array.from({ length: 1 + (i % 17) }, (_, j) => ((j * 11 + i * 7) % 23) - 8),
);
const biggest = (xs: readonly number[], k: number) => [...xs].sort((a, b) => b - a).slice(0, k);
const smallest = (xs: readonly number[], k: number) => [...xs].sort((a, b) => a - b).slice(0, k);

describe("top-k", () => {
  it("keeps the k biggest (min-heap) or the k smallest (max-heap) of every stream", () => {
    for (const xs of streams)
      for (let k = 1; k <= Math.min(5, xs.length); k++) {
        const big = traceTopK(xs, k, "min").after;
        expect([...valuesOf(big.items)].sort((a, b) => b - a)).toEqual(biggest(xs, k));
        expect(isHeap(valuesOf(big.items), "min")).toBe(true);
        expect(big.items[0].value).toBe(biggest(xs, k)[k - 1]);
        const small = traceTopK(xs, k, "max").after;
        expect([...valuesOf(small.items)].sort((a, b) => a - b)).toEqual(smallest(xs, k));
        // every value has a fate, and the kept ones are exactly those still «in»
        expect(big.fate?.filter((f) => f === "in")).toHaveLength(k);
        expect(big.fate).toHaveLength(xs.length);
      }
  });

  it("the answer comes out in order, and the heap of everything agrees", () => {
    for (const xs of streams.filter((s) => s.length >= 3)) {
      const run = traceTopK(xs, 3);
      expect(traceAnswer(run.after).after.result).toEqual(biggest(xs, 3));
      expect(traceAll(xs, 3).after.result).toEqual(biggest(xs, 3));
      expect(topK(xs, 3).kept).toEqual(biggest(xs, 3));
    }
  });

  it("the wrong heap has to look at all k", () => {
    const run = traceWrong([9, 5, 2], 7);
    expect(count(run, "compares")).toBe(3);
    expect(run.trace.filter((t) => t.line === "wr-scan")).toHaveLength(2);
  });

  it("most frequent words", () => {
    const run = traceFrequent("x y x z y x w".split(" "), 2);
    expect(run.after.items.map((x) => x.id.slice(1)).sort()).toEqual(["x", "y"]);
    expect(run.counts.get("x")).toBe(3);
  });

  it("counts: sorting grows with log n, the heap of size k does not", () => {
    expect(COSTS).toHaveLength(30);
    expect(BIG.heap).toBeLessThan(BIG.all);
    expect(BIG.all).toBeLessThan(BIG.sort);
    expect(BIG.sort).toBeGreaterThan(COSTS[0].sort);
    expect(BIG.heap).toBeLessThanOrEqual(COSTS[0].heap);
    const xs = streams[16];
    expect(sortWork(xs)).toBeGreaterThan(0);
    expect(allWork(xs, 3)).toBeGreaterThan(0);
    // rising streams: every value enters
    expect(topK([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3).entered).toBe(7);
    expect(topK([10, 9, 8, 7, 6, 5, 4, 3, 2, 1], 3).entered).toBe(0);
  });
});

describe("Top-k story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect(RUNS.fill.after.items[0].value).toBe(2);
    expect(valuesOf(RUNS.fill.after.items)).toHaveLength(K);
    expect(RUNS.newcomer.after.items[0].value).toBe(5);
    expect(RUNS.newcomer.after.fate?.[2]).toBe("gone");
    expect(RUNS.drop.after.fate?.[4]).toBe("out");
    expect([...valuesOf(RUNS.last.after.items)].sort((a, b) => b - a)).toEqual([9, 8, 7]);
    expect(RUNS.last.after.items[0].value).toBe(7);
    expect(RUNS.answer.after.result).toEqual([9, 8, 7]);
    expect([...valuesOf(RUNS.long.after.items)].sort((a, b) => b - a)).toEqual(
      biggest(LONG, LONG_K),
    );
    expect(RUNS.long.trace.filter((t) => t.line === "tk-drop")).toHaveLength(6);
    expect([...valuesOf(RUNS.smallest.after.items)].sort((a, b) => a - b)).toEqual([1, 2, 5]);
    expect(RUNS.smallest.after.fate?.[5]).toBe("out");
    expect(COUNTS).toEqual([
      ["Α", 4],
      ["Β", 3],
      ["Γ", 2],
      ["Δ", 2],
      ["Ε", 1],
    ]);
    expect(RUNS.frequent.after.items.map((x) => x.id.slice(1)).sort()).toEqual(["Α", "Β"]);
    expect(RUNS.all.after.result).toEqual([9, 8, 7]);
    expect([STREAM.length, WORDS.length]).toEqual([6, 12]);
  });

  it("the answers of the practice questions", () => {
    const s = [4, 10, 3, 8, 12, 1, 9];
    const run = traceTopK(s, 3);
    expect(run.after.items[0].value).toBe(9);
    expect(run.after.fate?.filter((f) => f === "out")).toHaveLength(1);
    expect(
      topK(
        Array.from({ length: 100 }, (_, i) => i + 1),
        5,
      ).entered,
    ).toBe(95);
  });

  it("text is complete for every step", () => {
    TOPK_STEPS.forEach((step, k) => {
      const ctx = topkCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(TOPK_STEPS.map((_, k) => topkCtx(k).line));
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect([...lines].sort()).toEqual(
      [
        "al-build",
        "al-done",
        "al-pop",
        "fq-add",
        "fq-count",
        "fq-done",
        "fq-poll",
        "tk-cmp",
        "tk-done",
        "tk-drop",
        "tk-fill",
        "tk-loop",
        "tk-replace",
        "tk-sort",
        "wr-peek",
        "wr-scan",
        "wr-swap",
      ].sort(),
    );
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(topkCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

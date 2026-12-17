import { describe, expect, it } from "vitest";
import { medianCode } from "@/content/code/median-of-a-stream";
import {
  BIG,
  COSTS,
  count,
  LONG,
  MEDIAN_STEPS,
  medianCtx,
  prefixOf,
  RISING,
  RUNS,
  STREAM,
  TIMES,
} from "@/content/visual/median-of-a-stream";
import { HOLE, isHeap, levelsFor, valuesOf } from "@/lib/algorithms/binary-heaps/heap";
import {
  fixLevels,
  inversions,
  medianBySort,
  percentileBySort,
  runningMedians,
  runningPercentile,
  sizes,
  sortedArrayWork,
  traceMedian,
  traceNoBalance,
  tracePercentile,
  traceWrongLow,
  type MedianState,
} from "@/lib/algorithms/median-of-a-stream/median";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** streams with repeats, the same ones every time */
const streams = Array.from({ length: 60 }, (_, i) =>
  Array.from({ length: 1 + (i % 15) }, (_, j) => ((j * 13 + i * 7) % 29) - 9),
);
const prefixes = (xs: readonly number[], f: (ys: number[]) => number | undefined) =>
  xs.map((_, i) => f(xs.slice(0, i + 1)));
const answers = (run: { trace: { state: MedianState; line?: string }[] }, lines: string[]) =>
  run.trace.filter((t) => lines.includes(t.line!)).map((t) => t.state);

describe("median of a stream", () => {
  it("gives the median after every value, and keeps both rules", () => {
    for (const xs of streams) {
      const run = traceMedian(xs);
      expect(run.after.medians).toEqual(prefixes(xs, medianBySort));
      expect(runningMedians(xs).medians).toEqual(run.after.medians);
      for (const s of answers(run, ["md-even", "md-odd"])) {
        const [low, high] = [valuesOf(s.low.items), valuesOf(s.high.items)];
        expect(isHeap(low, "max") && isHeap(high, "min")).toBe(true);
        expect(Math.abs(low.length - high.length)).toBeLessThanOrEqual(1);
        if (low.length && high.length)
          expect(Math.max(...low)).toBeLessThanOrEqual(Math.min(...high));
      }
      // no hole is left behind, and every value is in exactly one half
      expect([...run.after.low.items, ...run.after.high.items].some((x) => x.id === HOLE.id)).toBe(
        false,
      );
      expect(sizes(run.after)[0] + sizes(run.after)[1]).toBe(xs.length);
    }
  });

  it("percentiles: the lower part keeps ⌈p · n / 100⌉ values", () => {
    for (const xs of streams)
      for (const p of [25, 75, 90]) {
        const run = tracePercentile(xs, p);
        expect(run.after.medians).toEqual(prefixes(xs, (ys) => percentileBySort(ys, p)));
        expect(runningPercentile(xs, p).answer).toBe(percentileBySort(xs, p));
        expect(sizes(run.after)[0]).toBe(Math.ceil((p * xs.length) / 100));
      }
  });

  it("the two traps give a wrong answer", () => {
    const wrong = traceWrongLow([5, 2, 1], [7, 8, 9]);
    expect(wrong.after.low.items[0].value).toBe(1);
    expect([wrong.after.median, wrong.after.truth, wrong.after.wrong]).toEqual([4, 6, true]);
    const nb = traceNoBalance([3, 5, 6, 8, 9, 11]);
    expect(sizes(nb.after)).toEqual([1, 5]);
    expect([nb.after.median, nb.after.truth]).toEqual([5, 7]);
    expect(nb.trace.some((t) => t.line === "md-move")).toBe(false);
  });

  it("counts: shifts of a sorted array, and work per value", () => {
    const brute = (xs: number[]) =>
      xs.reduce((c, x, i) => c + xs.slice(0, i).filter((y) => y > x).length, 0);
    for (const xs of streams) expect(inversions(xs)).toBe(brute(xs));
    expect(inversions([1, 2, 3])).toBe(0);
    expect(inversions([3, 2, 1])).toBe(3);
    expect(sortedArrayWork([3, 2, 1])).toBe(3 + 0 + 1 + 2);
    expect(COSTS).toHaveLength(30);
    expect(BIG.sorted).toBeGreaterThan(COSTS[0].sorted * 10);
    expect(BIG.heaps).toBeLessThan(BIG.sorted / 10);
    expect(BIG.heaps).toBeLessThan(COSTS[0].heaps * 2);
  });

  it("levels: the tree is drawn big enough for every step of a run", () => {
    for (const run of Object.values(RUNS))
      for (const t of run.trace)
        expect(t.state.levels!).toBeGreaterThanOrEqual(
          levelsFor(Math.max(t.state.low.items.length, t.state.high.items.length)),
        );
    expect(fixLevels(traceMedian([1, 2, 3, 4, 5, 6, 7, 8])).after.levels).toBe(3);
  });
});

describe("Median story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect(STREAM).toEqual([5, 2, 8, 1, 9, 7]);
    expect(RUNS.first.after.median).toBe(5);
    expect([valuesOf(RUNS.two.after.low.items), valuesOf(RUNS.two.after.high.items)]).toEqual([
      [2],
      [5],
    ]);
    expect(RUNS.two.after.median).toBe(3.5);
    expect(RUNS.side.after.median).toBe(5);
    expect(sizes(RUNS.side.after)).toEqual([1, 2]);
    expect(RUNS.even.after.median).toBe(3.5);
    expect(sizes(RUNS.lopsided.after)).toEqual([2, 3]);
    expect(RUNS.lopsided.after.median).toBe(5);
    expect(RUNS.across.after.median).toBe(6);
    expect(valuesOf(RUNS.across.after.low.items)[0]).toBe(5);
    expect(valuesOf(RUNS.across.after.high.items)[0]).toBe(7);
    expect(count(RUNS.across, "moves")).toBe(2);
    // 7 climbs over 8 before 5 crosses
    const climb = RUNS.across.trace.find(
      (t) => t.line === "md-high" && t.message.includes("7 < 8"),
    );
    expect(climb).toBeDefined();
    expect(RUNS.long.after.medians).toEqual(prefixes(LONG, medianBySort));
    expect([RUNS.wrong.after.median, RUNS.wrong.after.truth]).toEqual([4, 6]);
    expect(RISING).toEqual([3, 5, 6, 8, 9, 11]);
    expect([RUNS.nobalance.after.median, RUNS.nobalance.after.truth]).toEqual([5, 7]);
    expect(RUNS.percentile.after.median).toBe(120);
    expect(sizes(RUNS.percentile.after)).toEqual([6, 2]);
    expect(RUNS.percentile.after.median).toBe(percentileBySort(TIMES, 75));
    expect(Math.round(BIG.sorted)).toBeGreaterThan(700);
  });

  it("the answers of the practice questions", () => {
    expect(traceMedian([4, 1, 7, 3, 9]).after.medians).toEqual([4, 2.5, 4, 3.5, 4]);
    const side = traceMedian([1, 3, 6, 8, 9, 7]);
    expect(side.after.medians.at(-1)).toBe(6.5);
    expect(runningMedians([1, 2, 3, 4, 5, 6]).moves).toBe(2);
    expect(sizes(tracePercentile([1, 2, 3, 4, 5, 6, 7, 8], 75).after)[0]).toBe(6);
  });

  it("text is complete for every step", () => {
    MEDIAN_STEPS.forEach((step, k) => {
      const ctx = medianCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined|μισού μισ/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(MEDIAN_STEPS.map((_, k) => medianCtx(k).line));
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect([...lines].sort()).toEqual(
      [
        "md-check",
        "md-cmp",
        "md-even",
        "md-high",
        "md-low",
        "md-move",
        "md-odd",
        "nb-miss",
        "nb-push",
        "pc-move",
        "pc-push",
        "pc-read",
        "pc-want",
        "wr-push",
        "wr-read",
      ].sort(),
    );
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(medianCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

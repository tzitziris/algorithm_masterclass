import { describe, expect, it } from "vitest";
import { maxSubarrayCode } from "@/content/code/maximum-subarray";
import {
  CODE_PREFIX,
  msCtx,
  MS_STEPS,
  NEGATIVE,
  ROW,
  STORY_TRACE,
} from "@/content/visual/maximum-subarray";
import {
  maxSubarrayBrute,
  stretchCount,
  traceKadane,
  traceRise,
} from "@/lib/algorithms/maximum-subarray/kadane";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("Kadane and the staircase", () => {
  it("both agree with brute force on random rows (all-negative included)", () => {
    const rand = rng(8);
    for (let t = 0; t < 400; t++) {
      const n = 1 + Math.floor(rand() * 12);
      const shift = t % 4 === 0 ? -12 : -6;
      const a = Array.from({ length: n }, () => Math.floor(rand() * 13) + shift);
      const k = traceKadane(a);
      const brute = maxSubarrayBrute(a);
      expect(k.best).toBe(brute);
      expect(a.slice(k.bestRange[0], k.bestRange[1] + 1).reduce((x, y) => x + y, 0)).toBe(brute);
      expect(traceRise(a).best).toBe(brute);
    }
  });

  it("story: runs 3, −1 (dropped), 5, 3, 7, 1, 2 and best 7 on 5, −2, 4", () => {
    expect(STORY_TRACE.map((s) => s.state.dp[s.state.i])).toEqual([3, -1, 5, 3, 7, 1, 2]);
    expect(STORY_TRACE.map((s) => s.line)).toEqual([
      "best",
      "drop",
      "best",
      "add",
      "best",
      "add",
      "add",
    ]);
    const end = STORY_TRACE[STORY_TRACE.length - 1].state;
    expect(end.best).toBe(7);
    expect(end.bestRange).toEqual([2, 4]);
    expect(stretchCount(ROW.length)).toBe(28);
  });

  it("all negative: the best is the largest element, never 0", () => {
    const r = traceKadane(NEGATIVE);
    expect(r.best).toBe(Math.max(...NEGATIVE));
    expect(r.trace.every((s) => s.state.dropped)).toBe(true);
  });
});

describe("Maximum Subarray story", () => {
  it("steps 2–6 are consecutive slices of the story run", () => {
    const cells = MS_STEPS.filter((s) => s.kind === "kadane").map((s) => s.cells!);
    expect(cells.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i))).toEqual(
      ROW.map((_, i) => i),
    );
  });

  it("text is complete for every step", () => {
    MS_STEPS.forEach((step, k) => {
      const v = step.view(msCtx(k));
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
    });
    const neg = MS_STEPS.findIndex((s) => s.kind === "negative");
    expect(MS_STEPS[neg].view(msCtx(neg)).body[1]).toContain("**−1**");
    const rise = MS_STEPS.findIndex((s) => s.kind === "rise");
    expect(msCtx(rise).best).toBe(7);
  });

  it("every trace line exists in all four languages of the code panel", () => {
    const runs: [string, string[]][] = [
      ["kd", [...traceKadane(ROW).trace, ...traceKadane(NEGATIVE).trace].map((s) => s.line!)],
      ["pr", [...traceRise(ROW).trace, ...traceRise(NEGATIVE).trace].map((s) => s.line!)],
    ];
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(maxSubarrayCode[lang]!);
      for (const p of new Set(Object.values(CODE_PREFIX))) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const [p, lines] of runs)
        for (const l of new Set(lines))
          expect(labels[`${p}-${l}`], `${lang} ${p}-${l}`).toBeDefined();
    }
  });
});

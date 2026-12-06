import { describe, expect, it } from "vitest";
import { alivePairs, pairStatus } from "@/components/viz/two-pointers/PairGrid";
import { twoPointersCode } from "@/content/code/two-pointers";
import {
  CODE_PREFIX,
  DUPES,
  ROW,
  STORY_TRACE,
  TARGET,
  TARGETS,
  tpCtx,
  TP_STEPS,
} from "@/content/visual/two-pointers";
import {
  bruteLooks,
  pairCount,
  traceDedupe,
  tracePairSum,
  traceReverse,
} from "@/lib/algorithms/two-pointers/pointers";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const last = <T>(xs: T[]) => xs[xs.length - 1];
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("pair sum", () => {
  it("agrees with brute force on random sorted arrays and never needs more than n − 1 looks", () => {
    const rand = rng(7);
    for (let k = 0; k < 300; k++) {
      const n = 2 + Math.floor(rand() * 11);
      const a = Array.from({ length: n }, () => Math.floor(rand() * 30) - 8).sort((x, y) => x - y);
      const target = Math.floor(rand() * 50) - 15;
      const r = tracePairSum(a, target);
      const exists = a.some((x, i) => a.some((y, j) => i < j && x + y === target));
      expect(r.found !== null).toBe(exists);
      if (r.found) expect(a[r.found[0]] + a[r.found[1]]).toBe(target);
      expect(r.looks).toBeLessThanOrEqual(n - 1);
    }
  });

  it("every look cuts a whole row or column, and the solution is never cut", () => {
    const r = tracePairSum(ROW, TARGET);
    const end = last(r.trace).state;
    expect(end.found).toEqual([1, 4]);
    expect(pairStatus(end, 1, 4)).toBe("hit");
    // 21 pairs − cut pairs = still possible; cuts were 6 (col 6) + 5 (row 0) + 4 (col 5)
    expect(alivePairs(end)).toBe(21 - 6 - 5 - 4);
    const miss = tracePairSum(ROW, 26);
    expect(miss.found).toBeNull();
    expect(alivePairs(last(miss.trace).state)).toBe(0);
  });

  it("story: four looks 16, 13, 16, 14 like the explanation", () => {
    expect(STORY_TRACE.map((s) => s.state.sum)).toEqual([16, 13, 16, 14]);
    expect(STORY_TRACE.map((s) => s.line)).toEqual(["right", "left", "right", "found"]);
    expect(pairCount(ROW.length)).toBe(21);
    expect(bruteLooks(ROW, TARGET)).toBeGreaterThan(4);
  });
});

describe("reverse and dedupe", () => {
  it("reverse swaps ⌊n/2⌋ times and reverses", () => {
    for (let n = 1; n <= 10; n++) {
      const a = Array.from({ length: n }, (_, k) => k * 3);
      const t = traceReverse(a);
      expect(last(t).state.values).toEqual([...a].reverse());
      expect(last(t).counters!.swaps).toBe(Math.floor(n / 2));
      expect(last(t).state.settled.sort((x, y) => x - y)).toEqual(a.map((_, k) => k));
    }
  });

  it("dedupe keeps each value once, in order, with one write per distinct value", () => {
    const rand = rng(3);
    for (let k = 0; k < 200; k++) {
      const a = Array.from({ length: 1 + Math.floor(rand() * 12) }, () =>
        Math.floor(rand() * 6),
      ).sort((x, y) => x - y);
      const d = traceDedupe(a);
      const uniq = [...new Set(a)];
      expect(last(d.trace).state.values.slice(0, d.length)).toEqual(uniq);
      expect(last(d.trace).counters!.writes).toBe(uniq.length);
      expect(last(d.trace).counters!.reads).toBe(a.length);
    }
  });
});

describe("Two Pointers story", () => {
  it("look steps show consecutive looks of the story run", () => {
    const looks = TP_STEPS.filter((s) => s.kind === "look").map((s) => s.look);
    expect(looks).toEqual([0, 1, 2]);
    const k = TP_STEPS.findIndex((s) => s.id === "right-in");
    const ctx = tpCtx(k);
    expect(ctx.idle.mode === "pair" && ctx.idle.s.out).toEqual([6]);
  });

  it("text is complete for every step and every target", () => {
    TP_STEPS.forEach((step, k) => {
      for (const t of step.kind === "found" ? TARGETS : [TARGET]) {
        const v = step.view(tpCtx(k, t));
        const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
          .filter(Boolean)
          .join(" ");
        expect(all, `${step.id} t=${t}`).not.toMatch(/NaN|undefined|Infinity|\[object/);
      }
    });
  });

  it("quotes the counts the traces produced", () => {
    const f = TP_STEPS.findIndex((s) => s.kind === "found");
    expect(TP_STEPS[f].view(tpCtx(f, 14)).body[1]).toContain("**4** ματιές");
    expect(TP_STEPS[f].view(tpCtx(f, 26)).body[0]).toContain("δεν υπάρχει");
    const d = TP_STEPS.findIndex((s) => s.kind === "dedupe");
    expect(tpCtx(d).unique).toBe(new Set(DUPES).size);
    const r = TP_STEPS.findIndex((s) => s.kind === "reverse");
    expect(tpCtx(r).counters.swaps).toBe(3);
  });

  it("every trace line exists in all four languages of the code panel", () => {
    const runs: [string, string[]][] = [
      ["ps", [...tracePairSum(ROW, 14).trace, ...tracePairSum(ROW, 26).trace].map((s) => s.line!)],
      ["rv", traceReverse(ROW).map((s) => s.line!)],
      ["dd", traceDedupe(DUPES).trace.map((s) => s.line!)],
    ];
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(twoPointersCode[lang]!);
      for (const p of new Set(Object.values(CODE_PREFIX))) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const [p, lines] of runs)
        for (const l of lines) expect(labels[`${p}-${l}`], `${lang} ${p}-${l}`).toBeDefined();
    }
  });
});

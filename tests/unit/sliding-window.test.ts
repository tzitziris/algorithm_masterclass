import { describe, expect, it } from "vitest";
import { slidingWindowCode } from "@/content/code/sliding-window";
import {
  CODE_PREFIX,
  K,
  ROW,
  STORY_TRACE,
  STRINGS,
  swCtx,
  SW_STEPS,
} from "@/content/visual/sliding-window";
import {
  longestUniqueBrute,
  naiveOps,
  slidingOps,
  traceFixedWindow,
  traceLongestUnique,
} from "@/lib/algorithms/sliding-window/window";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const last = <T>(xs: T[]) => xs[xs.length - 1];
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("fixed window", () => {
  it("window sums equal summing every window from scratch (randomized)", () => {
    const rand = rng(5);
    for (let t = 0; t < 300; t++) {
      const n = 1 + Math.floor(rand() * 12);
      const a = Array.from({ length: n }, () => Math.floor(rand() * 21) - 6);
      const k = 1 + Math.floor(rand() * n);
      const r = traceFixedWindow(a, k);
      const expected = Array.from({ length: n - k + 1 }, (_, i) =>
        a.slice(i, i + k).reduce((x, y) => x + y, 0),
      );
      expect(r.sums).toEqual(expected);
      expect(r.best).toBe(Math.max(...expected));
      expect(r.sums[r.bestAt]).toBe(r.best);
      expect(r.ops).toBe(slidingOps(n, k));
    }
  });

  it("story: 13, 10, 16, 12, 17 with best 17 at 8, 3, 6", () => {
    const r = traceFixedWindow(ROW, K);
    expect(r.sums).toEqual([13, 10, 16, 12, 17]);
    expect(ROW.slice(r.bestAt, r.bestAt + K)).toEqual([8, 3, 6]);
    expect(STORY_TRACE[K].state.formula).toBe("13 − 4 + 1 = 10");
    expect(naiveOps(7, 3)).toBe(15);
    expect(slidingOps(7, 3)).toBe(11);
  });

  it("each value enters once and leaves at most once", () => {
    const r = traceFixedWindow(ROW, 4);
    const entered = r.trace.map((s) => s.state.entering).filter((x) => x !== undefined);
    const left = r.trace.map((s) => s.state.leaving).filter((x) => x !== undefined);
    expect(entered).toEqual(ROW.map((_, i) => i));
    expect(left).toEqual([0, 1, 2]);
  });
});

describe("variable window", () => {
  it("longest run without repeats matches brute force; shrinks ≤ n", () => {
    const rand = rng(9);
    const alphabet = "abcde";
    for (let t = 0; t < 300; t++) {
      const s = Array.from(
        { length: Math.floor(rand() * 13) },
        () => alphabet[Math.floor(rand() * 5)],
      ).join("");
      const r = traceLongestUnique(s);
      expect(r.best).toBe(longestUniqueBrute(s));
      const end = r.trace.length ? last(r.trace).counters! : { grows: 0, shrinks: 0 };
      expect(end.grows).toBe(s.length);
      expect(end.shrinks).toBeLessThanOrEqual(s.length);
      for (const st of r.trace) {
        const w = st.state.chars.slice(st.state.left, st.state.right + 1);
        if (st.state.action === "grow") expect(new Set(w).size).toBe(w.length);
      }
    }
  });

  it("presets give the classic answers", () => {
    expect(STRINGS.map((s) => traceLongestUnique(s).best)).toEqual([3, 3, 1, 6]);
  });
});

describe("Sliding Window story", () => {
  it("steps 2–5 are consecutive slices of the story run", () => {
    const slices = [1, 2, 3, 4].map((k) => swCtx(k));
    expect(slices[0].micro).toHaveLength(K);
    expect(slices[1].idle.mode === "fixed" && slices[1].idle.s.sum).toBe(10);
    expect(slices[2].idle.mode === "fixed" && slices[2].idle.s.best).toBe(16);
    expect(slices[3].idle.mode === "fixed" && slices[3].idle.s.best).toBe(17);
    expect(slices[3].micro).toHaveLength(2);
  });

  it("text is complete for every step, every k and every preset", () => {
    SW_STEPS.forEach((step, i) => {
      const ks = step.kind === "cost" ? ROW.map((_, j) => j + 1) : [K];
      const texts = step.kind === "variable" ? [...STRINGS] : [STRINGS[0]];
      for (const k of ks)
        for (const t of texts) {
          const v = step.view(swCtx(i, k, t));
          const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
            .filter(Boolean)
            .join(" ");
          expect(all, `${step.id} k=${k} t=${t}`).not.toMatch(/NaN|undefined|Infinity|\[object/);
        }
    });
  });

  it("cost step quotes real operation counts", () => {
    const c = SW_STEPS.findIndex((s) => s.kind === "cost");
    const ctx = swCtx(c, 5);
    expect(ctx.counters.ops).toBe(slidingOps(7, 5));
    expect(SW_STEPS[c].view(ctx).body[1]).toContain(`**${slidingOps(7, 5)}**`);
    expect(SW_STEPS[c].view(ctx).body[1]).toContain(`**${naiveOps(7, 5)}**`);
  });

  it("every trace line exists in all four languages of the code panel", () => {
    const runs: [string, string[]][] = [
      ["fw", traceFixedWindow(ROW, K).trace.map((s) => s.line!)],
      ["vw", STRINGS.flatMap((s) => traceLongestUnique(s).trace.map((t) => t.line!))],
    ];
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(slidingWindowCode[lang]!);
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

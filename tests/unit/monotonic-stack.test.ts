import { describe, expect, it } from "vitest";
import { parseValues } from "@/components/viz/monotonic-stack/MSLab";
import { monotonicCode } from "@/content/code/monotonic-stack";
import {
  COSTS,
  MAIN_COUNTS,
  MS_STEPS,
  msCtx,
  prefixOf,
  RUNS,
  TEMPS,
  VALUES,
  VARIANTS,
} from "@/content/visual/monotonic-stack";
import {
  countComparisons,
  nearest,
  traceNextGreater,
  traceScan,
} from "@/lib/algorithms/monotonic-stack/monotonic";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
function* arrays(count: number) {
  const rand = rng(26);
  for (let t = 0; t < count; t++)
    yield Array.from({ length: 1 + Math.floor(rand() * 10) }, () => 1 + Math.floor(rand() * 9));
}

describe("next greater element", () => {
  it("stack and scan both agree with the definition, ties included", () => {
    for (const a of arrays(500)) {
      const ref = nearest(a, "next", "greater");
      expect(traceNextGreater(a).after.ans, a.join()).toEqual(ref);
      expect(traceScan(a).after.ans, a.join()).toEqual(ref);
    }
  });

  it("the stack never increases, holds exactly the unanswered, and work is linear", () => {
    for (const a of arrays(300)) {
      const run = traceNextGreater(a);
      for (const { state: s, line } of run.trace) {
        const v = s.stack.map((k) => a[k]);
        expect(v).toEqual([...v].sort((x, y) => y - x));
        if (line === "ng-push") {
          const unanswered = s.ans.flatMap((x, k) => (x === undefined && k <= s.i! ? [k] : []));
          expect(s.stack).toEqual(unanswered);
        }
      }
      const c = run.trace.at(-1)!.counters!;
      expect(c.push).toBe(a.length);
      expect(c.pop).toBeLessThanOrEqual(a.length - 1);
      expect(c.cmp).toBeLessThan(2 * a.length);
      const n = countComparisons(a);
      expect(n.stack).toBe(c.cmp);
      expect(n.scan).toBe(traceScan(a).trace.at(-1)!.counters!.cmp);
    }
  });

  it("everything between an element and its answer is not taller, so its line of sight is clear", () => {
    for (const a of arrays(200))
      traceNextGreater(a).after.ans.forEach((j, k) => {
        if (j === null || j === undefined) return;
        for (let m = k + 1; m < j; m++) expect(a[m]).toBeLessThanOrEqual(a[k]);
        expect(a[j]).toBeGreaterThan(a[k]);
      });
  });

  it("story numbers", () => {
    expect(VALUES).toEqual([6, 4, 2, 5, 3, 9, 7]);
    expect(RUNS.main.after.ans).toEqual([5, 3, 3, 5, 5, null, null]);
    expect(RUNS.main.after.stack.map((k) => VALUES[k])).toEqual([9, 7]);
    expect(MAIN_COUNTS).toEqual({ cmp: 10, push: 7, pop: 5 });
    expect(COSTS[2]).toEqual({ n: 1000, scan: 499500, stack: 999 });
    const days = RUNS.days.after.ans.map((j, k) => (j === null ? 0 : j! - k));
    expect(TEMPS).toHaveLength(6);
    expect(days).toEqual([5, 2, 1, 2, 1, 0]);
    expect(VARIANTS[0].values).toEqual(["9", "5", "5", "9", "9", "—", "—"]);
    expect(VARIANTS[2].values).toEqual(["—", "6", "4", "6", "5", "—", "9"]);
  });

  it("lab input", () => {
    expect(parseValues("3, 7 5;1")).toEqual({ ok: true, value: [3, 7, 5, 1] });
    for (const bad of ["", "4", "1,2,x", "0,3", "1.5,2", "1,2,3,4,5,6,7,8,9,1"])
      expect(parseValues(bad).ok, bad).toBe(false);
  });
});

describe("Monotonic Stack story", () => {
  it("steps 3–7 are consecutive slices of the one run", () => {
    const slices = MS_STEPS.filter((s) => s.from !== undefined);
    expect(slices).toHaveLength(5);
    expect(slices[0].from).toBe(0);
    slices.slice(1).forEach((s, k) => expect(s.from).toBe(slices[k].to));
    expect(slices.at(-1)!.to).toBe(RUNS.main.trace.length - 1);
    const stacks = slices.map((s) => RUNS.main.trace[s.to!].state.stack.map((k) => VALUES[k]));
    expect(stacks).toEqual([[6], [6, 4, 2], [6, 5], [9], [9, 7]]);
  });

  it("text is complete for every step", () => {
    MS_STEPS.forEach((step, k) => {
      const ctx = msCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set<string>();
    for (const r of Object.values(RUNS)) for (const s of r.trace) lines.add(s.line!);
    expect(lines.size).toBe(6 + 6 + 4);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(monotonicCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

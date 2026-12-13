import { describe, expect, it } from "vitest";
import { monotonicQueueCode } from "@/content/code/monotonic-queue";
import {
  COSTS,
  K,
  MAIN_COUNTS,
  MQ_STEPS,
  mqCtx,
  prefixOf,
  RUNS,
  SCAN_CMP,
  VALUES,
} from "@/content/visual/monotonic-queue";
import {
  countWindowComparisons,
  traceWindow,
  traceWindowScan,
  windowBest,
} from "@/lib/algorithms/monotonic-queue/window";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
function* inputs(count: number): Generator<[number[], number]> {
  const rand = rng(27);
  for (let t = 0; t < count; t++) {
    const a = Array.from({ length: 1 + Math.floor(rand() * 10) }, () => 1 + Math.floor(rand() * 9));
    yield [a, 1 + Math.floor(rand() * a.length)];
  }
}

describe("sliding window maximum and minimum", () => {
  it("deque and scan agree with the definition for every window size, ties included", () => {
    for (const [a, k] of inputs(500)) {
      for (const goal of ["max", "min"] as const) {
        const run = traceWindow(a, k, goal);
        expect(
          run.after.out.map((j) => a[j]),
          `${goal} ${a.join()} k=${k}`,
        ).toEqual(windowBest(a, k, goal));
      }
      expect(traceWindowScan(a, k).after.out.map((j) => a[j])).toEqual(windowBest(a, k, "max"));
    }
  });

  it("the deque is strictly monotonic, inside the window, and whoever is missing was beaten by someone newer", () => {
    for (const [a, k] of inputs(300)) {
      for (const { state: s, line } of traceWindow(a, k).trace) {
        if (line !== "mq-push") continue;
        for (let x = 1; x < s.d.length; x++) {
          expect(s.d[x]).toBeGreaterThan(s.d[x - 1]);
          expect(a[s.d[x]]).toBeLessThan(a[s.d[x - 1]]);
        }
        expect(s.d[0]).toBeGreaterThan(s.i! - k);
        expect(s.d.length).toBeLessThanOrEqual(k);
        for (let j = s.win![0]; j <= s.i!; j++)
          if (!s.d.includes(j)) expect(s.d.some((x) => x > j && a[x] >= a[j])).toBe(true);
      }
    }
  });

  it("work is linear whatever k is, and the counting version matches the trace", () => {
    for (const [a, k] of inputs(300)) {
      const c = traceWindow(a, k).trace.at(-1)!.counters!;
      expect(c.push).toBe(a.length);
      expect(c.pop).toBeLessThan(a.length);
      expect(c.cmp).toBeLessThan(2 * a.length);
      const n = countWindowComparisons(a, k);
      expect(n.deque).toBe(c.cmp);
      expect(n.scan).toBe(traceWindowScan(a, k).trace.at(-1)!.counters!.cmp);
    }
    for (const c of COSTS) expect(c.deque).toBeLessThan(2000);
    expect(COSTS.at(-1)!.scan).toBe(249999);
  });

  it("story: the maximum expires at index 5, two leave at once at index 6", () => {
    expect(K).toBe(3);
    expect(RUNS.main.after.out.map((j) => VALUES[j])).toEqual([7, 7, 7, 3, 6]);
    expect(RUNS.min.after.out.map((j) => VALUES[j])).toEqual([2, 2, 1, 1, 1]);
    const expired = RUNS.main.trace.filter((t) => t.line === "mq-old").map((t) => t.state);
    expect(expired.map((s) => [s.i, VALUES[s.expired!]])).toEqual([
      [5, 7],
      [6, 3],
    ]);
    expect(RUNS.main.trace.filter((t) => t.line === "mq-pop" && t.state.i === 6)).toHaveLength(1);
    expect(MAIN_COUNTS).toEqual({ cmp: 8, push: 7, pop: 6 });
    expect(SCAN_CMP).toBe(10);
  });
});

describe("Monotonic Queue story", () => {
  it("steps 3–7 are consecutive slices of the one run", () => {
    const slices = MQ_STEPS.filter((s) => s.from !== undefined);
    expect(slices).toHaveLength(5);
    expect(slices[0].from).toBe(0);
    slices.slice(1).forEach((s, k) => expect(s.from).toBe(slices[k].to));
    expect(slices.at(-1)!.to).toBe(RUNS.main.trace.length - 1);
    const deques = slices.map((s) => RUNS.main.trace[s.to!].state.d.map((j) => VALUES[j]));
    expect(deques).toEqual([[4, 2], [7], [7, 3, 1], [3, 2], [6]]);
  });

  it("text is complete for every step", () => {
    MQ_STEPS.forEach((step, k) => {
      const ctx = mqCtx(k);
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
    lines.add("mn-old");
    expect(lines.size).toBe(8 + 8 + 3);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(monotonicQueueCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

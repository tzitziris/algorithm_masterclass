import { describe, expect, it } from "vitest";
import { buildCode } from "@/content/code/building-a-heap";
import {
  BIG,
  BUILD_STEPS,
  buildCtx,
  count,
  COSTS,
  FALLING,
  MAX_FROM,
  prefixOf,
  RUNS,
  START,
} from "@/content/visual/building-a-heap";
import {
  depthOf,
  isHeap,
  itemsOf,
  plainHeap,
  traceInserts,
  valuesOf,
  type Kind,
} from "@/lib/algorithms/binary-heaps/heap";
import {
  brokenEdges,
  budget,
  floyd,
  heightAt,
  insertBudget,
  lastParent,
  traceAudit,
  traceBudget,
  traceBuild,
  traceLeaves,
} from "@/lib/algorithms/building-a-heap/build";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** small arrays with repeats, the same ones every time */
const arrays = Array.from({ length: 60 }, (_, i) =>
  Array.from({ length: 1 + (i % 16) }, (_, k) => ((k * 13 + i * 7) % 17) - 5),
);
const KINDS: Kind[] = ["min", "max"];
const sorted = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);

describe("building a heap", () => {
  it("the build makes a heap of the same values, within the height budget", () => {
    for (const values of arrays)
      for (const kind of KINDS) {
        const run = traceBuild(itemsOf(values), kind);
        const after = valuesOf(run.after.items);
        expect(isHeap(after, kind)).toBe(true);
        expect(sorted(after)).toEqual(sorted(values));
        expect(count(run, "swaps")).toBeLessThanOrEqual(budget(values.length));
        expect(after).toEqual(floyd(values, kind).a);
      }
  });

  it("the phases one after the other give the same heap and counters as one run", () => {
    for (const values of arrays.filter((v) => v.length > 3)) {
      let items = itemsOf(values);
      let start = { compares: 0, swaps: 0 };
      for (let i = lastParent(values.length); i >= 0; i--) {
        const run = traceBuild(items, "min", { from: i, to: i, start });
        items = run.after.items;
        start = { compares: count(run, "compares"), swaps: count(run, "swaps") };
      }
      const whole = traceBuild(itemsOf(values), "min");
      expect(valuesOf(items)).toEqual(valuesOf(whole.after.items));
      expect(start).toEqual({ compares: count(whole, "compares"), swaps: count(whole, "swaps") });
    }
  });

  it("budgets: the sum of the heights is n minus the ones of n, the sum of the depths for pushes", () => {
    for (let n = 1; n <= 300; n++) {
      let [h, d] = [0, 0];
      for (let i = 0; i < n; i++) {
        h += heightAt(n, i);
        d += depthOf(i);
      }
      expect(budget(n)).toBe(h);
      expect(insertBudget(n)).toBe(d);
      expect(budget(n)).toBeLessThan(n);
    }
    // the falling array is the worst case for both
    for (const n of [7, 15, 31, 100]) {
      const falling = Array.from({ length: n }, (_, i) => n - i);
      expect(count(traceBuild(itemsOf(falling), "min"), "swaps")).toBeLessThanOrEqual(budget(n));
      expect(count(traceInserts(falling, "min"), "swaps")).toBe(insertBudget(n));
    }
  });

  it("audit, leaves and the wrong order", () => {
    for (const values of arrays) {
      expect(traceAudit(itemsOf(values), "min").after.broken).toEqual(brokenEdges(values, "min"));
      const leaves = traceLeaves(itemsOf(values), "min");
      expect(leaves.after.done).toBe(lastParent(values.length) + 1);
      const wrong = traceBuild(itemsOf(values), "min", { topDown: true });
      expect(wrong.after.answer).toBe(isHeap(valuesOf(wrong.after.items), "min"));
    }
    expect(arrays.some((v) => !traceBuild(itemsOf(v), "min", { topDown: true }).after.answer)).toBe(
      true,
    );
  });

  it("the work of the chart comes from real runs", () => {
    expect(COSTS).toHaveLength(30);
    expect(BIG.n).toBe(3000);
    expect(BIG.build).toBeLessThan(4);
    expect(BIG.worst).toBeGreaterThan(4 * BIG.build);
    expect(COSTS[0].worst).toBeLessThan(BIG.worst);
    const h = plainHeap();
    for (const x of [3, 1, 2]) h.push(x);
    expect(h.pop()).toBe(1);
  });
});

describe("Building a heap story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect(RUNS.tree.after.broken).toHaveLength(5);
    expect(RUNS.leaves.after.done).toBe(3);
    expect(valuesOf(RUNS.last.after.items)).toEqual([9, 7, 4, 3, 5, 8]);
    expect(valuesOf(RUNS.back.after.items)).toEqual([9, 3, 4, 7, 5, 8]);
    expect(valuesOf(RUNS.root.after.items)).toEqual([3, 5, 4, 7, 9, 8]);
    expect(count(RUNS.root, "swaps")).toBe(4);
    expect(count(RUNS.whole, "swaps")).toBe(11);
    expect(count(RUNS.inserts, "swaps")).toBe(34);
    expect(budget(15)).toBe(11);
    expect(RUNS.wrong.after.answer).toBe(false);
    expect(RUNS.wrong.after.broken).toEqual([1, 2]);
    expect(RUNS.budget.after.badges?.[0]).toBe("3");
    expect(valuesOf(RUNS.max.after.items)).toEqual([9, 7, 8, 3, 5, 4]);
    expect(count(RUNS.max, "swaps")).toBe(4);
    expect([START.length, FALLING.length, MAX_FROM.length]).toEqual([6, 15, 6]);
    expect(budget(1_000_000)).toBeLessThan(1_000_000);
    expect(insertBudget(1_000_000)).toBe(17_951_445);
  });

  it("the answers of the practice questions", () => {
    expect(lastParent(10)).toBe(4);
    expect(valuesOf(traceBuild(itemsOf([5, 4, 3, 2, 1]), "min").after.items)).toEqual([
      1, 2, 3, 5, 4,
    ]);
    expect(budget(8)).toBe(7);
    const falling = itemsOf(FALLING);
    expect(valuesOf(traceBuild(falling, "min").after.items)).not.toEqual(
      valuesOf(traceInserts(FALLING, "min").after.items),
    );
  });

  it("text is complete for every step", () => {
    BUILD_STEPS.forEach((step, k) => {
      const ctx = buildCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(BUILD_STEPS.map((_, k) => buildCtx(k).line));
    const extra = [traceBuild(itemsOf([1, 2, 3]), "min"), traceBudget(itemsOf([1]), "min")];
    for (const r of [...Object.values(RUNS), ...extra]) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(2 + 3 + 4 + 2 + 1 + 3);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(buildCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

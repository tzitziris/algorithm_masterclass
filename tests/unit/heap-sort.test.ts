import { describe, expect, it } from "vitest";
import { sortCode } from "@/content/code/heap-sort";
import {
  BIG,
  BUILT,
  COSTS,
  count,
  K,
  LONG,
  PLAIN,
  prefixOf,
  RISING,
  RUNS,
  SORT_STEPS,
  SORTED,
  sortCtx,
  START,
  TIED,
} from "@/content/visual/heap-sort";
import { isHeap, itemsOf, siftDown, recorder, valuesOf } from "@/lib/algorithms/binary-heaps/heap";
import { traceBuild } from "@/lib/algorithms/building-a-heap/build";
import {
  heapSort,
  insertionCompares,
  keepsOrder,
  mergeSortCompares,
  staleOf,
  traceHeapSort,
} from "@/lib/algorithms/heap-sort/heapsort";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** arrays with repeats, the same ones every time */
const arrays = Array.from({ length: 80 }, (_, i) =>
  Array.from({ length: i % 17 }, (_, j) => ((j * 13 + i * 7) % 23) - 8),
);
const rising = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);

describe("heap sort", () => {
  it("sorts every array, in both directions, and the plain version agrees with the trace", () => {
    for (const xs of arrays) {
      const run = traceHeapSort(itemsOf(xs));
      expect(valuesOf(run.after.items)).toEqual(rising(xs));
      const plain = heapSort(xs);
      expect(plain.a).toEqual(rising(xs));
      const end = run.trace.at(-1)!.counters!;
      expect([plain.compares, plain.swaps]).toEqual([end.compares ?? 0, end.swaps ?? 0]);
      const down = traceHeapSort(itemsOf(xs), { kind: "min" });
      expect(valuesOf(down.after.items)).toEqual(rising(xs).reverse());
      expect(heapSort(xs, "min").a).toEqual(rising(xs).reverse());
      expect(mergeSortCompares(xs).a).toEqual(rising(xs));
    }
  });

  it("between rounds: a heap in front of the fence, final values behind it", () => {
    for (const xs of arrays) {
      const run = traceHeapSort(itemsOf(xs));
      run.trace.forEach((t, i) => {
        if (t.line !== "hs-swap" && t.line !== "hs-done") return;
        // the state the round before ended with
        const s = (t.line === "hs-done" ? t : run.trace[i - 1]).state;
        const values = valuesOf(s.items);
        expect(isHeap(values.slice(0, s.end), "max")).toBe(true);
        expect(staleOf(values, s.end!)).toEqual([]);
      });
      expect(run.after.end).toBe(0);
    }
  });

  it("the build phase is the build of the previous lesson, for a max-heap", () => {
    const build = RUNS.build.after.items;
    expect(valuesOf(build)).toEqual(valuesOf(traceBuild(itemsOf(START), "max").after.items));
    expect(valuesOf(build)).toEqual(BUILT);
    expect(isHeap(BUILT, "max")).toBe(true);
    expect(SORTED).toEqual(rising(START));
    // siftDown with a size never touches what lies past it
    const r = recorder(itemsOf([1, 9, 8, 7, 6, 5]), "max");
    siftDown(r, 0, false, 3);
    expect(valuesOf(r.s.items).slice(3)).toEqual([7, 6, 5]);
  });

  it("the steps 2 to 5 cover the whole run of the first array, in order", () => {
    const parts = [RUNS.build, RUNS.swap, RUNS.fix, RUNS.again, RUNS.rest];
    const whole = traceHeapSort(itemsOf(START));
    expect(parts.flatMap((p) => p.trace)).toEqual(whole.trace);
    expect(RUNS.swap.trace.map((t) => t.line)).toEqual(["hs-swap", "hs-fix"]);
    expect(RUNS.again.trace.every((t) => t.state.round === 2)).toBe(true);
  });

  it("the trap: without the fence, 9 goes back into the heap and the sort breaks", () => {
    const run = RUNS.fence;
    expect(run.after.answer).toBe(false);
    const values = valuesOf(run.after.items);
    expect(values).toEqual([7, 5, 9, 4, 2, 8, 1]);
    expect(run.after.stale).toEqual([2, 6]);
    expect(run.trace.at(-1)!.message).toContain("Το 9 γύρισε μέσα στον heap");
    // on random arrays the trap sorts wrong far more often than not
    const wrong = arrays.filter((xs) => {
      const v = valuesOf(traceHeapSort(itemsOf(xs), { noFence: true }).after.items);
      return xs.length > 3 && v.join() !== rising(xs).join();
    });
    expect(wrong.length).toBeGreaterThan(30);
  });

  it("equal values change order; sorted input saves nothing; stopping after k", () => {
    const tied = TIED.map((value, i) => ({ id: `q${i}`, value }));
    expect(keepsOrder(tied, RUNS.stable.after.items)).toBe(false);
    expect(RUNS.stable.after.items.map((x) => x.id)).toEqual(["q1", "q3", "q2", "q0"]);
    expect(count(RUNS.sorted, "compares")).toBe(PLAIN.sorted.compares);
    expect(count(RUNS.sorted, "compares")).toBeGreaterThan(count(RUNS.long, "compares"));
    expect(PLAIN.insertion).toBe(insertionCompares(RISING));
    expect(PLAIN.insertion).toBe(RISING.length - 1);
    const top = valuesOf(RUNS.topk.after.items);
    expect(top.slice(LONG.length - K)).toEqual(rising(LONG).slice(LONG.length - K));
    expect(isHeap(top.slice(0, LONG.length - K), "max")).toBe(true);
    expect(count(RUNS.topk, "compares")).toBe(PLAIN.topk.compares);
    expect(count(RUNS.long, "compares")).toBe(PLAIN.long.compares);
  });

  it("costs: heap sort makes about twice the comparisons of merge sort, on any order", () => {
    expect(COSTS).toHaveLength(30);
    expect(BIG.n).toBe(3000);
    expect(BIG.heap / BIG.merge).toBeGreaterThan(1.7);
    expect(BIG.heap / BIG.merge).toBeLessThan(2.3);
    expect(Math.abs(BIG.sorted - BIG.heap)).toBeLessThan(2);
    for (const c of COSTS) expect(c.merge).toBeLessThan(c.log);
  });

  it("texts have numbers from the runs, for every step", () => {
    SORT_STEPS.forEach((step, k) => {
      const ctx = sortCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
    const text = SORT_STEPS.map((s, k) => s.view(sortCtx(k)).body.join(" ")).join(" ");
    expect(text).toContain(`${count(RUNS.long, "compares")} συγκρίσεις`);
    expect(text).toContain(SORTED.join(", "));
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(SORT_STEPS.map((_, k) => sortCtx(k).line));
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect([...lines].sort()).toEqual(
      [
        "dn-leaf",
        "dn-pick",
        "dn-stop",
        "dn-swap",
        "hs-build",
        "hs-done",
        "hs-fix",
        "hs-swap",
        "nf-fix",
        "nf-swap",
        "tk-build",
        "tk-done",
        "tk-fix",
        "tk-swap",
      ].sort(),
    );
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(sortCode[lang]!);
      for (const l of [...lines, "nf-done"])
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

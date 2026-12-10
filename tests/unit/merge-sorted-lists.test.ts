import { describe, expect, it } from "vitest";
import { parseSorted, runMerge } from "@/components/viz/merge-sorted-lists/MergeLab";
import { mergeCode } from "@/content/code/merge-sorted-lists";
import {
  CODE_PREFIX,
  mergeCtx,
  MERGE_STEPS,
  RUNS,
  START,
} from "@/content/visual/merge-sorted-lists";
import { DUMMY, valuesFrom } from "@/lib/algorithms/merge-sorted-lists/merge";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
const sortedList = (rand: () => number, n: number) =>
  Array.from({ length: n }, () => Math.floor(rand() * 12)).sort((x, y) => x - y);

describe("merging sorted lists", () => {
  it("matches a sort of both lists, stable, with the counted comparisons and writes", () => {
    const rand = rng(11);
    for (let t = 0; t < 400; t++) {
      const a = sortedList(rand, Math.floor(rand() * 6));
      const b = sortedList(rand, Math.floor(rand() * 6));
      const run = runMerge(a, b);
      const out = run.after;
      expect(valuesFrom(out, out.head)).toEqual([...a, ...b].sort((x, y) => x - y));
      // stable: equal values keep A before B
      const order = [];
      for (let id = out.head; id; id = out.nodes.find((n) => n.id === id)!.next) order.push(id);
      for (let i = 1; i < order.length; i++) {
        const [p, q] = [order[i - 1], order[i]].map((id) => out.nodes.find((n) => n.id === id)!);
        if (p.v === q.v && p.from !== q.from) expect(p.from).toBe("a");
      }
      const c = run.trace.at(-1)!.counters!;
      expect(c.comparisons).toBeLessThanOrEqual(Math.max(0, a.length + b.length - 1));
      // every tail.next write is counted once, changed or kept: one per spliced node + the rest
      const splices = run.trace.filter((s) => s.line === "take-a" || s.line === "take-b").length;
      expect(c.writes + c.kept).toBe(splices + 1);
      // addresses never change, every node ends in the result lane
      expect(out.nodes.map((n) => n.addr)).toEqual(run.trace[0].state.nodes.map((n) => n.addr));
      expect(new Set(out.merged)).toEqual(new Set(out.nodes.map((n) => n.id)));
    }
  });

  it("columns: every pointer goes left to right in the final order", () => {
    const rand = rng(5);
    for (let t = 0; t < 100; t++) {
      const run = runMerge(sortedList(rand, 4), sortedList(rand, 3));
      for (const s of run.trace)
        for (const n of s.state.nodes)
          if (n.next) expect(s.state.col[n.next]).toBeGreaterThan(s.state.col[n.id]);
    }
  });

  it("story: 2 7 9 14 + 4 5 11, 6 comparisons, 5 pointers changed, 2 kept", () => {
    const after = RUNS.merge.after;
    expect(valuesFrom(after, after.head)).toEqual([2, 4, 5, 7, 9, 11, 14]);
    expect(RUNS.merge.trace.at(-1)!.counters).toEqual({ comparisons: 6, writes: 5, kept: 2 });
    expect(RUNS.merge.trace.length).toBe(21);
    // the "already in line" step: 4 already pointed at 5
    expect(RUNS.merge.trace[8].state.wrote).toMatchObject({ same: true });
    MERGE_STEPS.forEach((step, k) => {
      const next = MERGE_STEPS[k + 1];
      if (next?.from !== undefined && step.to !== undefined) expect(next.from).toBe(step.to);
    });
    expect(MERGE_STEPS.filter((s) => s.kind === "merge").at(-1)!.to).toBe(20);
    expect(valuesFrom(START, "a0")).toEqual([2, 7, 9, 14]);
    expect(valuesFrom(RUNS.merge.trace[3].state, DUMMY)).toEqual([2, 7, 9, 14]);
  });

  it("lab helpers", () => {
    expect(parseSorted("1, 3, 3", "A")).toEqual({ ok: true, value: [1, 3, 3] });
    expect(parseSorted("", "A")).toEqual({ ok: true, value: [] });
    expect(parseSorted("3, 1", "A").ok).toBe(false);
    expect(parseSorted("1,2,3,4,5,6", "A").ok).toBe(false);
    expect(valuesFrom(runMerge([], []).after, runMerge([], []).after.head)).toEqual([]);
  });
});

describe("Merging Sorted Lists story", () => {
  it("text is complete for every step", () => {
    MERGE_STEPS.forEach((step, k) => {
      const ctx = mergeCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and idle line exists in all four languages", () => {
    const lines = new Set(RUNS.merge.trace.map((s) => s.line!));
    MERGE_STEPS.forEach((_, k) => lines.add(mergeCtx(k).line));
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(mergeCode[lang]!);
      expect(labels["mg-begin"]).toBeDefined();
      expect(labels["mg-end"]).toBeDefined();
      for (const l of lines)
        expect(labels[`${CODE_PREFIX.merge}-${l}`], `${lang} ${l}`).toBeDefined();
    }
  });
});

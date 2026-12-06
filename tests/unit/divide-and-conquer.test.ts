import { describe, expect, it } from "vitest";
import { divideCode } from "@/content/code/divide-and-conquer";
import { CODE_PREFIX, dcCtx, DC_STEPS, N_MAX, N_MIN } from "@/content/visual/divide-and-conquer";
import {
  buildTree,
  childrenOf,
  defaultInput,
  levelShape,
  levelsOf,
  mergeSort,
  traceBinarySearch,
  traceMergeSort,
} from "@/lib/algorithms/divide-and-conquer/mergesort";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const last = <T>(xs: T[]) => xs[xs.length - 1];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("range tree", () => {
  it("halves [lo, hi) with mid = lo + ⌊(hi − lo)/2⌋ down to single elements", () => {
    for (let n = 1; n <= 16; n++) {
      const tree = buildTree(n);
      expect(tree).toHaveLength(2 * n - 1);
      expect(levelsOf(tree)).toBe(Math.ceil(Math.log2(n)) + 1);
      for (const t of tree) {
        const ch = childrenOf(tree, t.id);
        if (t.hi - t.lo === 1) expect(ch).toHaveLength(0);
        else {
          const mid = t.lo + Math.floor((t.hi - t.lo) / 2);
          expect(ch.map((c) => [c.lo, c.hi])).toEqual([
            [t.lo, mid],
            [mid, t.hi],
          ]);
        }
      }
    }
  });

  it("level shape: elements per level sum to at most n (exactly n for powers of two)", () => {
    for (const n of [5, 7, 8, 12, 16]) {
      for (const row of levelShape(buildTree(n))) expect(row.elements).toBeLessThanOrEqual(n);
    }
    expect(levelShape(buildTree(8)).map((r) => [r.pieces, r.maxSize, r.elements])).toEqual([
      [1, 8, 8],
      [2, 4, 8],
      [4, 2, 8],
      [8, 1, 8],
    ]);
  });
});

describe("merge sort trace", () => {
  it("sorts like the reference implementation (randomized, with duplicates)", () => {
    const rand = rng(11);
    for (let k = 0; k < 200; k++) {
      const a = Array.from(
        { length: 1 + Math.floor(rand() * 16) },
        () => Math.floor(rand() * 20) - 5,
      );
      const { trace } = traceMergeSort(a);
      const root = last(trace).state.nodes[0];
      expect(root.values).toEqual([...a].sort((x, y) => x - y));
      expect(mergeSort(a)).toEqual(root.values);
    }
  });

  it("writes n per internal level: n·⌈log₂ n⌉ for powers of two, and comparisons ≤ writes", () => {
    for (const n of [2, 4, 8, 16]) {
      const ms = traceMergeSort(defaultInput(n));
      const end = last(ms.trace).counters!;
      expect(end.writes).toBe(n * Math.log2(n));
      expect(end.comparisons).toBeLessThanOrEqual(end.writes);
      expect(end.calls).toBe(2 * n - 1);
      expect(ms.writesPerDepth.slice(0, -1).every((w) => w === n)).toBe(true);
      expect(last(ms.writesPerDepth)).toBe(0);
    }
  });

  it("is depth-first: both halves finish before their parent (post-order ranks)", () => {
    const ms = traceMergeSort(defaultInput(8));
    const nodes = last(ms.trace).state.nodes;
    for (const t of ms.tree)
      for (const c of childrenOf(ms.tree, t.id))
        expect(nodes[c.id].order!).toBeLessThan(nodes[t.id].order!);
    // the right half of the root is not even opened until the left half is done
    const [L, R] = childrenOf(ms.tree, 0);
    const leftDone = ms.trace.findIndex((s) => s.state.nodes[L.id].status === "done");
    const rightOpen = ms.trace.findIndex((s) => s.state.nodes[R.id].status !== "hidden");
    expect(leftDone).toBeLessThan(rightOpen);
  });

  it("is stable: equal keys keep their order (<= takes the left head first)", () => {
    const ms = traceMergeSort([2, 1, 2, 1]);
    const takes = ms.trace.filter((s) => s.line === "take-left" || s.line === "take-right");
    // merging [2] with [1]: 2 > 1 → right; merging [1,2] with [1,2]: tie 1 = 1 → left first
    const tie = takes.find((s) => s.state.merge?.node === 0 && s.state.merge?.written === 1);
    expect(tie?.line).toBe("take-left");
  });

  it("divide-only view contains exactly the call events, in execution order", () => {
    const ms = traceMergeSort(defaultInput(8));
    expect(ms.divide).toHaveLength(15);
    expect(ms.divide.every((s) => s.line === "split" || s.line === "base")).toBe(true);
    const order = ms.divide.map((s) => s.state.active);
    expect(order).toEqual(ms.tree.map((t) => t.id)); // preorder = call order
  });
});

describe("binary search trace", () => {
  it("finds present values and reports missing ones, one node per level", () => {
    for (let n = 1; n <= 16; n++) {
      const sorted = mergeSort(defaultInput(n));
      for (let i = 0; i < n; i++) {
        const bs = traceBinarySearch(sorted, sorted[i]);
        expect(bs.found).toBe(i);
        // one comparison per level of the path: ⌊log₂ n⌋ + 1 or ⌈log₂ n⌉ + 1
        const c = last(bs.trace).counters!.comparisons;
        expect(c).toBeGreaterThanOrEqual(Math.floor(Math.log2(n)) + 1);
        expect(c).toBeLessThanOrEqual(levelsOf(bs.tree));
      }
      expect(traceBinarySearch(sorted, sorted[n - 1] + 5).found).toBe(-1);
      expect(traceBinarySearch(sorted, sorted[0] - 1).found).toBe(-1);
    }
  });

  it("each step discards the sibling of the kept half", () => {
    const sorted = mergeSort(defaultInput(8));
    const bs = traceBinarySearch(sorted, sorted[2]);
    const end = last(bs.trace).state;
    expect(end.discarded).toHaveLength(levelsOf(bs.tree) - 1);
    for (const d of end.discarded!) expect(end.nodes[d].status).toBe("hidden");
  });
});

describe("Divide & Conquer story", () => {
  it("text is complete for every step, every n and every search target", () => {
    DC_STEPS.forEach((step, k) => {
      for (let n = N_MIN; n <= N_MAX; n++) {
        const targets =
          step.kind === "search" ? Array.from({ length: n + 1 }, (_, i) => i) : [undefined];
        for (const t of targets) {
          const v = step.view(dcCtx(k, n, t));
          const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
            .filter(Boolean)
            .join(" ");
          expect(all, `${step.id} n=${n} t=${t}`).not.toMatch(/NaN|undefined|Infinity|\[object/);
        }
      }
    });
  });

  it("quotes the counts the diagram shows", () => {
    const combine = DC_STEPS.findIndex((s) => s.id === "combine");
    const ctx = dcCtx(combine, 8);
    expect(DC_STEPS[combine].view(ctx).body[1]).toContain(`**${ctx.counters.writes}**`);
    expect(ctx.counters.writes).toBe(24);
    const search = DC_STEPS.findIndex((s) => s.id === "one-branch");
    const sctx = dcCtx(search, 8, 8); // missing target
    expect(sctx.found).toBe(-1);
    expect(DC_STEPS[search].view(sctx).body[1]).toContain("δεν υπάρχει");
  });

  it("shape steps reveal increasing depths and the combine step ends sorted", () => {
    const depths = DC_STEPS.map((s, k) => (s.kind === "shape" ? dcCtx(k, 8).depth : null)).filter(
      (d) => d !== null,
    );
    expect(depths).toEqual([0, 1, 3]);
    const combine = DC_STEPS.findIndex((s) => s.kind === "merge");
    expect(dcCtx(combine, 8).idle.nodes[0].values).toEqual(mergeSort(defaultInput(8)));
  });

  it("every trace line exists in all four languages of the code panel", () => {
    const ms = traceMergeSort([5, 1, 4, 1, 3]);
    const bs = traceBinarySearch([1, 2, 3, 5, 8], 4);
    const bs2 = traceBinarySearch([1, 2, 3, 5, 8], 3);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(divideCode[lang]!);
      for (const p of new Set(Object.values(CODE_PREFIX))) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const s of ms.trace)
        expect(labels[`ms-${s.line}`], `${lang} ms-${s.line}`).toBeDefined();
      for (const s of [...bs.trace, ...bs2.trace])
        expect(labels[`bs-${s.line}`], `${lang} bs-${s.line}`).toBeDefined();
    }
  });
});

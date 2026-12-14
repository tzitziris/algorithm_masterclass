import { describe, expect, it } from "vitest";
import { bstCode } from "@/content/code/binary-search-trees";
import {
  BIG,
  BST_STEPS,
  bstCtx,
  COSTS,
  FOUND,
  GOOD_ORDER,
  GROWN,
  NEW,
  prefixOf,
  RUNS,
  size,
  SORTED_ORDER,
  total,
  TRAP,
  TREE,
} from "@/content/visual/binary-search-trees";
import {
  averageReads,
  firstWrong,
  fromOrder,
  inOrder,
  isSearchTree,
  pathTo,
  shuffled,
  swapValues,
  traceBounds,
  traceBuild,
  traceFloor,
  traceInOrder,
  traceInsert,
  traceNaive,
  traceRange,
  traceRule,
  traceSearch,
} from "@/lib/algorithms/binary-search-trees/bst";
import { chain, EMPTY, heightOf, isPerfect } from "@/lib/algorithms/trees/tree";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** even values 2…, so that odd ones are always missing */
const orders = Array.from({ length: 80 }, (_, i) => shuffled(1 + (i % 12), i).map((x) => 2 * x));

describe("binary search trees", () => {
  it("any order of arrival gives a search tree with the same sorted values", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      const sorted = [...order].sort((a, b) => a - b).map(String);
      expect(isSearchTree(t)).toBe(true);
      expect(inOrder(t)).toEqual(sorted);
      expect(traceInOrder(t).after.out).toEqual(sorted);
      expect(traceBuild(order).after.tree).toEqual(t);
      expect(t.root).toBe(String(order[0]));
    }
  });

  it("search reads one node per level and rules out only other values", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      for (let x = 1; x <= 2 * order.length + 1; x++) {
        const r = traceSearch(t, x);
        const has = order.includes(x);
        expect(r.after.answer).toBe(has ? String(x) : null);
        expect(total(r)).toBe(pathTo(t, x).length);
        expect(total(r)).toBeLessThanOrEqual(heightOf(t) + 1);
        expect(r.after.off).not.toContain(String(x));
        // read + ruled out: nothing is counted twice, and a miss leaves nothing
        const seen = [...r.after.path, ...r.after.off];
        expect(new Set(seen).size).toBe(seen.length);
        if (!has) expect(seen.length).toBe(order.length);
      }
    }
  });

  it("insert adds a leaf exactly where the search ended, and nothing else moves", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      for (let x = 1; x <= 2 * order.length + 1; x++) {
        const miss = traceSearch(t, x).after;
        const { tree } = traceInsert(t, x).after;
        if (order.includes(x)) {
          expect(tree).toBe(t);
          continue;
        }
        const { parent, side } = miss.empty!;
        expect(tree.nodes[parent][side]).toBe(String(x));
        expect(isSearchTree(tree)).toBe(true);
        const changed = Object.keys(t.nodes).filter((id) => tree.nodes[id] !== t.nodes[id]);
        expect(changed).toEqual([parent]);
      }
    }
    expect(traceInsert(EMPTY, 5).after.tree.root).toBe("5");
  });

  it("floor and range agree with the plain definition", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      const sorted = [...order].sort((a, b) => a - b);
      for (let x = 1; x <= 2 * order.length + 1; x++) {
        const best = sorted.filter((v) => v <= x).at(-1);
        expect(traceFloor(t, x).after.answer).toBe(best === undefined ? null : String(best));
        for (const hi of [x, x + 5]) {
          const r = traceRange(t, x, hi);
          const want = sorted.filter((v) => x <= v && v <= hi).map(String);
          expect(r.after.out).toEqual(want);
          expect(total(r)).toBe(order.length - r.after.off.length);
          expect(total(r)).toBeLessThanOrEqual(2 * (heightOf(t) + 1) + want.length);
        }
      }
    }
  });

  it("the check with limits is always right, the one with the children only is not", () => {
    let fooled = 0;
    for (const order of orders) {
      const t = fromOrder(order);
      expect(traceNaive(t).after.verdict).toBe(true);
      expect(traceBounds(t).after.verdict).toBe(true);
      for (const a of order)
        for (const b of order) {
          if (a >= b) continue;
          const bad = swapValues(t, String(a), String(b));
          expect(isSearchTree(bad)).toBe(false);
          expect(traceBounds(bad).after.verdict).toBe(false);
          expect(traceBounds(bad).after.wrong).toBe(firstWrong(bad));
          if (traceNaive(bad).after.verdict) fooled++;
        }
    }
    expect(fooled).toBeGreaterThan(0);
  });

  it("average reads are those of real searches", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      const sum = order.reduce((s, x) => s + total(traceSearch(t, x)), 0);
      expect(averageReads(order)).toBeCloseTo(sum / order.length, 10);
    }
    for (const c of COSTS) expect(c.sorted).toBe((c.n + 1) / 2);
    // theory: 2(1 + 1/n)·Hₙ − 3 for a random order
    const H = Array.from({ length: BIG.n }, (_, k) => 1 / (k + 1)).reduce((a, b) => a + b, 0);
    expect(Math.abs(BIG.random - (2 * (1 + 1 / BIG.n) * H - 3))).toBeLessThan(0.4);
  });
});

describe("Binary Search Trees story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect(isPerfect(TREE)).toBe(true);
    expect(RUNS.search.after.path).toEqual(["44", "71", String(FOUND)]);
    expect(RUNS.miss.after).toMatchObject({ answer: null, empty: { parent: "32", side: "right" } });
    expect(RUNS.miss.after.path).toEqual(["44", "20", "32"]);
    expect(RUNS.insert.after.tree).toEqual(GROWN);
    expect(size(GROWN)).toBe(8);
    const bests = RUNS.floor.trace.map((t) => t.state.best).filter((x) => x !== undefined);
    expect([...new Set(bests)]).toEqual(["20", "32"]);
    expect(RUNS.floor.after.answer).toBe("32");
    expect(RUNS.range.after.out).toEqual(["32", "37", "44"]);
    expect(total(RUNS.range)).toBe(4);
    expect(RUNS.naive.after).toMatchObject({ verdict: true, wrong: String(NEW) });
    expect(RUNS.bounds.after).toMatchObject({ verdict: false, bounds: [44, 71] });
    expect(total(RUNS.bounds)).toBe(6);
    expect(isSearchTree(TRAP)).toBe(false);
    expect(traceSearch(TRAP, NEW).after.answer).toBeNull();
    expect(RUNS.order.after.tree).toEqual(chain(SORTED_ORDER.map(String), "right"));
    expect([total(RUNS.order), total(RUNS.good)]).toEqual([21, 10]);
    expect(fromOrder(GOOD_ORDER)).toEqual(TREE);
    // the one exchange that mends the trap, asked for in the labs
    expect(isSearchTree(swapValues(TRAP, "37", "44"))).toBe(true);
  });

  it("text is complete for every step", () => {
    BST_STEPS.forEach((step, k) => {
      const ctx = bstCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined|Infinity/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(BST_STEPS.map((_, k) => bstCtx(k).line));
    const extra = [
      traceRule(GROWN),
      traceInsert(TREE, FOUND),
      traceFloor(TREE, FOUND),
      traceNaive(swapValues(TREE, "20", "9")),
      traceNaive(swapValues(TREE, "20", "32")),
    ];
    for (const r of [...Object.values(RUNS), ...extra]) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(1 + 4 + 4 + 2 + 4 + 4 + 3 + 2 + 1);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(bstCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

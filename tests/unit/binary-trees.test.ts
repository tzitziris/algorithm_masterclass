import { describe, expect, it } from "vitest";
import { binaryTreesCode } from "@/content/code/binary-trees";
import {
  BT_STEPS,
  btCtx,
  CHAIN,
  HEIGHTS,
  layoutFor,
  prefixOf,
  RUNS,
  SPARSE,
  T15,
  T7,
  TABLE,
} from "@/content/visual/binary-trees";
import {
  minHeight,
  perLevel,
  SHAPES,
  statsOf,
  traceGrow,
  traceMeasure,
  traceWalk,
} from "@/lib/algorithms/binary-trees/measure";
import {
  chain,
  fromSlots,
  heightOf,
  inorderLayout,
  isBalanced,
  isComplete,
  isFull,
  isPerfect,
  levels,
  slotLayout,
  under,
  type Layout,
  type Tree,
} from "@/lib/algorithms/trees/tree";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** every tree that fits in four levels, sampled: a bit per slot */
const trees: Tree[] = Array.from({ length: 400 }, (_, i) => {
  const bits = ((i * 7919 + 5) % 32768) | 1;
  return fromSlots(Array.from({ length: 15 }, (_, k) => ((bits >> k) & 1 ? `n${k}` : null)));
});

describe("trees", () => {
  it("sizes, leaves and null pointers agree with the definitions", () => {
    for (const t of trees) {
      const { nodes, empty, height, leaves } = statsOf(t);
      expect(under(t, t.root)).toHaveLength(nodes);
      expect(empty).toBe(nodes + 1);
      expect(height).toBeGreaterThanOrEqual(minHeight(nodes));
      expect(height).toBeLessThanOrEqual(nodes - 1);
      expect(leaves).toBeGreaterThan(0);
      if (isFull(t)) expect(leaves).toBe(nodes - leaves + 1);
    }
  });

  it("recursive size and height are right at every node, one call per node and per null", () => {
    for (const t of trees.slice(0, 120)) {
      const size = traceMeasure(t, "size");
      const height = traceMeasure(t, "height");
      const n = Object.keys(t.nodes).length;
      for (const id of Object.keys(t.nodes)) {
        expect(size.after.returned[id]).toBe(under(t, id).length);
        expect(height.after.returned[id]).toBe(heightOf(t, id));
      }
      expect(size.trace.at(-1)!.counters!.calls).toBe(2 * n + 1);
      // the open calls are always one way down from the root
      for (const { state: s } of height.trace)
        s.path.slice(1).forEach((id, i) => {
          const p = t.nodes[s.path[i]];
          expect([p.left, p.right]).toContain(id);
        });
    }
  });

  it("shapes follow their implications", () => {
    for (const t of trees) {
      if (isPerfect(t)) expect(isFull(t) && isComplete(t) && isBalanced(t)).toBe(true);
      if (isComplete(t)) {
        expect(isBalanced(t)).toBe(true);
        expect(levels(t).map((l) => l.length)).toEqual(perLevel(Object.keys(t.nodes).length));
      }
    }
    expect(isPerfect(T15)).toBe(true);
    expect(isBalanced(chain(["a", "b", "c"]))).toBe(false);
  });

  it("layouts never put two nodes of a level closer than two columns", () => {
    const check = (t: Tree, l: Layout) => {
      for (const level of levels(t)) {
        const cols = level.map((id) => l.at[id].col);
        cols.slice(1).forEach((c, i) => expect(c - cols[i]).toBeGreaterThanOrEqual(2));
        for (const c of cols) expect(c >= 0 && c < l.cols && Number.isInteger(c)).toBe(true);
      }
      for (const n of Object.values(t.nodes)) {
        if (n.left) expect(l.at[n.left].col).toBeLessThan(l.at[n.id].col);
        if (n.right) expect(l.at[n.right].col).toBeGreaterThan(l.at[n.id].col);
      }
    };
    for (const t of trees) {
      check(t, slotLayout(t));
      check(t, slotLayout(t, 4));
      check(t, inorderLayout(t));
    }
  });

  it("growing doubles every level, and the least height matches log2", () => {
    expect(isPerfect(traceGrow(Object.keys(T15.nodes)).after.tree)).toBe(true);
    for (let n = 1; n <= 2000; n++) {
      expect(minHeight(n)).toBe(Math.floor(Math.log2(n) + 1e-12));
      expect(perLevel(n).reduce((a, b) => a + b, 0)).toBe(n);
      expect(perLevel(n)).toHaveLength(minHeight(n) + 1);
    }
  });
});

describe("Binary Trees story", () => {
  it("matches the numbers in the texts", () => {
    expect(statsOf(RUNS.build.after.tree).empty).toBe(4);
    expect(RUNS.leaves.after.marked).toEqual(["Δ", "Ε", "Ζ", "Η"]);
    expect(RUNS.leaves.after.tree).toEqual(T7);
    expect(RUNS.depth.after.marked).toEqual(["Ε"]);
    expect(RUNS.depth.trace.at(-1)!.counters!.edges).toBe(2);
    expect(RUNS.subtree.after.returned).toEqual({ Δ: 1, Ε: 1, Β: 3 });
    expect(RUNS.subtree.trace.at(-1)!.counters!.calls).toBe(7);
    expect(RUNS.height.after.returned["Α"]).toBe(3);
    expect(statsOf(SPARSE)).toMatchObject({ nodes: 5, height: 3 });
    expect(RUNS.sparse.after.returned).toMatchObject({ Α: 3, Β: 0, Γ: 2 });
    expect(heightOf(CHAIN)).toBe(6);
    expect(traceWalk(CHAIN, Array(6).fill("left")).after.marked).toEqual(["Η"]);
    expect([HEIGHTS.tall.at(-1), HEIGHTS.low.at(-1)]).toEqual([31, 5]);
    expect(TABLE.map((r) => r.low)).toEqual([2, 9, 19, 29]);
  });

  it("the five shapes satisfy exactly the definitions their captions name", () => {
    const ok = RUNS.shapes.trace.map((t) => SHAPES.map(([, , , test]) => test(t.state.tree)));
    // full, complete, perfect, balanced
    expect(ok).toEqual([
      [true, true, true, true],
      [false, true, false, true],
      [true, false, false, true],
      [false, false, false, true],
      [false, false, false, false],
    ]);
  });

  it("every frame has a place for every node", () => {
    BT_STEPS.forEach((step, k) => {
      const ctx = btCtx(k);
      for (const s of [ctx.idle, ...ctx.micro.map((m) => m.state)]) {
        const { at } = layoutFor(ctx.run, s);
        for (const id of Object.keys(s.tree.nodes)) expect(at[id], step.id).toBeDefined();
      }
    });
  });

  it("text is complete for every step", () => {
    BT_STEPS.forEach((step, k) => {
      const ctx = btCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(BT_STEPS.map((_, k) => btCtx(k).line));
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(3 + 1 + 3 + 3 + 3 + 2 + 1 + 1);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(binaryTreesCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

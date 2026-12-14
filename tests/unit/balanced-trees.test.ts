import { describe, expect, it } from "vitest";
import { layoutOf } from "@/components/viz/balanced-trees/BalScene";
import { balancedCode } from "@/content/code/balanced-trees";
import {
  BAL_STEPS,
  balCtx,
  BIG,
  CHAIN,
  COLORED,
  COSTS,
  count,
  PLAIN_READS,
  prefixOf,
  RED,
  RUNS,
  size,
  SORTED,
  SPARSE,
  TALL,
} from "@/content/visual/balanced-trees";
import {
  avlDelete,
  avlFrom,
  avlInsert,
  balanceOf,
  colorsHold,
  isAVL,
  minNodes,
  redBlackFrom,
  rotate,
  sparseAVL,
  traceBuild,
  traceColors,
  traceDelete,
  traceInsert,
  traceRotation,
  type BalRun,
} from "@/lib/algorithms/balanced-trees/avl";
import { fromOrder, inOrder, shuffled } from "@/lib/algorithms/binary-search-trees/bst";
import { valuesOf } from "@/lib/algorithms/bst-deletion/deletion";
import { heightOf, type Side, type Tree } from "@/lib/algorithms/trees/tree";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const orders = Array.from({ length: 70 }, (_, i) => shuffled(1 + (i % 14), i).map((x) => 2 * x));
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
const within = (t: Tree) => 1.4405 * Math.log2(size(t) + 2) - 0.32;

describe("balanced trees", () => {
  it("a rotation keeps the order, and its inverse brings the tree back", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      for (const id of Object.keys(t.nodes))
        for (const side of ["left", "right"] as Side[]) {
          const up = t.nodes[id][side === "left" ? "right" : "left"];
          if (up === null) continue;
          const turned = rotate(t, id, side);
          expect(inOrder(turned)).toEqual(inOrder(t));
          expect(rotate(turned, up, side === "left" ? "right" : "left")).toEqual(t);
          expect(traceRotation(t, id, side).after.tree).toEqual(turned);
        }
    }
  });

  it("insert and delete leave an AVL tree with the right values, within the bound", () => {
    for (const order of orders) {
      const t = avlFrom(order);
      expect(isAVL(t)).toBe(true);
      expect(heightOf(t)).toBeLessThanOrEqual(within(t));
      for (let x = 1; x <= 2 * order.length + 1; x++) {
        const more = traceInsert(t, x).after.tree;
        expect(more).toEqual(avlInsert(t, x).tree);
        expect(isAVL(more)).toBe(true);
        expect(valuesOf(more)).toEqual(sorted([...new Set([...order, x])]));
        const less = traceDelete(t, x).after.tree;
        expect(less).toEqual(avlDelete(t, x).tree);
        expect(isAVL(less)).toBe(true);
        expect(valuesOf(less)).toEqual(sorted(order.filter((v) => v !== x)));
      }
    }
  });

  it("an insertion needs at most one repair, a deletion may need one per level", () => {
    for (const order of orders) {
      const t = avlFrom(order);
      for (let x = 1; x <= 2 * order.length + 1; x += 2)
        expect(count(traceInsert(t, x), "rotations")).toBeLessThanOrEqual(2);
      for (const x of order)
        expect(count(traceDelete(t, x), "rotations")).toBe(avlDelete(t, x).rotations);
    }
    expect(avlDelete(sparseAVL(6), minNodes(6)).rotations).toBe(3);
  });

  it("in every frame a node keeps its column, and only a rotation in progress has loose nodes", () => {
    for (const order of orders.slice(0, 28)) {
      const t = avlFrom(order);
      for (let x = 1; x <= 2 * order.length + 1; x++)
        for (const run of [traceInsert(t, x), traceDelete(t, x)])
          for (const f of run.trace) {
            const at = layoutOf(f.state).at;
            const ids = Object.keys(f.state.tree.nodes);
            for (const id of ids) {
              expect(at[id].col).toBe(run.after.cols.indexOf(id));
              expect(at[id].depth).toBeLessThan(f.state.rows);
            }
            const places = new Set(ids.map((id) => `${at[id].col}:${at[id].depth}`));
            expect(places.size).toBe(ids.length);
            if (!f.line!.endsWith("-middle")) expect(inOrder(f.state.tree).length).toBe(ids.length);
          }
    }
  });

  it("the sparsest AVL tree has the fewest nodes the recurrence allows", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(minNodes)).toEqual([1, 2, 4, 7, 12, 20, 33]);
    for (let h = 0; h < 7; h++) {
      const t = sparseAVL(h);
      expect([isAVL(t), heightOf(t), size(t)]).toEqual([true, h, minNodes(h)]);
    }
  });

  it("red-black: the rules hold after every insertion, and the trace agrees with them", () => {
    for (const order of orders) {
      const { tree, red } = redBlackFrom(order);
      expect(inOrder(tree).map(Number)).toEqual(sorted(order));
      expect(colorsHold(tree, new Set(red))).toBe(true);
      expect(heightOf(tree)).toBeLessThan(2 * Math.log2(order.length + 1) + 1e-9 || 1);
      expect(traceColors(tree, red).after.verdict).toBe(true);
      const ids = Object.keys(tree.nodes);
      for (const id of ids) {
        const other = red.includes(id) ? red.filter((y) => y !== id) : [...red, id];
        expect(traceColors(tree, other).after.verdict).toBe(colorsHold(tree, new Set(other)));
      }
    }
  });

  it("the costs of the chart are those of real trees", () => {
    for (const c of COSTS) {
      const order = Array.from({ length: c.n }, (_, k) => k + 1);
      expect(c.plain).toBe(heightOf(fromOrder(order)));
      expect(c.avl).toBe(heightOf(traceBuild(order).after.tree));
    }
    expect(BIG).toMatchObject({ n: 30, plain: 29, avl: 4 });
  });
});

describe("Balanced Trees story", () => {
  it("matches the answers and numbers in the texts", () => {
    const lines = (r: BalRun) => r.trace.map((t) => t.line);
    expect(RUNS.lean.after.lean).toBe("12");
    expect(balanceOf(CHAIN, "12")).toBe(2);
    expect(RUNS.rotate.after.tree.root).toBe("25");
    expect([size(SPARSE), heightOf(SPARSE)]).toEqual([7, 3]);
    expect(RUNS.rule.after.lean).toBeUndefined();
    const leaning = (r: BalRun) => [...new Set(r.trace.map((t) => t.state.lean))].filter(Boolean);
    expect(leaning(RUNS.insert)).toEqual(["38"]);
    expect(leaning(RUNS.middle)).toEqual(["25"]);
    expect(RUNS.middle.after.mid).toBe("38");
    expect(RUNS.wrong.after.lean).toBe("25");
    expect(balanceOf(RUNS.wrong.after.tree, "25")).toBe(2);
    expect(RUNS.double.after.tree.root).toBe("38");
    expect(lines(RUNS.double)).toContain("rb-inleft");
    expect(count(RUNS.double, "rotations")).toBe(2);
    expect([heightOf(TALL), size(TALL)]).toEqual([4, 12]);
    expect(leaning(RUNS.delete)).toEqual(["55", "40"]);
    expect(count(RUNS.delete, "rotations")).toBe(2);
    expect(colorsHold(COLORED, new Set(RED))).toBe(true);
    expect(balanceOf(COLORED, "47")).toBe(2);
    expect(heightOf(RUNS.build.after.tree)).toBe(2);
    expect(count(RUNS.build, "rotations")).toBe(4);
    expect(lines(RUNS.build)).toHaveLength(SORTED.length);
    expect(PLAIN_READS).toBe(21);
    expect(count(RUNS.build, "looked")).toBeLessThan(PLAIN_READS);
    // a million values: 1,44 · log₂ n
    expect(minNodes(27)).toBeLessThanOrEqual(1e6);
    expect(minNodes(28)).toBeGreaterThan(1e6);
  });

  it("the challenges of the labs can be done", () => {
    const zigzag = avlFrom([56, 12, 47, 25, 38]);
    const twice = Array.from({ length: 99 }, (_, k) => k + 1).filter(
      (x) => !zigzag.nodes[String(x)] && avlInsert(zigzag, x).rotations === 2,
    );
    expect(twice.length).toBeGreaterThan(0);
    const chain = fromOrder([12, 25, 38, 47, 56]);
    expect(heightOf(rotate(rotate(chain, "12", "left"), "38", "left"))).toBe(2);
    const paints = (t: Tree) => {
      const ids = Object.keys(t.nodes);
      return Array.from({ length: 2 ** ids.length }, (_, m) =>
        colorsHold(t, new Set(ids.filter((_, k) => (m >> k) & 1))),
      ).some(Boolean);
    };
    expect([paints(SPARSE), paints(CHAIN)]).toEqual([true, false]);
  });

  it("text is complete for every step", () => {
    BAL_STEPS.forEach((step, k) => {
      const ctx = balCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(BAL_STEPS.map((_, k) => balCtx(k).line));
    const extra = [
      traceInsert(avlFrom([20, 10, 40, 30]), 35),
      traceInsert(avlFrom([30, 20]), 10),
      traceInsert(fromOrder([10, 30]), 20),
      traceInsert(SPARSE, 40),
      traceDelete(SPARSE, 30),
      traceDelete(SPARSE, 5),
      traceColors(COLORED, ["63", "74"]),
      traceColors(COLORED, []),
    ];
    for (const r of [...Object.values(RUNS), ...extra]) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(1 + 3 + 3 + 4 + 5 + 6 + 4 + 1);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(balancedCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

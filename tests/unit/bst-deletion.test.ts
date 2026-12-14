import { describe, expect, it } from "vitest";
import { layoutOf } from "@/components/viz/bst-deletion/DelScene";
import { deletionCode } from "@/content/code/bst-deletion";
import {
  COSTS,
  DEL_STEPS,
  delCtx,
  MANY,
  prefixOf,
  RUNS,
  START,
  total,
  TREE,
} from "@/content/visual/bst-deletion";
import { fromOrder, isSearchTree, shuffled } from "@/lib/algorithms/binary-search-trees/bst";
import {
  averageLive,
  childCount,
  fresh,
  traceCases,
  traceCut,
  traceDelete,
  traceMark,
  traceRoot,
  valuesOf,
  without,
  type Way,
} from "@/lib/algorithms/bst-deletion/deletion";
import { chain, heightOf, under } from "@/lib/algorithms/trees/tree";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** even values, so that odd ones are always missing */
const orders = Array.from({ length: 80 }, (_, i) => shuffled(1 + (i % 12), i).map((x) => 2 * x));
const WAYS: Way[] = ["next", "prev"];

describe("deletion from a search tree", () => {
  it("leaves the same values except one, in a search tree, never taller", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      const sorted = [...order].sort((a, b) => a - b);
      for (let x = 1; x <= 2 * order.length + 1; x++)
        for (const way of WAYS) {
          const { after } = traceDelete(t, x, way);
          expect(valuesOf(after.tree)).toEqual(sorted.filter((v) => v !== x));
          expect(isSearchTree(fresh(after.tree))).toBe(true);
          expect(heightOf(after.tree)).toBeLessThanOrEqual(heightOf(t));
          expect(after.tree).toEqual(without(t, x, way));
          expect(!!after.missing).toBe(!order.includes(x));
        }
    }
  });

  it("one child: only that subtree moves; two children: one value and one node", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      for (const x of order) {
        const id = String(x);
        const kids = childCount(t, id);
        const { trace, after } = traceDelete(t, x);
        // without its children the node leaves; with two it stays and takes a value
        expect(after.gone === id).toBe(kids < 2);
        const changed = Object.keys(after.tree.nodes).filter(
          (k) => after.tree.nodes[k].value !== t.nodes[k].value,
        );
        expect(changed).toEqual(kids === 2 ? [id] : []);
        if (kids === 2) {
          const next = Math.min(...order.filter((v) => v > x));
          expect(after.tree.nodes[id].value).toBe(String(next));
          expect(after.gone).toBe(String(next));
          expect(t.nodes[String(next)].left).toBeNull();
        }
        // one way down, at most twice
        const looked = trace.at(-1)!.counters!.looked;
        expect(looked).toBeLessThanOrEqual(2 * (heightOf(t) + 1));
      }
    }
  });

  it("on the stage nobody changes column, and only the lifted subtree changes shelf", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      const before = layoutOf(traceCases(t).after).at;
      for (const x of order) {
        const { after } = traceDelete(t, x);
        const now = layoutOf(after).at;
        const moved = new Set(after.lifted ? under(after.tree, after.lifted) : []);
        for (const id of Object.keys(after.tree.nodes)) {
          expect(now[id].col).toBe(before[id].col);
          expect(now[id].depth).toBe(before[id].depth - (moved.has(id) ? 1 : 0));
        }
      }
    }
  });

  it("the cut loses the whole subtree", () => {
    for (const order of orders) {
      const t = fromOrder(order);
      for (const x of order.slice(1)) {
        const { after } = traceCut(t, x);
        expect(after.lost).toEqual(under(t, String(x)).slice(1));
        expect(valuesOf(after.tree).length).toBe(order.length - 1 - after.lost.length);
      }
    }
  });

  it("marks keep the tree and answer like a real deletion", () => {
    for (const order of orders.filter((o) => o.length > 1)) {
      const t = fromOrder(order);
      const [x, y] = order;
      const run = traceMark(t, x, [y, x, 1]);
      expect(run.after.tree).toBe(t);
      const answers = run.trace.filter((f) => f.line === "lz-check").map((f) => f.state.answer);
      expect(answers).toEqual([true, false, false]);
    }
  });

  it("the costs of the chart come from real trees", () => {
    const t = fromOrder([2, 1, 3]);
    expect(averageLive(t)).toBeCloseTo(5 / 3);
    expect(averageLive(t, new Set(["2"]))).toBe(2);
    expect(COSTS.removed[0]).toBe(COSTS.marked[0]);
    expect(COSTS.removed[START - 1]).toBeCloseTo(1);
    for (let k = 5; k < START; k++) expect(COSTS.removed[k]).toBeLessThan(COSTS.marked[k]);
  });
});

describe("BST Deletion story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect(RUNS.cut.after.lost).toEqual(["9", "32", "37"]);
    const of = (k: number) => Object.keys(TREE.nodes).filter((id) => childCount(TREE, id) === k);
    expect([of(0).length, of(1).length, of(2).length]).toEqual([4, 2, 3]);
    expect(RUNS.leaf.after).toMatchObject({ gone: "9", lifted: undefined });
    expect(RUNS.one.after).toMatchObject({ gone: "58", lifted: "64" });
    expect(RUNS.heir.after).toMatchObject({ heir: "58", target: "44" });
    expect(valuesOf(RUNS.swap.trace[0].state.tree)).toEqual([9, 20, 32, 37, 58, 58, 64, 71, 90]);
    expect(RUNS.swap.after.lifted).toBe("64");
    expect(RUNS.near.after).toMatchObject({ gone: "90", filled: "71" });
    expect(RUNS.prev.after.tree.nodes["44"].value).toBe("37");
    expect(valuesOf(RUNS.prev.after.tree)).toEqual(valuesOf(RUNS.two.after.tree));
    const [, lose, keep] = RUNS.root.trace;
    expect([lose.line, lose.state.handle, lose.state.ignored]).toEqual(["rt-lose", "44", "71"]);
    expect([keep.line, keep.state.handle]).toEqual(["rt-keep", "71"]);
    expect(RUNS.mark.after).toMatchObject({ asked: 44, answer: false, dead: ["44"] });
    expect(COSTS.removed[MANY]).toBeLessThan(0.75 * COSTS.marked[MANY]);
    expect(total(RUNS.two)).toBe(5);
    // leaves are one more than the nodes with two children
    for (const order of orders) {
      const t = fromOrder(order);
      const n = (k: number) => Object.keys(t.nodes).filter((id) => childCount(t, id) === k).length;
      expect(n(0)).toBe(n(2) + 1);
    }
  });

  it("text is complete for every step", () => {
    DEL_STEPS.forEach((step, k) => {
      const ctx = delCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
    for (const order of orders.slice(0, 24))
      for (const x of [1, ...order])
        for (const way of WAYS)
          for (const m of traceDelete(fromOrder(order), x, way).trace)
            expect(m.message).not.toMatch(/NaN|undefined/);
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(DEL_STEPS.map((_, k) => delCtx(k).line));
    const extra = [
      traceDelete(TREE, 1),
      traceDelete(TREE, 20, "prev"),
      traceDelete(fromOrder([30, 20, 10]), 20),
      traceRoot(chain(["3", "2", "1"])),
      traceCut(TREE, 71),
    ];
    for (const r of [...Object.values(RUNS), ...extra]) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(2 + 3 + 9 + 4 + 2 + 4);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(deletionCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

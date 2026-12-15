import { describe, expect, it } from "vitest";
import { segCode } from "@/content/code/segment-trees";
import {
  ADD,
  BIG,
  CELLS,
  CHANGE,
  COSTS,
  MIN,
  prefixOf,
  PUSH,
  QUERY,
  RUNS,
  SEG_STEPS,
  segCtx,
  SHORT,
  SUM,
  total,
  WHOLE,
} from "@/content/visual/segment-trees";
import {
  byIndex,
  direct,
  heightOf,
  leafId,
  maxIndex,
  prefixSums,
  queryVisits,
  segLayout,
  shapeOf,
  traceBuild,
  traceLazyQuery,
  tracePrefixUpdate,
  traceQuery,
  traceRangeAdd,
  traceStorage,
  traceUpdate,
  updateVisits,
  valuesOf,
  visitsPerLevel,
  type Op,
} from "@/lib/algorithms/segment-trees/segtree";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** small arrays of every size from 1 to 13, the same ones every time */
const arrays = Array.from({ length: 13 }, (_, i) =>
  Array.from({ length: i + 1 }, (_, k) => ((k * 37 + i * 11) % 19) - 6),
);
const OPS: Op[] = ["sum", "min"];

describe("segment trees", () => {
  it("shape: 2n − 1 nodes, children 2i and 2i + 1, halves split at the middle", () => {
    for (const a of arrays) {
      const s = shapeOf(a.length);
      const nodes = Object.values(s.nodes);
      expect(nodes).toHaveLength(2 * a.length - 1);
      expect(new Set(nodes.map((x) => x.index)).size).toBe(nodes.length);
      expect(maxIndex(s)).toBeLessThan(4 * a.length);
      for (const nd of nodes) {
        if (!nd.left || !nd.right) {
          expect(nd.lo).toBe(nd.hi);
          continue;
        }
        const [l, r] = [s.nodes[nd.left], s.nodes[nd.right]];
        expect([l.index, r.index]).toEqual([2 * nd.index, 2 * nd.index + 1]);
        expect([l.lo, l.hi + 1, r.hi]).toEqual([nd.lo, r.lo, nd.hi]);
        expect(l.hi).toBe((nd.lo + nd.hi) >> 1);
      }
      expect(heightOf(s)).toBe(Math.ceil(Math.log2(a.length)));
    }
  });

  it("build: every node holds its stretch of the array, made children first", () => {
    for (const a of arrays)
      for (const op of OPS) {
        const run = traceBuild(a, op);
        expect(run.trace).toHaveLength(2 * a.length - 1);
        for (const nd of Object.values(run.shape.nodes))
          expect(run.after.values[nd.id]).toBe(direct(a, op, nd.lo, nd.hi));
        const order = run.trace.map((t) => t.state.current!);
        for (const nd of Object.values(run.shape.nodes))
          if (nd.left) expect(order.indexOf(nd.id)).toBeGreaterThan(order.indexOf(nd.right!));
      }
  });

  it("every query agrees with a plain loop, and visits at most four nodes a level", () => {
    for (const a of arrays)
      for (const op of OPS)
        for (let l = 0; l < a.length; l++)
          for (let r = l; r < a.length; r++) {
            const run = traceQuery(a, op, l, r);
            expect(run.after.answer).toBe(direct(a, op, l, r));
            expect(total(run)).toBe(queryVisits(a.length, l, r));
            expect(Math.max(...visitsPerLevel(a.length, l, r))).toBeLessThanOrEqual(4);
            expect(visitsPerLevel(a.length, l, r).reduce((x, y) => x + y)).toBe(total(run));
            // the pieces taken whole cover the range exactly once
            const cells = run.after.taken.flatMap((id) => {
              const nd = run.shape.nodes[id];
              return Array.from({ length: nd.hi - nd.lo + 1 }, (_, k) => nd.lo + k);
            });
            expect(cells).toEqual(Array.from({ length: r - l + 1 }, (_, k) => l + k));
          }
  });

  it("an update changes one leaf and the nodes above it, and nothing else", () => {
    for (const a of arrays)
      for (const op of OPS)
        for (let i = 0; i < a.length; i++) {
          const run = traceUpdate(a, op, i, 42);
          const next = a.map((x, k) => (k === i ? 42 : x));
          expect(run.after.values).toEqual(valuesOf(run.shape, next, op));
          expect(total(run)).toBe(updateVisits(a.length, i));
          expect(run.after.changed[0]).toBe(leafId(i));
          const above = run.after.changed.map((id) => run.shape.nodes[id]);
          expect(above.every((nd) => nd.lo <= i && i <= nd.hi)).toBe(true);
        }
  });

  it("prefix sums: one change rewrites every prefix from that cell on", () => {
    for (const a of arrays)
      for (let i = 0; i < a.length; i++) {
        const run = tracePrefixUpdate(a, i, 7);
        expect(run.after.prefix).toEqual(prefixSums(a.map((x, k) => (k === i ? 7 : x))));
        expect(run.after.fixed).toHaveLength(a.length - i);
      }
  });

  it("lazy addition and the query after it give the sums of the changed array", () => {
    for (const a of arrays)
      for (let l = 0; l < a.length; l++)
        for (let r = l; r < a.length; r++) {
          const add = traceRangeAdd(a, l, r, 3);
          const next = a.map((x, k) => (k >= l && k <= r ? x + 3 : x));
          expect(add.after.values[add.shape.root]).toBe(direct(next, "sum", 0, a.length - 1));
          expect(add.after.cells).toEqual(next);
          expect(total(add)).toBe(queryVisits(a.length, l, r));
          // a node without a mark above it is right; the others wait
          const waiting = new Set(add.after.stale);
          for (const nd of Object.values(add.shape.nodes))
            if (!waiting.has(nd.id))
              expect(add.after.values[nd.id]).toBe(direct(next, "sum", nd.lo, nd.hi));
          for (let ql = 0; ql < a.length; ql += 2)
            for (let qr = ql; qr < a.length; qr += 3)
              expect(traceLazyQuery(add.after, ql, qr).after.answer).toBe(
                direct(next, "sum", ql, qr),
              );
        }
  });

  it("storage: index order is level by level, the layout puts parents over children", () => {
    for (const a of arrays) {
      const s = shapeOf(a.length);
      const ids = byIndex(s);
      expect(traceStorage(a, "sum").trace.map((t) => t.state.current)).toEqual(ids);
      const depths = ids.map((id) => s.nodes[id].depth);
      expect(depths).toEqual([...depths].sort((x, y) => x - y));
      const { at } = segLayout(s);
      for (const nd of Object.values(s.nodes)) {
        expect(at[nd.id].depth).toBe(nd.depth);
        if (nd.left) expect(at[nd.id].col).toBe((at[nd.left].col + at[nd.right!].col) / 2);
        else expect(at[nd.id].col).toBe(2 * nd.lo);
      }
    }
  });

  it("the costs of the chart come from the same counts", () => {
    expect(COSTS).toHaveLength(30);
    expect(BIG.n).toBe(3000);
    expect(BIG.tree).toBeLessThan(BIG.array / 10);
    expect(BIG.tree).toBeLessThan(BIG.prefix / 10);
    for (const c of COSTS) expect(c.tree).toBeLessThan(4 * Math.ceil(Math.log2(c.n) + 1));
  });
});

describe("Segment trees story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect(SUM).toBe(36);
    expect(RUNS.problem.after.fixed).toHaveLength(CELLS.length - CHANGE.cell);
    expect(total(RUNS.build)).toBe(15);
    expect(RUNS.build.after.values["0-7"]).toBe(36);
    expect(RUNS.whole.after).toMatchObject({ answer: 17, taken: ["0-3"] });
    expect(total(RUNS.whole)).toBe(3);
    expect(RUNS.query.after.taken).toEqual(["1-1", "2-3", "4-5", "6-6"]);
    expect(RUNS.query.after.answer).toBe(direct(CELLS, "sum", ...QUERY));
    expect(total(RUNS.query)).toBe(11);
    expect(total(RUNS.update)).toBe(4);
    expect(RUNS.update.after.values["0-7"]).toBe(33);
    expect(RUNS.min.after.answer).toBe(direct(CELLS, "min", ...MIN));
    expect(RUNS.min.after.answer).toBe(1);
    expect(maxIndex(shapeOf(SHORT.length))).toBe(13);
    expect(total(RUNS.uneven)).toBe(11);
    expect(RUNS.lazy.after.lazy).toEqual({ "2-3": ADD.v, "4-7": ADD.v });
    expect(RUNS.lazy.after.values["0-7"]).toBe(SUM + ADD.v * (ADD.r - ADD.l + 1));
    expect(total(RUNS.lazy)).toBe(5);
    expect(RUNS.push.after.answer).toBe(CELLS[4] + CELLS[5] + 2 * ADD.v);
    expect(RUNS.push.trace.filter((t) => t.line === "lq-push")).toHaveLength(1);
    expect(RUNS.push.after.lazy).toEqual({ "2-3": 2, "4-5": 2, "6-7": 2 });
    expect(RUNS.push.after.stale).toEqual(["2-2", "3-3", "4-4", "5-5", "6-6", "7-7"]);
    expect(WHOLE[1] - WHOLE[0] + 1).toBe(4);
    expect(PUSH).toEqual([4, 5]);
  });

  it("the answers of the practice questions", () => {
    expect(Object.keys(shapeOf(8).nodes)).toHaveLength(15);
    expect(traceQuery(CELLS, "sum", 2, 5).after.taken).toHaveLength(2);
    expect(total(traceQuery(CELLS, "sum", 2, 5))).toBe(7);
    expect(updateVisits(16, 5)).toBe(5);
    expect(maxIndex(shapeOf(6))).toBe(13);
    expect(RUNS.lazy.after.values["4-5"]).toBe(CELLS[4] + CELLS[5]);
    expect(RUNS.lazy.after.stale).toContain("4-5");
  });

  it("text is complete for every step", () => {
    SEG_STEPS.forEach((step, k) => {
      const ctx = segCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(SEG_STEPS.map((_, k) => segCtx(k).line));
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(3 + 1 + 2 + 4 + 3 + 5 + 5);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(segCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

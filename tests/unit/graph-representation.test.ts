import { describe, expect, it } from "vitest";
import { repCode } from "@/content/code/graph-representation";
import {
  BIG,
  CELLS,
  G,
  GD,
  GW,
  HUGE,
  LAYOUT,
  prefixOf,
  reads,
  REP_STEPS,
  repCtx,
  RUNS,
  SPACE,
} from "@/content/visual/graph-representation";
import {
  cellsOf,
  edgeKey,
  hasEdge,
  listOf,
  matrixOf,
  neighboursOf,
  parseGraph,
  randomGraph,
  readsOf,
  zigzagLayout,
  type Graph,
} from "@/lib/algorithms/graphs/graph";
import {
  entriesOf,
  missingOf,
  scanCosts,
  storedState,
  traceEdges,
  traceHasEdgeList,
  traceHasEdgeMatrix,
  traceNeighbours,
  traceRow,
} from "@/lib/algorithms/graph-representation/represent";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** small random graphs, the same ones every time */
const graphs: Graph[] = Array.from({ length: 40 }, (_, i) => {
  const n = 2 + (i % 9);
  return randomGraph(n, (i * 7) % ((n * (n - 1)) / 2 + 1), 99 + i);
});

describe("graph representation", () => {
  it("the list and the matrix hold the same edges; the list has 2E entries", () => {
    for (const g of graphs) {
      const list = listOf(g);
      const m = matrixOf(g);
      expect(entriesOf(list)).toBe(2 * g.edges.length);
      g.nodes.forEach((u, i) =>
        g.nodes.forEach((v, j) => {
          const inList = list[u].some((x) => x.to === v);
          expect(m[i][j] === 1, `${u}${v}`).toBe(inList);
          expect(m[i][j]).toBe(m[j][i]);
          expect(hasEdge(g, u, v)).toBe(inList);
        }),
      );
      // the sum of degrees is 2E, so the odd degrees come in pairs
      const odd = g.nodes.filter((u) => list[u].length % 2 === 1).length;
      expect(odd % 2).toBe(0);
      expect(cellsOf(g)).toEqual({
        list: g.nodes.length + 2 * g.edges.length,
        entries: 2 * g.edges.length,
        matrix: g.nodes.length ** 2,
        edges: g.edges.length,
      });
    }
  });

  it("the lesson graph: lists as in the lesson, 18 cells against 36", () => {
    const list = listOf(G);
    expect(Object.fromEntries(G.nodes.map((n) => [n, list[n].map((x) => x.to).join("")]))).toEqual({
      A: "BC",
      B: "ADE",
      C: "AF",
      D: "B",
      E: "BF",
      F: "CE",
    });
    expect(CELLS).toEqual({ list: 18, entries: 12, matrix: 36, edges: 6 });
    expect(RUNS.edges.after.list).toEqual(list);
    expect(RUNS.edges.trace.filter((t) => t.line === "ae-uv")).toHaveLength(6);
    expect(RUNS.nodes.after.nodes).toEqual(G.nodes);
    expect(Object.keys(LAYOUT).sort()).toEqual(G.nodes);
  });

  it("reads: the list follows the degree, the matrix is V for a row and 1 for a cell", () => {
    expect(RUNS.neighbours.after.found).toEqual(["A", "D", "E"]);
    expect(reads(RUNS.neighbours)).toBe(3);
    expect(reads(RUNS.list)).toBe(2);
    expect(RUNS.list.after.found).toEqual(["B", "F"]);
    expect(reads(RUNS.row)).toBe(6);
    expect(RUNS.row.after.found).toEqual(["B", "F"]);
    expect(reads(RUNS.matrix)).toBe(2);
    expect(RUNS.matrix.trace.map((t) => t.state.answer)).toEqual([true, false]);
    expect(RUNS.ask.after.answer).toBe(false);
    expect(reads(RUNS.ask)).toBe(3);
    for (const g of graphs)
      for (const u of g.nodes)
        for (const v of g.nodes) {
          if (u === v) continue;
          const s = storedState(g);
          const r = readsOf(g, u, v);
          expect(reads(traceNeighbours(s, u))).toBe(r.neighbours.list);
          expect(traceNeighbours(s, u).after.found).toEqual(neighboursOf(g, u));
          expect(reads(traceRow(s, u))).toBe(r.neighbours.matrix);
          expect(traceRow(s, u).after.found.sort()).toEqual([...neighboursOf(g, u)].sort());
          const ask = traceHasEdgeList(s, u, v);
          expect(reads(ask)).toBe(r.has.list);
          expect(ask.after.answer).toBe(hasEdge(g, u, v));
          expect(traceHasEdgeMatrix(s, [[u, v]]).after.answer).toBe(hasEdge(g, u, v));
        }
  });

  it("the trap: one entry per edge, D's list is empty, six entries missing", () => {
    const trap = RUNS.trap;
    expect(trap.after.list.D).toEqual([]);
    expect(trap.after.missing).toHaveLength(6);
    expect(entriesOf(trap.after.list)).toBe(6);
    expect(trap.after.missing).toEqual(missingOf(G, trap.after.list));
    expect(trap.trace.at(-1)!.message).toContain("η λίστα του D είναι άδεια".replace("η", "Η"));
    // on random graphs, writing one way loses exactly E entries
    for (const g of graphs) {
      const broken = traceEdges(g, { oneWay: true }).after;
      expect(broken.missing).toHaveLength(g.edges.length);
      expect(entriesOf(broken.list)).toBe(g.edges.length);
    }
  });

  it("direction: one entry per arc, B sees D and E but not A; weights: B's cheapest is E", () => {
    expect(entriesOf(RUNS.directed.after.list)).toBe(GD.edges.length);
    expect(RUNS.directed.after.found).toEqual(["D", "E"]);
    const m = matrixOf(GD);
    expect(m[0][1]).toBe(1);
    expect(m[1][0]).toBe(0);
    expect(RUNS.weights.after.best).toEqual({ to: "E", w: 3 });
    expect(reads(RUNS.weights)).toBe(3);
    expect(matrixOf(GW)[0][1]).toBe(4);
    expect(edgeKey({ u: "B", v: "A" }, false)).toBe("A-B");
    expect(edgeKey({ u: "B", v: "A" }, true)).toBe("B-A");
  });

  it("space: the matrix grows with V, the sparse list stays at 5 cells per node", () => {
    expect(SPACE).toHaveLength(30);
    expect(BIG.v).toBe(120);
    for (const c of SPACE) {
      expect(c.matrix).toBe(c.v);
      // 4 nodes hold only 6 edges, not 8
      expect(c.sparse).toBe(c.v === 4 ? 4 : 5);
      expect(c.dense).toBeLessThan(c.matrix);
      expect(c.dense).toBeGreaterThan(c.v / 2 - 1);
    }
    expect(HUGE.cells.list).toBe(11_000_000);
    const scan = scanCosts(500, 4);
    expect(scan.listReads).toBe(2 * scan.e);
    expect(scan.seen).toBe(2 * scan.e);
    expect(scan.matrixReads).toBe(500 * 500);
    expect(scan.listCells).toBe(500 + 2 * scan.e);
  });

  it("typed graphs: edges, arrows and weights are read, mistakes are named", () => {
    const ok = parseGraph("A-B, b-c:3".replace(":3", ""));
    expect(ok.ok && ok.graph.nodes).toEqual(["A", "B", "C"]);
    const arcs = parseGraph("A>B, B>A");
    expect(arcs.ok && arcs.graph.directed).toBe(true);
    const w = parseGraph("A-B:4, B-C:0");
    expect(w.ok && w.weighted).toBe(true);
    for (const bad of [
      "A-A",
      "A-B, A>C",
      "A-B:1, B-C",
      "A-B, B-A",
      "AB",
      "A-B, C-D, E-F, G-H, I-J",
    ])
      expect(parseGraph(bad).ok, bad).toBe(false);
    const z = zigzagLayout(["A", "B", "C", "D"]);
    expect(z.B).toEqual({ t: 0.62, d: 0 });
  });

  it("texts have numbers from the runs, for every step", () => {
    REP_STEPS.forEach((step, k) => {
      const ctx = repCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
    const text = REP_STEPS.map((s, k) => s.view(repCtx(k)).body.join(" ")).join(" ");
    expect(text).toContain("**18 κελιά**");
    expect(text).toContain("**36 κελιά**");
    expect(text).toContain("**6 αναγνώσεις**");
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(REP_STEPS.map((_, k) => repCtx(k).line));
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect([...lines].sort()).toEqual(
      [
        "ae-end",
        "ae-uv",
        "ae-vu",
        "ar-end",
        "ar-uv",
        "bd-end",
        "bd-uv",
        "ch-begin",
        "ch-best",
        "ch-end",
        "ch-loop",
        "gn-end",
        "gn-loop",
        "he-begin",
        "he-loop",
        "he-miss",
        "mr-begin",
        "mr-cell",
        "mr-end",
        "mr-hit",
        "mx-read",
        "nb-begin",
        "nb-end",
        "nb-visit",
      ].sort(),
    );
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(repCode[lang]!);
      for (const l of [...lines, "he-hit"])
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

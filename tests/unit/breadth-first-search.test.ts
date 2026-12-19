import { describe, expect, it } from "vitest";
import { bfsCode } from "@/content/code/breadth-first-search";
import {
  BFS_STEPS,
  bfsCtx,
  BIG,
  COSTS,
  enqueued,
  FULL,
  G,
  GRID,
  GW,
  LATE,
  LAYOUT,
  MAZE_RUN,
  prefixOf,
  RUNS,
  WORLD,
} from "@/content/visual/breadth-first-search";
import {
  allRoutes,
  bandsOf,
  distances,
  lateOnGrid,
  parseGrid,
  ringLayout,
  ringSizes,
  ringsOf,
  routeOf,
  traceBfs,
  traceGrid,
  tracePath,
  traceWaves,
  wrongOf,
} from "@/lib/algorithms/breadth-first-search/bfs";
import { hasEdge, listOf, randomGraph, seeded, type Graph } from "@/lib/algorithms/graphs/graph";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** small random graphs, half of them with a direction */
const graphs: Graph[] = Array.from({ length: 60 }, (_, i) => {
  const n = 2 + (i % 8);
  const g = randomGraph(n, (i * 5) % ((n * (n - 1)) / 2 + 1), 300 + i);
  return { ...g, directed: i % 2 === 1 };
});

/** distances by relaxing every edge V times: no queue involved */
function brute(g: Graph, starts: string[]) {
  const d = new Map(g.nodes.map((n) => [n, starts.includes(n) ? 0 : Infinity]));
  for (let k = 0; k < g.nodes.length; k++)
    for (const e of g.edges) {
      d.set(e.v, Math.min(d.get(e.v)!, d.get(e.u)! + 1));
      if (!g.directed) d.set(e.u, Math.min(d.get(e.u)!, d.get(e.v)! + 1));
    }
  return Object.fromEntries([...d].filter(([, x]) => x < Infinity));
}

describe("breadth-first search", () => {
  it("distances are the fewest edges, from one or two starts; every node enters once", () => {
    for (const g of graphs)
      for (const starts of [[g.nodes[0]], [g.nodes[0], g.nodes.at(-1)!]]) {
        const want = brute(g, starts);
        expect(distances(g, starts)).toEqual(want);
        const run = traceBfs(g, starts);
        expect(run.after.dist).toEqual(want);
        const reached = Object.keys(want).length;
        expect(enqueued(run)).toBe(reached);
        expect(run.after.order).toHaveLength(reached);
        expect(new Set(run.after.order).size).toBe(reached);
        const list = listOf(g);
        expect(run.trace.at(-1)!.counters!.reads).toBe(
          run.after.order.reduce((s, n) => s + list[n].length, 0),
        );
      }
  });

  it("the queue never holds more than two distances, the smaller ones in front", () => {
    for (const g of graphs)
      for (const { state } of traceBfs(g, [g.nodes[0]]).trace) {
        const ds = state.queue.map((q) => state.dist[q.node]);
        expect(ds).toEqual([...ds].sort((a, b) => a - b));
        if (ds.length) expect(ds.at(-1)! - ds[0]).toBeLessThanOrEqual(1);
      }
  });

  it("the waves and the queue agree; the route is a shortest one, made of real edges", () => {
    for (const g of graphs) {
      const s = g.nodes[0];
      const run = traceBfs(g, [s]);
      const waves = traceWaves(g, s);
      expect(waves.after.dist).toEqual(run.after.dist);
      expect(waves.after.ring + 1).toBe(ringsOf(g, [s]).length);
      for (const t of g.nodes) {
        const route = routeOf(tracePath(run.after, t).after);
        if (run.after.dist[t] === undefined) expect(route).toEqual([]);
        else {
          expect(route).toHaveLength(run.after.dist[t] + 1);
          expect([route[0], route.at(-1)]).toEqual([s, t]);
          for (let i = 1; i < route.length; i++)
            expect(hasEdge(g, route[i - 1], route[i])).toBe(true);
        }
      }
    }
  });

  it("the lesson: steps 2 to 5 are one run, cut in four", () => {
    const parts = [RUNS.first, RUNS.order, RUNS.seen, RUNS.done].flatMap((r) => r.trace);
    expect(parts).toEqual(FULL.trace);
    expect(RUNS.first.after.queue.map((q) => q.node)).toEqual(["B", "C"]);
    expect(RUNS.order.after.queue.map((q) => q.node)).toEqual(["C", "D", "E"]);
    expect(RUNS.seen.after.queue.map((q) => q.node)).toEqual(["D", "E", "F"]);
    expect(FULL.after.dist).toEqual({ A: 0, B: 1, C: 1, D: 2, E: 2, F: 2 });
    expect(FULL.after.tree).not.toContain("E-F");
    expect(FULL.after.tree).toHaveLength(5);
    expect(routeOf(RUNS.path.after)).toEqual(["A", "C", "F"]);
  });

  it("the stack finds the same nodes but a wrong distance for E; direction leaves three out", () => {
    expect(wrongOf(RUNS.stack.after)).toEqual([{ node: "E", got: 3, want: 2 }]);
    for (const g of graphs) {
      const stack = traceBfs(g, [g.nodes[0]], "stack").after;
      expect(Object.keys(stack.dist).sort()).toEqual(
        Object.keys(distances(g, [g.nodes[0]])).sort(),
      );
      for (const w of wrongOf(stack)) expect(w.got).toBeGreaterThan(w.want);
    }
    expect(RUNS.reach.after.dist).toEqual({ B: 0, D: 1, E: 1 });
  });

  it("marking late: F enters twice; on a grid the entries explode", () => {
    expect(enqueued(RUNS.late)).toBe(7);
    expect(RUNS.late.trace.some((t) => t.state.queue.map((q) => q.node).join() === "F,F")).toBe(
      true,
    );
    expect(LATE).toEqual({ cells: 100, entries: 184755 });
    // the formula against the loop itself
    for (const n of [2, 3, 4, 5]) {
      const nodes = Array.from({ length: n * n }, (_, i) => String(i));
      const edges = nodes.flatMap((u, i) => [
        ...(i % n < n - 1 ? [{ u, v: nodes[i + 1] }] : []),
        ...(i + n < n * n ? [{ u, v: nodes[i + n] }] : []),
      ]);
      const adj = listOf({ nodes, edges, directed: false });
      const seen = new Set<string>();
      const queue = ["0"];
      for (let head = 0; head < queue.length; head++) {
        seen.add(queue[head]);
        for (const { to } of adj[queue[head]]) if (!seen.has(to)) queue.push(to);
      }
      expect(lateOnGrid(n).entries).toBe(queue.length);
    }
  });

  it("weights: BFS's route costs 11, the cheapest 8", () => {
    expect(RUNS.weights.after.routes).toEqual([
      { nodes: ["A", "C", "F"], cost: 11 },
      { nodes: ["A", "B", "E", "F"], cost: 8 },
    ]);
    expect(allRoutes(GW, "A", "F")).toHaveLength(2);
  });

  it("the grid: the same distances as a graph of its free cells", () => {
    const next = seeded(48);
    const random = Array.from({ length: 20 }, () => ({
      rows: 6,
      cols: 7,
      walls: new Set(Array.from({ length: 12 }, () => 1 + Math.floor(next() * 41))),
      starts: [0],
    }));
    for (const g of [GRID, ...random]) {
      const free = Array.from({ length: g.rows * g.cols }, (_, i) => i).filter(
        (i) => !g.walls.has(i),
      );
      const isFree = new Set(free);
      const graph: Graph = {
        nodes: free.map(String),
        edges: free.flatMap((i) => [
          ...(i % g.cols < g.cols - 1 && isFree.has(i + 1) ? [{ u: `${i}`, v: `${i + 1}` }] : []),
          ...(isFree.has(i + g.cols) ? [{ u: `${i}`, v: `${i + g.cols}` }] : []),
        ]),
        directed: false,
      };
      const want = distances(graph, g.starts.map(String));
      const all = traceGrid({ ...g, target: undefined }).after;
      for (const i of free) expect(all.dist[i]).toBe(want[i] ?? -1);
    }
    const { after } = MAZE_RUN;
    expect(after.dist[GRID.target!]).toBe(15);
    expect(after.path).toHaveLength(16);
    expect([after.path[0], after.path.at(-1)]).toEqual([GRID.starts[0], GRID.target]);
    const closed = traceGrid(parseGrid(["S#T", ".#."]));
    expect(closed.after.path).toEqual([]);
    expect(closed.trace.at(-1)!.message).toContain("χωρίς να βρεθεί");
  });

  it("layout: the lesson's rings are strips; typed graphs get one column per distance", () => {
    const bands = bandsOf(LAYOUT, distances(G, ["A"]))!;
    expect(bands.map((b) => b.distance)).toEqual([0, 1, 2]);
    expect(bandsOf(LAYOUT, distances(G, ["E"]))).toBeUndefined();
    for (const g of graphs) {
      const s = [g.nodes[0]];
      const layout = ringLayout(g, s);
      expect(Object.keys(layout).sort()).toEqual([...g.nodes].sort());
      const spots = Object.values(layout).map((p) => `${p.t.toFixed(3)}:${p.d}`);
      expect(new Set(spots).size).toBe(spots.length);
      const d = distances(g, s);
      if (g.nodes.every((n) => d[n] !== undefined))
        expect(bandsOf(layout, d)).toHaveLength(ringsOf(g, s).length);
    }
  });

  it("cost: one entry per node, 2E list reads, V² matrix cells", () => {
    expect(COSTS).toHaveLength(20);
    for (const c of COSTS) {
      expect(c.queue).toBe(1);
      expect(c.list).toBeCloseTo((2 * c.e) / c.v);
      expect(c.matrix).toBe(c.v);
    }
    expect([BIG.v, BIG.list]).toEqual([40, 4]);
    expect(WORLD.rings.reduce((a, b) => a + b, 0)).toBe(WORLD.reached);
    const small = ringSizes(200, 4);
    expect(small.reads).toBeLessThanOrEqual(2 * small.e);
    expect(small.rings[0]).toBe(1);
  });

  it("texts have numbers from the runs, for every step", () => {
    BFS_STEPS.forEach((step, k) => {
      const ctx = bfsCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of [...ctx.micro, ...ctx.grid])
        expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
    const text = BFS_STEPS.map((s, k) => s.view(bfsCtx(k)).body.join(" ")).join(" ");
    for (const part of ["**A → C → F**", "**184.755**", "**15 βήματα**", "κόστος **11**", "**8**"])
      expect(text).toContain(part);
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(BFS_STEPS.map((_, k) => bfsCtx(k).line));
    for (const r of [...Object.values(RUNS), MAZE_RUN]) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBeGreaterThan(20);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(bfsCode[lang]!);
      for (const l of [...lines, "pa-none"])
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

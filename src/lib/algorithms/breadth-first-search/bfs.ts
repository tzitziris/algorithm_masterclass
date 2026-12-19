/**
 * Breadth-First Search: from a start node outwards, ring by ring, with one
 * queue. The same loop with a stack, the same loop with the mark put too
 * late, the route back through the parents, and the search on a grid. Every
 * trace records what leaves and what enters the queue, so the stage, the code
 * and the counts agree.
 */
import {
  keyOf,
  listOf,
  randomGraph,
  seeded,
  type Graph,
  type GraphLayout,
} from "@/lib/algorithms/graphs/graph";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

/** one entry of the queue: the id keeps the same block moving along the shelf */
export interface Item {
  id: string;
  node: string;
}
export type Mode = "queue" | "stack" | "late";

export interface BfsState {
  graph: Graph;
  mode: Mode | "waves" | "path" | "weights";
  starts: string[];
  /** what waits, front (or bottom) first; in the wave version, the ring */
  queue: Item[];
  /** distance in edges, for the nodes seen so far */
  dist: Record<string, number>;
  parent: Record<string, string>;
  /** nodes in the order they left the queue */
  order: string[];
  /** the node taken out now, and the neighbour looked at */
  at?: string;
  via?: string;
  verdict?: "new" | "seen";
  /** edges that discovered a node */
  tree: string[];
  /** the edge read now */
  hot?: string;
  /** rings drawn on the floor: all distances up to this one */
  ring: number;
  /** late marking: the nodes marked so far */
  marked?: string[];
  /** the route back, from the target to the start */
  path: string[];
  /** weights: edges added so far, and the sum */
  sum?: number;
  routes?: { nodes: string[]; cost: number }[];
  finished?: boolean;
}
export interface BfsRun {
  trace: Trace<BfsState>;
  after: BfsState;
}

export const COUNTERS = ["enqueued", "reads"];
const list = (xs: readonly string[]) =>
  xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} και ${xs.at(-1)}`;
const edgesWord = (n: number) => (n === 1 ? "1 ακμή" : `${n} ακμές`);

/** distances from the nearest of the starts, as a plain function: what every trace must match */
export function distances(g: Graph, starts: readonly string[]) {
  const adj = listOf(g);
  const dist: Record<string, number> = Object.fromEntries(starts.map((s) => [s, 0]));
  let ring = [...new Set(starts)];
  for (let d = 1; ring.length; d++) {
    const next: string[] = [];
    for (const u of ring)
      for (const { to } of adj[u])
        if (dist[to] === undefined) {
          dist[to] = d;
          next.push(to);
        }
    ring = next;
  }
  return dist;
}
/** the nodes of every distance, nearest first */
export function ringsOf(g: Graph, starts: readonly string[]) {
  const dist = distances(g, starts);
  const rings: string[][] = [];
  for (const n of g.nodes) if (dist[n] !== undefined) (rings[dist[n]] ??= []).push(n);
  return rings;
}

const fresh = (graph: Graph, starts: string[], mode: BfsState["mode"]): BfsState => ({
  graph,
  mode,
  starts,
  queue: [],
  dist: {},
  parent: {},
  order: [],
  tree: [],
  ring: 0,
  path: [],
});

function recorder(s: BfsState) {
  const rec = new TraceRecorder<BfsState>(COUNTERS);
  const push = (line: string, message: string) =>
    rec.push({
      line,
      message,
      state: {
        ...s,
        queue: [...s.queue],
        dist: { ...s.dist },
        parent: { ...s.parent },
        order: [...s.order],
        tree: [...s.tree],
        path: [...s.path],
        marked: s.marked && [...s.marked],
        routes: s.routes?.map((r) => ({ nodes: [...r.nodes], cost: r.cost })),
      },
    });
  const quiet = () => {
    delete s.at;
    delete s.via;
    delete s.verdict;
    delete s.hot;
  };
  return { rec, push, quiet };
}
const done = (rec: TraceRecorder<BfsState>): BfsRun => ({
  trace: rec.steps,
  after: rec.steps[rec.steps.length - 1].state,
});

/** Ring by ring: from all nodes at distance d to all nodes at distance d + 1. */
export function traceWaves(g: Graph, start: string): BfsRun {
  const s = fresh(g, [start], "waves");
  const { rec, push } = recorder(s);
  const adj = listOf(g);
  let n = 0;
  let ring = [start];
  s.dist[start] = 0;
  s.queue = [{ id: `${start}${n++}`, node: start }];
  rec.count("enqueued");
  push("wv-begin", `Δακτύλιος 0: μόνο η αφετηρία, ο ${start}. Απέχει 0 ακμές από τον εαυτό του.`);
  for (let d = 1; ; d++) {
    const next: string[] = [];
    for (const u of ring)
      for (const { to } of adj[u]) {
        rec.count("reads");
        if (s.dist[to] !== undefined) continue;
        s.dist[to] = d;
        s.parent[to] = u;
        s.tree.push(keyOf(u, to, g.directed));
        next.push(to);
        rec.count("enqueued");
      }
    s.order.push(...ring);
    if (!next.length) break;
    ring = next;
    s.ring = d;
    s.queue = next.map((node) => ({ id: `${node}${n++}`, node }));
    push(
      "wv-next",
      `Δακτύλιος ${d}: ${list(next)}. ${next.length === 1 ? "Απέχει" : "Απέχουν"} ${edgesWord(d)} από τον ${start}.`,
    );
  }
  s.queue = [];
  s.finished = true;
  push(
    "wv-end",
    `Κανένας νέος κόμβος: τέλος. Βρέθηκαν ${s.order.length} κόμβοι σε ${s.ring + 1} δακτυλίους.`,
  );
  return done(rec);
}

/**
 * The loop itself. `queue`: BFS. `stack`: the same loop taking the newest
 * entry. `late`: the trap, where a node is marked when it leaves the queue,
 * not when it enters.
 */
export function traceBfs(g: Graph, starts: string[], mode: Mode = "queue"): BfsRun {
  const s = fresh(g, starts, mode);
  const { rec, push, quiet } = recorder(s);
  const adj = listOf(g);
  const tag = mode === "queue" ? "bf" : mode === "stack" ? "st" : "ml";
  const store = mode === "stack" ? "στη στοίβα" : "στην ουρά";
  let n = 0;
  const enter = (node: string) => {
    s.queue.push({ id: `${node}${n++}`, node });
    rec.count("enqueued");
  };
  if (mode === "late") s.marked = [];
  const known = (v: string) => (mode === "late" ? s.marked!.includes(v) : s.dist[v] !== undefined);
  for (const start of starts) {
    if (s.dist[start] !== undefined) continue;
    s.dist[start] = 0;
    enter(start);
  }
  push(
    `${tag}-start`,
    mode === "late"
      ? `Ο ${starts[0]} μπαίνει στην ουρά. Κανένας κόμβος δεν έχει σημειωθεί ακόμη.`
      : starts.length > 1
        ? `Οι ${list(starts)} ξεκινούν μαζί, με απόσταση 0, και μπαίνουν όλοι στην ουρά.`
        : `Ο ${starts[0]} παίρνει απόσταση 0 και μπαίνει ${store}.`,
  );
  // without marks the trap could run for long: the lesson's graphs end well before this
  for (let guard = 0; s.queue.length && guard < 400; guard++) {
    quiet();
    const u = (mode === "stack" ? s.queue.pop() : s.queue.shift())!.node;
    s.at = u;
    const again = s.order.includes(u);
    s.order.push(u);
    if (mode === "late" && !again) s.marked!.push(u);
    push(
      `${tag}-take`,
      mode === "late"
        ? again
          ? `Βγαίνει ο ${u}, για δεύτερη φορά. Η ίδια δουλειά ξανά.`
          : `Βγαίνει ο ${u} και σημειώνεται μόλις τώρα.`
        : mode === "stack"
          ? `Βγαίνει ο ${u}, ο πιο πρόσφατος της στοίβας. Απόσταση ${s.dist[u]}.`
          : `Βγαίνει ο ${u}, ο πρώτος της ουράς. Απόσταση ${s.dist[u]}. Κοιτάμε τους γείτονές του.`,
    );
    for (const { to: v } of adj[u]) {
      rec.count("reads");
      s.via = v;
      s.hot = keyOf(u, v, g.directed);
      if (known(v)) {
        s.verdict = "seen";
        push(
          `${tag}-seen`,
          mode === "late"
            ? `Γείτονας ${v}: σημειωμένος, προσπερνάμε.`
            : `Γείτονας ${v}: έχει ήδη απόσταση ${s.dist[v]}, προσπερνάμε.`,
        );
        continue;
      }
      const twice = mode === "late" && s.queue.some((q) => q.node === v);
      if (s.dist[v] === undefined) {
        s.dist[v] = s.dist[u] + 1;
        s.parent[v] = u;
        s.tree.push(s.hot);
        s.ring = Math.max(s.ring, s.dist[v]);
      }
      enter(v);
      s.verdict = "new";
      push(
        `${tag}-new`,
        mode === "late"
          ? twice
            ? `Γείτονας ${v}: περιμένει ήδη στην ουρά, αλλά δεν έχει σημειωθεί. Μπαίνει **δεύτερη φορά**.`
            : `Γείτονας ${v}: όχι σημειωμένος, μπαίνει στην ουρά.`
          : `Γείτονας ${v}: νέος. Απόσταση ${s.dist[u]} + 1 = ${s.dist[v]}, γονιός ο ${u}, μπαίνει ${mode === "stack" ? "πάνω στη στοίβα" : "στο τέλος της ουράς"}.`,
      );
    }
  }
  quiet();
  s.finished = true;
  const lost = g.nodes.filter((x) => s.dist[x] === undefined);
  const entered = rec.counters.enqueued;
  const wrong = mode === "stack" ? wrongOf(s) : [];
  push(
    `${tag}-end`,
    mode === "late"
      ? `Η ουρά άδειασε. Μπήκαν ${entered} εγγραφές για ${s.marked!.length} κόμβους.`
      : mode === "stack"
        ? wrong.length
          ? `Η στοίβα άδειασε. Όλοι βρέθηκαν, αλλά ${list(wrong.map((w) => `ο ${w.node} πήρε ${w.got} αντί για ${w.want}`))}.`
          : "Η στοίβα άδειασε. Εδώ έτυχε όλες οι αποστάσεις να βγουν σωστές."
        : lost.length
          ? `Η ουρά άδειασε. ${lost.length === 1 ? `Ο ${lost[0]} έμεινε` : `Οι ${list(lost)} έμειναν`} με −1: καμία διαδρομή δεν φτάνει εκεί.`
          : `Η ουρά άδειασε. Κάθε κόμβος μπήκε μία φορά: ${entered} εγγραφές για ${g.nodes.length} κόμβους.`,
  );
  return done(rec);
}

/** nodes whose distance is not the true one */
export function wrongOf(s: BfsState) {
  const real = distances(s.graph, s.starts);
  return s.graph.nodes
    .filter((n) => s.dist[n] !== undefined && s.dist[n] !== real[n])
    .map((node) => ({ node, got: s.dist[node], want: real[node] }));
}

/** The route from the start to `to`: follow the parents backwards, then turn it around. */
export function tracePath(s0: BfsState, to: string): BfsRun {
  const s: BfsState = { ...s0, mode: "path", path: [], queue: [], finished: false };
  const { rec, push, quiet } = recorder(s);
  quiet();
  if (s.dist[to] === undefined) {
    push("pa-none", `Ο ${to} δεν βρέθηκε ποτέ: δεν υπάρχει διαδρομή.`);
    return done(rec);
  }
  let x: string | undefined = to;
  while (x !== undefined) {
    s.path.push(x);
    s.at = x;
    const p: string | undefined = s.parent[x];
    s.hot = p && keyOf(p, x, s.graph.directed);
    rec.count("reads");
    push(
      "pa-add",
      p === undefined
        ? `Ο ${x} είναι η αφετηρία: δεν έχει γονιό. Σταματάμε.`
        : `Ο ${x} μπαίνει στη διαδρομή. Τον βρήκαμε από τον ${p}, άρα συνεχίζουμε εκεί.`,
    );
    x = p;
  }
  quiet();
  s.finished = true;
  const route = [...s.path].reverse();
  push(
    "pa-end",
    `Η διαδρομή βγήκε ανάποδα· γυρισμένη: ${route.join(" → ")}, ${edgesWord(route.length - 1)}.`,
  );
  return done(rec);
}
export const routeOf = (s: BfsState) => [...s.path].reverse();

/* ---------- weights: fewest edges is not cheapest ---------- */

/** every simple route from a to b, cheapest first (small graphs only) */
export function allRoutes(g: Graph, a: string, b: string) {
  const adj = listOf(g);
  const out: { nodes: string[]; cost: number }[] = [];
  const go = (nodes: string[], cost: number) => {
    const u = nodes[nodes.length - 1];
    if (u === b) {
      out.push({ nodes, cost });
      return;
    }
    for (const x of adj[u]) if (!nodes.includes(x.to)) go([...nodes, x.to], cost + (x.w ?? 1));
  };
  go([a], 0);
  return out.sort((p, q) => p.cost - q.cost || p.nodes.length - q.nodes.length);
}

/** Add up the weights along BFS's route and along the cheapest one. */
export function traceWeights(g: Graph, start: string, to: string): BfsRun {
  const base = traceBfs(g, [start]).after;
  const bfsRoute = routeOf(tracePath(base, to).after);
  const best = allRoutes(g, start, to)[0];
  const s: BfsState = { ...base, mode: "weights", path: [], routes: [], finished: false };
  const { rec, push, quiet } = recorder(s);
  const adj = listOf(g);
  const walk = (nodes: string[], name: string) => {
    quiet();
    let sum = 0;
    s.path = [nodes[0]];
    s.sum = 0;
    push("wt-begin", `${name}: ${nodes.join(" → ")}. Προσθέτουμε τα βάρη των ακμών της.`);
    for (let i = 1; i < nodes.length; i++) {
      const w = adj[nodes[i - 1]].find((x) => x.to === nodes[i])!.w ?? 1;
      rec.count("reads");
      s.hot = keyOf(nodes[i - 1], nodes[i], g.directed);
      s.path.push(nodes[i]);
      s.sum = sum + w;
      push("wt-add", `${nodes[i - 1]}–${nodes[i]}: ${sum} + ${w} = ${s.sum}.`);
      sum = s.sum;
    }
    delete s.hot;
    s.routes!.push({ nodes, cost: sum });
  };
  walk(bfsRoute, "Η διαδρομή του BFS");
  walk(best.nodes, "Μια άλλη διαδρομή");
  s.finished = true;
  const [a, b] = s.routes!;
  push(
    "wt-end",
    `BFS: ${edgesWord(a.nodes.length - 1)}, κόστος ${a.cost}. Η άλλη: ${edgesWord(b.nodes.length - 1)}, κόστος ${b.cost}. Λιγότερες ακμές δεν σημαίνει φθηνότερα.`,
  );
  return done(rec);
}

/* ---------- a grid: a graph nobody stored ---------- */

export type Spot2 = readonly [number, number];
export interface GridState {
  rows: number;
  cols: number;
  /** r * cols + c of every wall */
  walls: ReadonlySet<number>;
  starts: number[];
  target?: number;
  dist: number[];
  /** distance of the last cells found */
  wave: number;
  path: number[];
  finished?: boolean;
}
export interface GridRun {
  trace: Trace<GridState>;
  after: GridState;
  /** parent of every cell, −1 for none */
  parent: number[];
}
const MOVES = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

/** "S..#" / "...T": S start, T target, # wall */
export function parseGrid(lines: readonly string[]) {
  const cols = lines[0].length;
  const walls = new Set<number>();
  const starts: number[] = [];
  let target: number | undefined;
  lines.forEach((line, r) =>
    [...line].forEach((ch, c) => {
      const id = r * cols + c;
      if (ch === "#") walls.add(id);
      if (ch === "S") starts.push(id);
      if (ch === "T") target = id;
    }),
  );
  return { rows: lines.length, cols, walls, starts, target };
}

export interface GridInput {
  rows: number;
  cols: number;
  walls: ReadonlySet<number>;
  starts: number[];
  target?: number;
}

/** BFS on a grid, recorded one ring at a time; it stops when the target is found. */
export function traceGrid(g: GridInput): GridRun {
  const dist = Array<number>(g.rows * g.cols).fill(-1);
  const parent = Array<number>(g.rows * g.cols).fill(-1);
  const rec = new TraceRecorder<GridState>(COUNTERS);
  let wave = 0;
  let path: number[] = [];
  let finished = false;
  const push = (line: string, message: string) =>
    rec.push({
      line,
      message,
      state: { ...g, dist: [...dist], wave, path: [...path], finished },
    });
  let ring = [...g.starts];
  for (const s of ring) {
    dist[s] = 0;
    rec.count("enqueued");
  }
  push(
    "gr-start",
    ring.length > 1
      ? `${ring.length} αφετηρίες, όλες με απόσταση 0, μπαίνουν στην ουρά.`
      : "Η αφετηρία S παίρνει απόσταση 0 και μπαίνει στην ουρά.",
  );
  let hit = g.target !== undefined && dist[g.target] === 0;
  while (ring.length && !hit) {
    const next: number[] = [];
    for (const id of ring) {
      const [r, c] = [Math.floor(id / g.cols), id % g.cols];
      for (const [dr, dc] of MOVES) {
        const [nr, nc] = [r + dr, c + dc];
        rec.count("reads");
        if (nr < 0 || nr >= g.rows || nc < 0 || nc >= g.cols) continue;
        const to = nr * g.cols + nc;
        if (g.walls.has(to) || dist[to] !== -1) continue;
        dist[to] = dist[id] + 1;
        parent[to] = id;
        rec.count("enqueued");
        next.push(to);
      }
    }
    if (!next.length) break;
    wave++;
    ring = next;
    hit = g.target !== undefined && dist[g.target] !== -1;
    push(
      "gr-new",
      `Απόσταση ${wave}: ${next.length} ${next.length === 1 ? "νέο κελί" : "νέα κελιά"}${hit ? ", και ανάμεσά τους ο στόχος T" : ""}.`,
    );
  }
  if (hit) for (let x = g.target!; x !== -1; x = parent[x]) path.push(x);
  path = path.reverse();
  finished = true;
  const found = dist.filter((d) => d >= 0).length;
  push(
    "gr-end",
    g.target === undefined
      ? `Η ουρά άδειασε: ${found} κελιά βρέθηκαν, το πιο μακρινό σε απόσταση ${wave}.`
      : hit
        ? `Ο στόχος απέχει ${dist[g.target]} βήματα. Η πράσινη διαδρομή βγήκε από τους γονιούς, χωρίς να φτιάξουμε λίστα γειτνίασης.`
        : `Η ουρά άδειασε χωρίς να βρεθεί ο στόχος: τα τείχη τον έχουν κλείσει. Βρέθηκαν ${found} κελιά.`,
  );
  return { trace: rec.steps, after: rec.steps[rec.steps.length - 1].state, parent };
}

/* ---------- counting ---------- */

/** Entries of the queue on an n × n grid without walls, mark early and mark late. */
export function lateOnGrid(n: number) {
  // the copies of a cell are the copies of the cells one step nearer, added up
  const copies = Array.from({ length: n }, () => Array<number>(n).fill(1));
  let total = 0;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (r && c) copies[r][c] = copies[r - 1][c] + copies[r][c - 1];
      total += copies[r][c];
    }
  return { cells: n * n, entries: total };
}

/**
 * Work per node to search a whole sparse graph (2 edges per node), starting
 * again from every node not seen yet: entries of the queue, list reads, and
 * the reads of the same search on a matrix. Counted while it runs.
 */
export function bfsCosts(points: number, step: number) {
  return Array.from({ length: points }, (_, k) => {
    const v = (k + 1) * step;
    const g = randomGraph(v, 2 * v, 20261219 + 7 * k);
    const adj = listOf(g);
    const seen = new Set<string>();
    let enqueued = 0;
    let reads = 0;
    let matrix = 0;
    for (const s of g.nodes) {
      if (seen.has(s)) continue;
      seen.add(s);
      const queue = [s];
      enqueued++;
      for (let head = 0; head < queue.length; head++) {
        matrix += v;
        for (const { to } of adj[queue[head]]) {
          reads++;
          if (seen.has(to)) continue;
          seen.add(to);
          queue.push(to);
          enqueued++;
        }
      }
    }
    return { v, e: g.edges.length, queue: enqueued / v, list: reads / v, matrix: matrix / v };
  });
}

/**
 * Ring sizes of a big random graph: v nodes, v·k/2 random edges, from node 0.
 * Typed arrays, so a million nodes fit.
 */
export function ringSizes(v: number, k: number, seed = 20261219) {
  const e = Math.round((v * k) / 2);
  const next = seeded(seed);
  const us = new Int32Array(e);
  const vs = new Int32Array(e);
  const start = new Int32Array(v + 1);
  for (let i = 0; i < e; i++) {
    const a = Math.floor(next() * v);
    let b = Math.floor(next() * v);
    if (b === a) b = (a + 1) % v;
    us[i] = a;
    vs[i] = b;
    start[a + 1]++;
    start[b + 1]++;
  }
  for (let i = 0; i < v; i++) start[i + 1] += start[i];
  const fill = start.slice(0, v);
  const to = new Int32Array(2 * e);
  for (let i = 0; i < e; i++) {
    to[fill[us[i]]++] = vs[i];
    to[fill[vs[i]]++] = us[i];
  }
  const dist = new Int32Array(v).fill(-1);
  const queue = new Int32Array(v);
  let tail = 1;
  dist[0] = 0;
  const rings = [1];
  let reads = 0;
  for (let head = 0; head < tail; head++) {
    const u = queue[head];
    for (let j = start[u]; j < start[u + 1]; j++) {
      reads++;
      const w = to[j];
      if (dist[w] !== -1) continue;
      dist[w] = dist[u] + 1;
      rings[dist[w]] = (rings[dist[w]] ?? 0) + 1;
      queue[tail++] = w;
    }
  }
  return { v, e, rings, reached: tail, reads };
}

/* ---------- layout: one column per distance ---------- */

/** Nodes in columns by distance, nearest on the left; the unreachable ones last. */
export function ringLayout(g: Graph, starts: readonly string[]): GraphLayout {
  const rings = ringsOf(g, starts);
  const dist = distances(g, starts);
  const lost = g.nodes.filter((n) => dist[n] === undefined);
  const layout: GraphLayout = {};
  let t = 0;
  for (const ring of lost.length ? [...rings, lost] : rings) {
    const columns = Math.ceil(ring.length / 3);
    ring.forEach((n, i) => {
      const inColumn = Math.min(3, ring.length - 3 * Math.floor(i / 3));
      const d = inColumn === 1 ? 1 : inColumn === 2 ? (i % 3) * 2 : i % 3;
      // the middle row steps aside, so an edge between back and front is seen
      layout[n] = { t: t + Math.floor(i / 3) * 0.95 + (d === 1 && inColumn > 1 ? 0.3 : 0), d };
    });
    t += 1.45 + (columns - 1) * 0.95;
  }
  return layout;
}

/** The strip of floor of every distance, when the layout keeps the distances apart. */
export function bandsOf(layout: GraphLayout, dist: Record<string, number>) {
  const span: { min: number; max: number }[] = [];
  for (const [n, { t }] of Object.entries(layout)) {
    const d = dist[n];
    if (d === undefined) return undefined;
    span[d] = { min: Math.min(span[d]?.min ?? t, t), max: Math.max(span[d]?.max ?? t, t) };
  }
  for (let d = 1; d < span.length; d++) if (span[d].min <= span[d - 1].max) return undefined;
  return span.map(({ min, max }, d) => ({
    distance: d,
    t0: d ? (span[d - 1].max + min) / 2 : min - 0.6,
    t1: d < span.length - 1 ? (max + span[d + 1].min) / 2 : max + 0.6,
  }));
}

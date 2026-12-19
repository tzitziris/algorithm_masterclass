/**
 * Graph Representation: the same graph kept in an adjacency list or an
 * adjacency matrix, and the two moves every graph algorithm needs: "for each
 * neighbour of u" and "is u joined to v?". Every trace records which cell of
 * the store is read, so the stage, the code and the counts agree.
 */
import {
  cellsOf,
  copyList,
  emptyList,
  keyOf,
  matrixOf,
  randomGraph,
  type AdjList,
  type Entry,
  type Graph,
} from "@/lib/algorithms/graphs/graph";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export type Store = "list" | "matrix";
/** a cell of the store: in a list, place `col` of the row; in a matrix, column `col` */
export interface Cell {
  row: string;
  col: number;
}

export interface RepState {
  graph: Graph;
  /** nodes made so far */
  nodes: string[];
  /** edges drawn so far */
  edges: Graph["edges"];
  weighted: boolean;
  store: Store;
  /** what the list holds: in the trap, less than the graph */
  list: AdjList;
  /** what is happening: building the store, or reading it */
  op?: "build" | "read";
  /** the node whose row is read, or written */
  at?: string;
  /** the other end, when asking about one edge */
  target?: string;
  /** the cell read now */
  cell?: Cell;
  /** cells already read by this operation */
  seen: Cell[];
  /** neighbours found so far */
  found: string[];
  /** edges that stand out */
  hot: string[];
  /** the edge just added */
  fresh?: string;
  /** entries the list should have and does not */
  missing: { row: string; to: string }[];
  /** the cheapest neighbour so far */
  best?: Entry;
  answer?: boolean;
}

export interface RepRun {
  trace: Trace<RepState>;
  after: RepState;
}

export const COUNTERS = ["reads", "entries"];
const letters = (xs: readonly string[]) =>
  xs.length === 0
    ? "κανέναν"
    : xs.length === 1
      ? xs[0]
      : `${xs.slice(0, -1).join(", ")} και ${xs.at(-1)}`;
const entryText = (x: Entry) => (x.w === undefined ? x.to : `${x.to} (βάρος ${x.w})`);
export const entriesOf = (list: AdjList) => Object.values(list).reduce((s, xs) => s + xs.length, 0);

/** The state of a graph that is fully stored. */
export function storedState(
  graph: Graph,
  store: Store = "list",
  opts: { weighted?: boolean; list?: AdjList } = {},
): RepState {
  const list = opts.list ?? emptyList(graph.nodes);
  if (!opts.list)
    for (const e of graph.edges) {
      list[e.u].push({ to: e.v, w: e.w });
      if (!graph.directed) list[e.v].push({ to: e.u, w: e.w });
    }
  return {
    graph,
    nodes: [...graph.nodes],
    edges: [...graph.edges],
    weighted: opts.weighted ?? graph.edges.some((e) => e.w !== undefined),
    store,
    list,
    seen: [],
    found: [],
    hot: [],
    missing: [],
  };
}

/** what the list lacks, compared with the graph */
export function missingOf(graph: Graph, list: AdjList) {
  const out: { row: string; to: string }[] = [];
  const want = storedState(graph).list;
  for (const n of graph.nodes)
    for (const x of want[n])
      if (!list[n].some((y) => y.to === x.to)) out.push({ row: n, to: x.to });
  return out;
}

/** A recorder over a copy of `s`, with the per-operation fields cleared. */
function recorder(s: RepState) {
  const rec = new TraceRecorder<RepState>(COUNTERS);
  rec.counters.entries = entriesOf(s.list);
  const cur: RepState = { ...s, list: copyList(s.list), seen: [], found: [], hot: [] };
  delete cur.at;
  delete cur.target;
  delete cur.cell;
  delete cur.fresh;
  delete cur.best;
  delete cur.answer;
  delete cur.op;
  const push = (line: string, message: string) =>
    rec.push({
      line,
      message,
      state: {
        ...cur,
        nodes: [...cur.nodes],
        edges: [...cur.edges],
        list: copyList(cur.list),
        seen: [...cur.seen],
        found: [...cur.found],
        hot: [...cur.hot],
        missing: [...cur.missing],
      },
    });
  return { rec, s: cur, push };
}
const done = (r: { rec: TraceRecorder<RepState>; s: RepState }): RepRun => ({
  trace: r.rec.steps,
  after: r.rec.steps.at(-1)?.state ?? r.s,
});

/** `new Graph(n)`: one empty list per node. */
export function traceNodes(graph: Graph): RepRun {
  const r = recorder({ ...storedState(graph), nodes: [], edges: [], list: {} });
  r.s.op = "build";
  graph.nodes.forEach((n, i) => {
    r.s.nodes.push(n);
    r.s.list[n] = [];
    r.s.at = n;
    r.push(
      "gn-loop",
      `Ο κόμβος ${n} (αριθμός ${i}) παίρνει μια άδεια λίστα: δεν έχει ακόμη κανέναν γείτονα.`,
    );
  });
  delete r.s.at;
  r.push(
    "gn-end",
    `${graph.nodes.length} κόμβοι, ${graph.nodes.length} άδειες λίστες. Καμία ακμή ακόμη.`,
  );
  return done(r);
}

/**
 * Add the edges one by one. Undirected: `addEdge` writes both lists. With
 * `oneWay`, the trap: only u's list is written. Directed: `addArc`, one list
 * on purpose.
 */
export function traceEdges(graph: Graph, opts: { oneWay?: boolean } = {}): RepRun {
  const r = recorder({ ...storedState(graph), edges: [], list: emptyList(graph.nodes) });
  const tag = graph.directed ? "ar" : opts.oneWay ? "bd" : "ae";
  r.s.op = "build";
  for (const e of graph.edges) {
    const key = keyOf(e.u, e.v, graph.directed);
    r.s.edges.push(e);
    r.s.fresh = key;
    r.s.hot = [key];
    r.s.at = e.u;
    r.s.list[e.u].push({ to: e.v, w: e.w });
    r.rec.count("entries");
    const w = e.w === undefined ? "" : ` με βάρος ${e.w}`;
    r.push(
      `${tag}-uv`,
      graph.directed
        ? `Ακμή ${e.u} → ${e.v}${w}: γράφεται μόνο στη λίστα του ${e.u}. Ο ${e.v} δεν μαθαίνει τίποτα.`
        : `Ακμή ${e.u}–${e.v}${w}: πρώτα το ${e.v} μπαίνει στη λίστα του ${e.u}.`,
    );
    if (graph.directed || opts.oneWay) {
      if (opts.oneWay) r.s.missing.push({ row: e.v, to: e.u });
      continue;
    }
    r.s.at = e.v;
    r.s.list[e.v].push({ to: e.u, w: e.w });
    r.rec.count("entries");
    r.push(
      "ae-vu",
      `Και το ${e.u} στη λίστα του ${e.v}: η ακμή δεν έχει κατεύθυνση, άρα γράφεται δύο φορές.`,
    );
  }
  delete r.s.at;
  delete r.s.fresh;
  r.s.hot = [];
  const entries = entriesOf(r.s.list);
  r.push(
    `${tag}-end`,
    opts.oneWay
      ? `${graph.edges.length} ακμές, αλλά μόνο ${entries} εγγραφές: λείπουν ${r.s.missing.length}, μία για κάθε ακμή.`
      : graph.directed
        ? `${graph.edges.length} ακμές με κατεύθυνση, ${entries} εγγραφές: μία για κάθε ακμή.`
        : `${graph.edges.length} ακμές, ${entries} εγγραφές: κάθε ακμή γράφεται δύο φορές.`,
  );
  return done(r);
}

/** `for (v : adj[u])`: read u's list, one entry at a time. */
export function traceNeighbours(s: RepState, u: string): RepRun {
  const r = recorder(s);
  r.s.op = "read";
  r.s.at = u;
  r.push("nb-begin", `Πάμε κατευθείαν στη λίστα του ${u}.`);
  r.s.list[u].forEach((x, col) => {
    r.rec.count("reads");
    r.s.cell = { row: u, col };
    r.s.seen.push({ row: u, col });
    r.s.found.push(x.to);
    r.s.hot.push(keyOf(u, x.to, s.graph.directed));
    r.push(
      "nb-visit",
      `Θέση ${col} της λίστας: ${entryText(x)}. Γείτονας ${r.s.found.length} του ${u}.`,
    );
  });
  delete r.s.cell;
  const n = r.s.found.length;
  const lost = s.missing.filter((m) => m.row === u).map((m) => m.to);
  r.push(
    "nb-end",
    n === 0
      ? lost.length
        ? `Η λίστα του ${u} είναι άδεια, όμως στον γράφο ο ${u} ενώνεται με ${letters(lost)}. Ο κώδικας δεν θα το μάθει ποτέ.`
        : `Η λίστα του ${u} είναι άδεια: κανένας γείτονας.`
      : `Ο ${u} έχει ${n} ${n === 1 ? "γείτονα" : "γείτονες"}: ${letters(r.s.found)}. ${n} ${n === 1 ? "ανάγνωση" : "αναγνώσεις"}, όσες και οι γείτονες.`,
  );
  return done(r);
}

/** `hasEdge(u, v)` in a list: read u's list until v turns up. */
export function traceHasEdgeList(s: RepState, u: string, v: string): RepRun {
  const r = recorder(s);
  r.s.op = "read";
  r.s.at = u;
  r.s.target = v;
  r.push("he-begin", `Υπάρχει ακμή ${u}–${v}; Ψάχνουμε το ${v} στη λίστα του ${u}.`);
  for (const [col, x] of r.s.list[u].entries()) {
    r.rec.count("reads");
    r.s.cell = { row: u, col };
    r.s.seen.push({ row: u, col });
    if (x.to === v) {
      r.s.found.push(v);
      r.s.hot.push(keyOf(u, v, s.graph.directed));
      r.s.answer = true;
      r.push("he-hit", `Θέση ${col}: ${x.to}. Βρέθηκε μετά από ${col + 1} αναγνώσεις: ναι.`);
      return done(r);
    }
    r.push("he-loop", `Θέση ${col}: ${x.to}, όχι ${v}. Συνεχίζουμε.`);
  }
  delete r.s.cell;
  r.s.answer = false;
  r.push(
    "he-miss",
    `Η λίστα τελείωσε χωρίς ${v}: όχι. Διαβάσαμε όλη τη λίστα, ${r.s.list[u].length} θέσεις.`,
  );
  return done(r);
}

/** `m[u][v]` in a matrix: one read. */
export function traceHasEdgeMatrix(s: RepState, pairs: [string, string][]): RepRun {
  const r = recorder({ ...s, store: "matrix" });
  r.s.op = "read";
  const m = matrixOf(s.graph);
  for (const [u, v] of pairs) {
    const col = s.graph.nodes.indexOf(v);
    r.rec.count("reads");
    r.s.at = u;
    r.s.target = v;
    r.s.cell = { row: u, col };
    r.s.seen = [{ row: u, col }];
    const one = m[s.graph.nodes.indexOf(u)][col] !== 0;
    r.s.answer = one;
    r.s.hot = one ? [keyOf(u, v, s.graph.directed)] : [];
    r.s.found = one ? [v] : [];
    r.push(
      "mx-read",
      `Γραμμή ${u}, στήλη ${v}: ${m[s.graph.nodes.indexOf(u)][col]}. ${one ? "Ναι" : "Όχι"}, με μία ανάγνωση, όσο μεγάλος κι αν είναι ο γράφος.`,
    );
  }
  return done(r);
}

/** The neighbours of u in a matrix: read the whole row. */
export function traceRow(s: RepState, u: string): RepRun {
  const r = recorder({ ...s, store: "matrix" });
  r.s.op = "read";
  const m = matrixOf(s.graph);
  const i = s.graph.nodes.indexOf(u);
  r.s.at = u;
  r.push(
    "mr-begin",
    `Οι γείτονες του ${u}: διαβάζουμε όλη τη γραμμή ${u}, από τη στήλη ${s.graph.nodes[0]} ως τη ${s.graph.nodes.at(-1)}.`,
  );
  s.graph.nodes.forEach((v, col) => {
    r.rec.count("reads");
    r.s.cell = { row: u, col };
    r.s.seen.push({ row: u, col });
    if (m[i][col] !== 0) {
      r.s.found.push(v);
      r.s.hot.push(keyOf(u, v, s.graph.directed));
      r.push("mr-hit", `Στήλη ${v}: ${m[i][col]}. Ο ${v} είναι γείτονας.`);
    } else r.push("mr-cell", `Στήλη ${v}: 0. Μια ανάγνωση για το τίποτα.`);
  });
  delete r.s.cell;
  const n = r.s.found.length;
  r.push(
    "mr-end",
    `${s.graph.nodes.length} αναγνώσεις για ${n} ${n === 1 ? "γείτονα" : "γείτονες"} (${letters(r.s.found)}). Η λίστα θα έκανε ${n}.`,
  );
  return done(r);
}

/** The cheapest edge out of u: read u's list and keep the smallest weight. */
export function traceCheapest(s: RepState, u: string): RepRun {
  const r = recorder(s);
  r.s.op = "read";
  r.s.at = u;
  r.push("ch-begin", `Ποια ακμή του ${u} κοστίζει λιγότερο; Διαβάζουμε τη λίστα του, με τα βάρη.`);
  r.s.list[u].forEach((x, col) => {
    r.rec.count("reads");
    r.s.cell = { row: u, col };
    r.s.seen.push({ row: u, col });
    if (r.s.best === undefined || x.w! < r.s.best.w!) {
      const prev = r.s.best;
      r.s.best = { ...x };
      r.s.found = [x.to];
      r.s.hot = [keyOf(u, x.to, s.graph.directed)];
      r.push(
        "ch-best",
        prev
          ? `${x.to} με βάρος ${x.w}, λιγότερο από ${prev.w}: η καλύτερη ως τώρα.`
          : `${x.to} με βάρος ${x.w}: η πρώτη, άρα η καλύτερη ως τώρα.`,
      );
    } else r.push("ch-loop", `${x.to} με βάρος ${x.w}: όχι λιγότερο από ${r.s.best.w}.`);
  });
  delete r.s.cell;
  r.s.answer = r.s.best !== undefined;
  r.push(
    "ch-end",
    r.s.best
      ? `Η φθηνότερη ακμή του ${u} πάει στον ${r.s.best.to}, με βάρος ${r.s.best.w}. Το βάρος ήταν δίπλα στον γείτονα, στην ίδια θέση.`
      : `Ο ${u} δεν έχει ακμές.`,
  );
  return done(r);
}

/** Runs one after the other: the second starts from where the first ended. */
export function chain(first: RepRun, next: (s: RepState) => RepRun): RepRun {
  const second = next(first.after);
  const base = first.trace.at(-1)?.counters ?? {};
  const trace = [
    ...first.trace,
    ...second.trace.map((t) => ({
      ...t,
      counters: { ...t.counters, reads: (t.counters?.reads ?? 0) + (base.reads ?? 0) },
    })),
  ];
  return { trace, after: second.after };
}

/* ---------- space, for growing graphs ---------- */

/**
 * Cells per node, for V = step, 2·step, …: the matrix (V × V), the list of a
 * sparse graph (2 edges per node, so 4 neighbours on average) and the list of a
 * dense graph (half of all pairs joined). Counted on the stores built.
 */
export function spaceCosts(points: number, step: number) {
  return Array.from({ length: points }, (_, k) => {
    const v = (k + 1) * step;
    const sparse = randomGraph(v, 2 * v, 20261218 + 7 * k);
    const dense = randomGraph(v, Math.round((v * (v - 1)) / 4), 20261218 + 11 * k);
    const per = (x: number) => +(x / v).toFixed(1);
    return {
      v,
      matrix: per(cellsOf(sparse).matrix),
      sparse: per(cellsOf(sparse).list),
      dense: per(cellsOf(dense).list),
      sparseEdges: sparse.edges.length,
      denseEdges: dense.edges.length,
    };
  });
}

/** Cells of each store for V nodes and E edges, without building anything. */
export const cellsFor = (v: number, e: number, directed = false) => ({
  list: v + (directed ? e : 2 * e),
  matrix: v * v,
  edges: e,
});

/**
 * Visit every neighbour of every node, in a list and in a matrix, on a random
 * graph of v nodes and about k neighbours each. Counted on the stores built
 * (typed arrays, so a few thousand nodes fit).
 */
export function scanCosts(v: number, k: number, seed = 20261218) {
  const g = randomGraph(v, Math.round((v * k) / 2), seed);
  const at = new Map(g.nodes.map((n, i) => [n, i]));
  const deg = new Int32Array(v + 1);
  for (const e of g.edges) {
    deg[at.get(e.u)! + 1]++;
    deg[at.get(e.v)! + 1]++;
  }
  for (let i = 0; i < v; i++) deg[i + 1] += deg[i];
  // compressed lists: the neighbours of i are to[start[i] .. start[i + 1] − 1]
  const start = deg;
  const to = new Int32Array(start[v]);
  const fill = start.slice(0, v);
  const m = new Uint8Array(v * v);
  for (const e of g.edges) {
    const [a, b] = [at.get(e.u)!, at.get(e.v)!];
    to[fill[a]++] = b;
    to[fill[b]++] = a;
    m[a * v + b] = 1;
    m[b * v + a] = 1;
  }
  let listReads = 0;
  let listSeen = 0;
  for (let i = 0; i < v; i++)
    for (let j = start[i]; j < start[i + 1]; j++) {
      listReads++;
      if (to[j] >= 0) listSeen++;
    }
  let matrixReads = 0;
  let matrixSeen = 0;
  for (let i = 0; i < v * v; i++) {
    matrixReads++;
    matrixSeen += m[i];
  }
  return {
    v,
    e: g.edges.length,
    listCells: v + to.length,
    matrixCells: v * v,
    listReads,
    matrixReads,
    /** both found the same neighbours: 2E */
    seen: listSeen === matrixSeen ? listSeen : -1,
  };
}

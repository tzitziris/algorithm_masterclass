/**
 * Graphs, shared by the whole Graphs section: nodes with a name, edges
 * between two of them (with a direction and a weight when the graph has
 * them), and the three ways to store them: a list of neighbours per node, a
 * V × V matrix, or just the list of edges.
 */

export interface Edge {
  u: string;
  v: string;
  /** the weight: what the edge costs to use */
  w?: number;
}
export interface Graph {
  nodes: string[];
  edges: Edge[];
  directed: boolean;
}
/** one neighbour in a node's list */
export interface Entry {
  to: string;
  w?: number;
}
export type AdjList = Record<string, Entry[]>;

/** the same key for both directions when the graph has none */
export const edgeKey = (e: Edge, directed: boolean) =>
  directed || e.u < e.v ? `${e.u}-${e.v}` : `${e.v}-${e.u}`;
export const keyOf = (u: string, v: string, directed: boolean) => edgeKey({ u, v }, directed);

/** a list per node, empty */
export const emptyList = (nodes: readonly string[]): AdjList =>
  Object.fromEntries(nodes.map((n) => [n, []]));
export const copyList = (list: AdjList): AdjList =>
  Object.fromEntries(Object.entries(list).map(([n, xs]) => [n, xs.map((x) => ({ ...x }))]));

/** The adjacency list, filled in the order the edges come: u gets v, and (no direction) v gets u. */
export function listOf(g: Graph): AdjList {
  const list = emptyList(g.nodes);
  for (const e of g.edges) {
    list[e.u].push({ to: e.v, w: e.w });
    if (!g.directed) list[e.v].push({ to: e.u, w: e.w });
  }
  return list;
}

/** The adjacency matrix: row u, column v holds 1 (or the weight) when u–v is an edge, else 0. */
export function matrixOf(g: Graph): number[][] {
  const at = new Map(g.nodes.map((n, i) => [n, i]));
  const m = g.nodes.map(() => g.nodes.map(() => 0));
  for (const e of g.edges) {
    const [i, j] = [at.get(e.u)!, at.get(e.v)!];
    m[i][j] = e.w ?? 1;
    if (!g.directed) m[j][i] = e.w ?? 1;
  }
  return m;
}

export const neighboursOf = (g: Graph, u: string) => listOf(g)[u].map((x) => x.to);
export const degreeOf = (g: Graph, u: string) => listOf(g)[u].length;
export function hasEdge(g: Graph, u: string, v: string) {
  return g.edges.some((e) => (e.u === u && e.v === v) || (!g.directed && e.u === v && e.v === u));
}

/** Cells each store uses: a list per node plus one entry per neighbour; V × V; one per edge. */
export function cellsOf(g: Graph) {
  const list = listOf(g);
  const entries = Object.values(list).reduce((s, xs) => s + xs.length, 0);
  return {
    list: g.nodes.length + entries,
    entries,
    matrix: g.nodes.length * g.nodes.length,
    edges: g.edges.length,
  };
}

/** Reads to list the neighbours of u, and to answer "is u–v an edge?", in each store. */
export function readsOf(g: Graph, u: string, v: string) {
  const list = listOf(g)[u];
  const at = list.findIndex((x) => x.to === v);
  const index = g.edges.findIndex(
    (e) => (e.u === u && e.v === v) || (!g.directed && e.u === v && e.v === u),
  );
  return {
    neighbours: { list: list.length, matrix: g.nodes.length, edges: g.edges.length },
    has: {
      list: at < 0 ? list.length : at + 1,
      matrix: 1,
      edges: index < 0 ? g.edges.length : index + 1,
    },
  };
}

/* ---------- layout ---------- */

/** where a node stands on the floor: t runs left → right, d toward the viewer */
export interface Spot {
  t: number;
  d: number;
}
export type GraphLayout = Record<string, Spot>;

/**
 * Nodes for graphs typed in by hand: left to right, in three rows that take
 * turns (middle, back, front), so no block hides another.
 */
export function zigzagLayout(nodes: readonly string[]): GraphLayout {
  const rows = [1, 0, 2];
  return Object.fromEntries(nodes.map((name, i) => [name, { t: i * 0.62, d: rows[i % 3] }]));
}

/* ---------- random graphs, the same ones every time ---------- */

export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return (s >> 8) / 0x800000;
  };
}

/** names 0, 1, … n − 1 */
export const numbered = (n: number) => Array.from({ length: n }, (_, i) => String(i));

/** A graph of n nodes with m distinct edges, no loops, chosen at random. */
export function randomGraph(n: number, m: number, seed = 20261218): Graph {
  const nodes = numbered(n);
  const most = (n * (n - 1)) / 2;
  const want = Math.min(m, most);
  const next = seeded(seed);
  const taken = new Set<string>();
  const edges: Edge[] = [];
  if (want > most / 2) {
    // dense: walk all pairs, keep each with the chance still needed
    let left = want;
    let pairs = most;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++, pairs--)
        if (next() * pairs < left) {
          edges.push({ u: nodes[i], v: nodes[j] });
          left--;
        }
    return { nodes, edges, directed: false };
  }
  while (edges.length < want) {
    const i = Math.floor(next() * n);
    const j = Math.floor(next() * n);
    if (i === j) continue;
    const key = i < j ? `${i}-${j}` : `${j}-${i}`;
    if (taken.has(key)) continue;
    taken.add(key);
    edges.push({ u: nodes[i], v: nodes[j] });
  }
  return { nodes, edges, directed: false };
}

/** A graph with edges "A-B, A-C:4, B>C": "-" both ways, ">" one way, ":w" a weight. */
export function parseGraph(
  text: string,
  nodesTyped = "",
): { ok: true; graph: Graph; weighted: boolean } | { ok: false; error: string } {
  const parts = text
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const nodes: string[] = [];
  const add = (n: string) => {
    if (!nodes.includes(n)) nodes.push(n);
  };
  for (const n of nodesTyped.split(/[\s,]+/).filter(Boolean)) add(n.toUpperCase());
  const edges: Edge[] = [];
  let arrows = 0;
  let weights = 0;
  for (const p of parts) {
    const m = /^([A-Za-z])\s*([->])\s*([A-Za-z])\s*(?::\s*(-?\d{1,3}))?$/.exec(p);
    if (!m) return { ok: false, error: `Δεν καταλαβαίνω το «${p}». Γράψε π.χ. A-B ή A>B ή A-B:4.` };
    const [u, v] = [m[1].toUpperCase(), m[3].toUpperCase()];
    if (u === v) return { ok: false, error: `Το «${p}» ενώνει έναν κόμβο με τον εαυτό του.` };
    if (m[2] === ">") arrows++;
    if (m[4] !== undefined) weights++;
    add(u);
    add(v);
    edges.push({ u, v, w: m[4] === undefined ? undefined : Number(m[4]) });
  }
  if (arrows && arrows < parts.length)
    return { ok: false, error: "Ή όλες οι ακμές με «-» (χωρίς κατεύθυνση) ή όλες με «>»." };
  if (weights && weights < parts.length)
    return { ok: false, error: "Ή όλες οι ακμές με βάρος (A-B:4) ή καμία." };
  const directed = arrows > 0;
  const seen = new Set<string>();
  for (const e of edges) {
    const k = edgeKey(e, directed);
    if (seen.has(k))
      return { ok: false, error: `Η ακμή ${e.u}${directed ? "→" : "–"}${e.v} υπάρχει δύο φορές.` };
    seen.add(k);
  }
  if (nodes.length > 8) return { ok: false, error: "Ως 8 κόμβοι, για να χωρά το διάγραμμα." };
  nodes.sort();
  return { ok: true, graph: { nodes, edges, directed }, weighted: weights > 0 };
}

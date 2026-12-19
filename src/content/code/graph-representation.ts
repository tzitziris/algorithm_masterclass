import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: gn-* (one empty list per node), ae-* (an undirected edge, written
 * twice), nb-* (for each neighbour), he-* (is u–v an edge? in a list), mx-*
 * (the same in a matrix), mr-* (neighbours in a matrix: the whole row),
 * bd-* (the trap: written once), ar-* (a directed edge), ch-* (the cheapest
 * edge, with weights).
 */
export const repCode: CodeSample = {
  java: `
// οι κόμβοι είναι αριθμοί: A = 0, B = 1, C = 2, D = 3, E = 4, F = 5
List<List<Integer>> adj = new ArrayList<>();

void graph(int n) { //@gn-begin
    for (int i = 0; i < n; i++)
        adj.add(new ArrayList<>()); //@gn-loop
} //@gn-end

// χωρίς κατεύθυνση: η ακμή γράφεται και στις δύο λίστες
void addEdge(int u, int v) { //@ae-begin
    adj.get(u).add(v); //@ae-uv
    adj.get(v).add(u); //@ae-vu
} //@ae-end

// για κάθε γείτονα του u: O(βαθμός του u)
void neighbours(int u) { //@nb-begin
    for (int v : adj.get(u))
        visit(v); //@nb-visit
} //@nb-end

// υπάρχει η ακμή u–v; στη λίστα: ψάχνουμε, O(βαθμός του u)
boolean hasEdge(int u, int v) { //@he-begin
    for (int x : adj.get(u)) //@he-loop
        if (x == v) return true; //@he-hit
    return false; //@he-miss
} //@he-end

// πίνακας γειτνίασης: m[u][v] == 1 όταν υπάρχει η ακμή u–v
int[][] m = new int[n][n];

boolean hasEdgeM(int u, int v) { //@mx-begin
    return m[u][v] == 1; //@mx-read
} //@mx-end

// οι γείτονες στον πίνακα: όλη η γραμμή, O(V)
void neighboursM(int u) { //@mr-begin
    for (int v = 0; v < n; v++) //@mr-cell
        if (m[u][v] == 1) visit(v); //@mr-hit
} //@mr-end

// ΛΑΘΟΣ για γράφο χωρίς κατεύθυνση: γράφει μόνο τη μία λίστα
void brokenAddEdge(int u, int v) { //@bd-begin
    adj.get(u).add(v); //@bd-uv
} //@bd-end

// με κατεύθυνση: u → v, μόνο στη λίστα του u
void addArc(int u, int v) { //@ar-begin
    adj.get(u).add(v); //@ar-uv
} //@ar-end

// με βάρη: κάθε εγγραφή κρατά τον γείτονα και το βάρος
record Edge(int to, int w) {}
List<List<Edge>> wadj = new ArrayList<>();

int cheapest(int u) { //@ch-begin
    Edge best = null;
    for (Edge e : wadj.get(u)) //@ch-loop
        if (best == null || e.w() < best.w()) best = e; //@ch-best
    return best == null ? -1 : best.to(); //@ch-end
}`,
  python: `
# οι κόμβοι είναι αριθμοί: A = 0, B = 1, C = 2, D = 3, E = 4, F = 5
def graph(n):  #@gn-begin
    return [[] for _ in range(n)]  #@gn-loop,gn-end

# χωρίς κατεύθυνση: η ακμή γράφεται και στις δύο λίστες
def add_edge(adj, u, v):  #@ae-begin
    adj[u].append(v)  #@ae-uv
    adj[v].append(u)  #@ae-vu,ae-end

# για κάθε γείτονα του u: O(βαθμός του u)
def neighbours(adj, u):  #@nb-begin
    for v in adj[u]:
        visit(v)  #@nb-visit
    return  #@nb-end

# υπάρχει η ακμή u–v; στη λίστα: ψάχνουμε, O(βαθμός του u)
def has_edge(adj, u, v):  #@he-begin
    for x in adj[u]:  #@he-loop
        if x == v: return True  #@he-hit
    return False  #@he-miss,he-end

# πίνακας γειτνίασης: m[u][v] == 1 όταν υπάρχει η ακμή u–v
def has_edge_m(m, u, v):  #@mx-begin
    return m[u][v] == 1  #@mx-read,mx-end

# οι γείτονες στον πίνακα: όλη η γραμμή, O(V)
def neighbours_m(m, u):  #@mr-begin
    for v in range(len(m)):  #@mr-cell
        if m[u][v] == 1: visit(v)  #@mr-hit
    return  #@mr-end

# ΛΑΘΟΣ για γράφο χωρίς κατεύθυνση: γράφει μόνο τη μία λίστα
def broken_add_edge(adj, u, v):  #@bd-begin
    adj[u].append(v)  #@bd-uv,bd-end

# με κατεύθυνση: u → v, μόνο στη λίστα του u
def add_arc(adj, u, v):  #@ar-begin
    adj[u].append(v)  #@ar-uv,ar-end

# με βάρη: κάθε εγγραφή είναι (γείτονας, βάρος)
def cheapest(wadj, u):  #@ch-begin
    best = None
    for to, w in wadj[u]:  #@ch-loop
        if best is None or w < best[1]: best = (to, w)  #@ch-best
    return None if best is None else best[0]  #@ch-end`,
  typescript: `
// οι κόμβοι είναι αριθμοί: A = 0, B = 1, C = 2, D = 3, E = 4, F = 5
function graph(n: number): number[][] { //@gn-begin
  const adj: number[][] = [];
  for (let i = 0; i < n; i++) adj.push([]); //@gn-loop
  return adj;
} //@gn-end

// χωρίς κατεύθυνση: η ακμή γράφεται και στις δύο λίστες
function addEdge(adj: number[][], u: number, v: number) { //@ae-begin
  adj[u].push(v); //@ae-uv
  adj[v].push(u); //@ae-vu
} //@ae-end

// για κάθε γείτονα του u: O(βαθμός του u)
function neighbours(adj: number[][], u: number) { //@nb-begin
  for (const v of adj[u])
    visit(v); //@nb-visit
} //@nb-end

// υπάρχει η ακμή u–v; στη λίστα: ψάχνουμε, O(βαθμός του u)
function hasEdge(adj: number[][], u: number, v: number): boolean { //@he-begin
  for (const x of adj[u]) //@he-loop
    if (x === v) return true; //@he-hit
  return false; //@he-miss
} //@he-end

// πίνακας γειτνίασης: m[u][v] === 1 όταν υπάρχει η ακμή u–v
function hasEdgeM(m: number[][], u: number, v: number): boolean { //@mx-begin
  return m[u][v] === 1; //@mx-read
} //@mx-end

// οι γείτονες στον πίνακα: όλη η γραμμή, O(V)
function neighboursM(m: number[][], u: number) { //@mr-begin
  for (let v = 0; v < m.length; v++) //@mr-cell
    if (m[u][v] === 1) visit(v); //@mr-hit
} //@mr-end

// ΛΑΘΟΣ για γράφο χωρίς κατεύθυνση: γράφει μόνο τη μία λίστα
function brokenAddEdge(adj: number[][], u: number, v: number) { //@bd-begin
  adj[u].push(v); //@bd-uv
} //@bd-end

// με κατεύθυνση: u → v, μόνο στη λίστα του u
function addArc(adj: number[][], u: number, v: number) { //@ar-begin
  adj[u].push(v); //@ar-uv
} //@ar-end

// με βάρη: κάθε εγγραφή κρατά τον γείτονα και το βάρος
type Edge = { to: number; w: number };

function cheapest(wadj: Edge[][], u: number): number { //@ch-begin
  let best: Edge | null = null;
  for (const e of wadj[u]) //@ch-loop
    if (best === null || e.w < best.w) best = e; //@ch-best
  return best === null ? -1 : best.to; //@ch-end
}`,
  pseudocode: `
// οι κόμβοι είναι αριθμοί 0 … n − 1
graph(n): //@gn-begin
    για i από 0 ως n − 1:
        adj[i] ← κενή λίστα //@gn-loop
    επέστρεψε adj //@gn-end

// χωρίς κατεύθυνση: η ακμή γράφεται και στις δύο λίστες
addEdge(u, v): //@ae-begin
    πρόσθεσε v στο adj[u] //@ae-uv
    πρόσθεσε u στο adj[v] //@ae-vu,ae-end

// για κάθε γείτονα του u: O(βαθμός του u)
neighbours(u): //@nb-begin
    για κάθε v στο adj[u]:
        επίσκεψη(v) //@nb-visit
    τέλος //@nb-end

// υπάρχει η ακμή u–v; στη λίστα: O(βαθμός του u)
hasEdge(u, v): //@he-begin
    για κάθε x στο adj[u]: //@he-loop
        αν x = v: επέστρεψε ναι //@he-hit
    επέστρεψε όχι //@he-miss,he-end

// στον πίνακα: ένα κελί, O(1)
hasEdgeM(u, v): //@mx-begin
    επέστρεψε m[u][v] = 1 //@mx-read,mx-end

// οι γείτονες στον πίνακα: όλη η γραμμή, O(V)
neighboursM(u): //@mr-begin
    για v από 0 ως n − 1: //@mr-cell
        αν m[u][v] = 1: επίσκεψη(v) //@mr-hit
    τέλος //@mr-end

// ΛΑΘΟΣ χωρίς κατεύθυνση: μόνο η μία λίστα
brokenAddEdge(u, v): //@bd-begin
    πρόσθεσε v στο adj[u] //@bd-uv,bd-end

// με κατεύθυνση: u → v, μόνο στη λίστα του u
addArc(u, v): //@ar-begin
    πρόσθεσε v στο adj[u] //@ar-uv,ar-end

// με βάρη: κάθε εγγραφή είναι (γείτονας, βάρος)
cheapest(u): //@ch-begin
    best ← τίποτα
    για κάθε (to, w) στο wadj[u]: //@ch-loop
        αν best = τίποτα ή w < best.w: best ← (to, w) //@ch-best
    επέστρεψε best.to //@ch-end`,
};

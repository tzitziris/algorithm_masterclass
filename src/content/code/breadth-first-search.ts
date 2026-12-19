import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: wv-* (ring by ring, two lists), bf-* (the search with one queue),
 * pa-* (the route back through the parents), ml-* (the trap: marked when it
 * leaves), st-* (the same loop with a stack), wt-* (cost of a route with
 * weights), gr-* (the search on a grid).
 */
export const bfsCode: CodeSample = {
  java: `
// δακτύλιο δακτύλιο: από την απόσταση d στην απόσταση d + 1
void rings(int s) { //@wv-begin
    boolean[] seen = new boolean[n];
    seen[s] = true;
    List<Integer> ring = List.of(s);
    while (!ring.isEmpty()) {
        List<Integer> next = new ArrayList<>();
        for (int u : ring)
            for (int v : adj.get(u))
                if (!seen[v]) { seen[v] = true; next.add(v); }
        ring = next; //@wv-next
    }
} //@wv-end

// BFS με μία ουρά: dist[v] = πόσες ακμές απέχει ο v από τον s
int[] dist = new int[n], parent = new int[n];

void bfs(int s) { //@bf-begin
    Arrays.fill(dist, -1);
    Arrays.fill(parent, -1);
    Queue<Integer> queue = new ArrayDeque<>();
    dist[s] = 0; queue.add(s); //@bf-start
    while (!queue.isEmpty()) {
        int u = queue.remove(); //@bf-take
        for (int v : adj.get(u)) {
            if (dist[v] != -1) continue; //@bf-seen
            dist[v] = dist[u] + 1; //@bf-new
            parent[v] = u;
            queue.add(v);
        }
    }
} //@bf-end

// η διαδρομή ως τον t: ακολουθούμε τους γονιούς προς τα πίσω
List<Integer> pathTo(int t) { //@pa-begin
    if (dist[t] == -1) return List.of(); //@pa-none
    List<Integer> path = new ArrayList<>();
    for (int v = t; v != -1; v = parent[v])
        path.add(v); //@pa-add
    Collections.reverse(path);
    return path;
} //@pa-end

// ΛΑΘΟΣ: ο κόμβος σημειώνεται όταν βγαίνει, όχι όταν μπαίνει
int lateBfs(int s) { //@ml-begin
    boolean[] seen = new boolean[n];
    Queue<Integer> queue = new ArrayDeque<>();
    queue.add(s); int entries = 1; //@ml-start
    while (!queue.isEmpty()) {
        int u = queue.remove();
        seen[u] = true; //@ml-take
        for (int v : adj.get(u)) {
            if (seen[v]) continue; //@ml-seen
            queue.add(v); entries++; //@ml-new
        }
    }
    return entries;
} //@ml-end

// ο ίδιος βρόχος με στοίβα: οι αποστάσεις δεν είναι πια σωστές
void withStack(int s) { //@st-begin
    Arrays.fill(dist, -1);
    Deque<Integer> stack = new ArrayDeque<>();
    dist[s] = 0; stack.push(s); //@st-start
    while (!stack.isEmpty()) {
        int u = stack.pop(); //@st-take
        for (int v : adj.get(u)) {
            if (dist[v] != -1) continue; //@st-seen
            dist[v] = dist[u] + 1; //@st-new
            stack.push(v);
        }
    }
} //@st-end

// με βάρη: το κόστος μιας διαδρομής είναι το άθροισμα των ακμών της
int cost(List<Integer> path, int[][] w) { //@wt-begin
    int sum = 0;
    for (int i = 1; i < path.size(); i++)
        sum += w[path.get(i - 1)][path.get(i)]; //@wt-add
    return sum;
} //@wt-end

// BFS σε πλέγμα: οι γείτονες υπολογίζονται, δεν αποθηκεύονται
int shortest(char[][] grid, int sr, int sc) { //@gr-begin
    int rows = grid.length, cols = grid[0].length;
    int[][] moves = { {-1, 0}, {0, 1}, {1, 0}, {0, -1} };
    int[][] dist = new int[rows][cols];
    for (int[] row : dist) Arrays.fill(row, -1);
    Queue<int[]> queue = new ArrayDeque<>();
    dist[sr][sc] = 0; queue.add(new int[] { sr, sc }); //@gr-start
    while (!queue.isEmpty()) {
        int[] u = queue.remove();
        if (grid[u[0]][u[1]] == 'T') return dist[u[0]][u[1]];
        for (int[] m : moves) {
            int r = u[0] + m[0], c = u[1] + m[1];
            if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
            if (grid[r][c] == '#' || dist[r][c] != -1) continue;
            dist[r][c] = dist[u[0]][u[1]] + 1; //@gr-new
            queue.add(new int[] { r, c });
        }
    }
    return -1;
} //@gr-end`,
  python: `
from collections import deque

# δακτύλιο δακτύλιο: από την απόσταση d στην απόσταση d + 1
def rings(adj, s):  #@wv-begin
    seen, ring, out = {s}, [s], []
    while ring:
        out.append(ring)
        nxt = []
        for u in ring:
            for v in adj[u]:
                if v not in seen:
                    seen.add(v); nxt.append(v)
        ring = nxt  #@wv-next
    return out  #@wv-end

# BFS με μία ουρά: dist[v] = πόσες ακμές απέχει ο v από τον s
def bfs(adj, s):  #@bf-begin
    dist, parent = [-1] * len(adj), [-1] * len(adj)
    dist[s] = 0; queue = deque([s])  #@bf-start
    while queue:
        u = queue.popleft()  #@bf-take
        for v in adj[u]:
            if dist[v] != -1: continue  #@bf-seen
            dist[v] = dist[u] + 1  #@bf-new
            parent[v] = u
            queue.append(v)
    return dist, parent  #@bf-end

# η διαδρομή ως τον t: ακολουθούμε τους γονιούς προς τα πίσω
def path_to(dist, parent, t):  #@pa-begin
    if dist[t] == -1: return []  #@pa-none
    path, v = [], t
    while v != -1:
        path.append(v); v = parent[v]  #@pa-add
    return path[::-1]  #@pa-end

# ΛΑΘΟΣ: ο κόμβος σημειώνεται όταν βγαίνει, όχι όταν μπαίνει
def late_bfs(adj, s):  #@ml-begin
    seen = [False] * len(adj)
    queue, entries = deque([s]), 1  #@ml-start
    while queue:
        u = queue.popleft()
        seen[u] = True  #@ml-take
        for v in adj[u]:
            if seen[v]: continue  #@ml-seen
            queue.append(v); entries += 1  #@ml-new
    return entries  #@ml-end

# ο ίδιος βρόχος με στοίβα: οι αποστάσεις δεν είναι πια σωστές
def with_stack(adj, s):  #@st-begin
    dist = [-1] * len(adj)
    dist[s] = 0; stack = [s]  #@st-start
    while stack:
        u = stack.pop()  #@st-take
        for v in adj[u]:
            if dist[v] != -1: continue  #@st-seen
            dist[v] = dist[u] + 1; stack.append(v)  #@st-new
    return dist  #@st-end

# με βάρη: το κόστος μιας διαδρομής είναι το άθροισμα των ακμών της
def cost(path, w):  #@wt-begin
    total = 0
    for a, b in zip(path, path[1:]):
        total += w[a][b]  #@wt-add
    return total  #@wt-end

# BFS σε πλέγμα: οι γείτονες υπολογίζονται, δεν αποθηκεύονται
def shortest(grid, sr, sc):  #@gr-begin
    rows, cols = len(grid), len(grid[0])
    dist = [[-1] * cols for _ in range(rows)]
    dist[sr][sc] = 0; queue = deque([(sr, sc)])  #@gr-start
    while queue:
        ur, uc = queue.popleft()
        if grid[ur][uc] == "T": return dist[ur][uc]
        for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
            r, c = ur + dr, uc + dc
            if not (0 <= r < rows and 0 <= c < cols): continue
            if grid[r][c] == "#" or dist[r][c] != -1: continue
            dist[r][c] = dist[ur][uc] + 1  #@gr-new
            queue.append((r, c))
    return -1  #@gr-end`,
  typescript: `
// δακτύλιο δακτύλιο: από την απόσταση d στην απόσταση d + 1
function rings(adj: number[][], s: number): number[][] { //@wv-begin
  const seen = new Set([s]);
  const out: number[][] = [];
  let ring = [s];
  while (ring.length) {
    out.push(ring);
    const next: number[] = [];
    for (const u of ring)
      for (const v of adj[u])
        if (!seen.has(v)) { seen.add(v); next.push(v); }
    ring = next; //@wv-next
  }
  return out;
} //@wv-end

// BFS με μία ουρά: dist[v] = πόσες ακμές απέχει ο v από τον s
function bfs(adj: number[][], s: number) { //@bf-begin
  const dist = adj.map(() => -1);
  const parent = adj.map(() => -1);
  dist[s] = 0; const queue = [s]; //@bf-start
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head]; //@bf-take
    for (const v of adj[u]) {
      if (dist[v] !== -1) continue; //@bf-seen
      dist[v] = dist[u] + 1; //@bf-new
      parent[v] = u;
      queue.push(v);
    }
  }
  return { dist, parent };
} //@bf-end

// η διαδρομή ως τον t: ακολουθούμε τους γονιούς προς τα πίσω
function pathTo(dist: number[], parent: number[], t: number): number[] { //@pa-begin
  if (dist[t] === -1) return []; //@pa-none
  const path: number[] = [];
  for (let v = t; v !== -1; v = parent[v])
    path.push(v); //@pa-add
  return path.reverse();
} //@pa-end

// ΛΑΘΟΣ: ο κόμβος σημειώνεται όταν βγαίνει, όχι όταν μπαίνει
function lateBfs(adj: number[][], s: number): number { //@ml-begin
  const seen = adj.map(() => false);
  const queue = [s]; //@ml-start
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    seen[u] = true; //@ml-take
    for (const v of adj[u]) {
      if (seen[v]) continue; //@ml-seen
      queue.push(v); //@ml-new
    }
  }
  return queue.length;
} //@ml-end

// ο ίδιος βρόχος με στοίβα: οι αποστάσεις δεν είναι πια σωστές
function withStack(adj: number[][], s: number): number[] { //@st-begin
  const dist = adj.map(() => -1);
  dist[s] = 0; const stack = [s]; //@st-start
  while (stack.length) {
    const u = stack.pop()!; //@st-take
    for (const v of adj[u]) {
      if (dist[v] !== -1) continue; //@st-seen
      dist[v] = dist[u] + 1; //@st-new
      stack.push(v);
    }
  }
  return dist;
} //@st-end

// με βάρη: το κόστος μιας διαδρομής είναι το άθροισμα των ακμών της
function cost(path: number[], w: number[][]): number { //@wt-begin
  let sum = 0;
  for (let i = 1; i < path.length; i++)
    sum += w[path[i - 1]][path[i]]; //@wt-add
  return sum;
} //@wt-end

// BFS σε πλέγμα: οι γείτονες υπολογίζονται, δεν αποθηκεύονται
function shortest(grid: string[], sr: number, sc: number): number { //@gr-begin
  const [rows, cols] = [grid.length, grid[0].length];
  const dist = grid.map((row) => [...row].map(() => -1));
  dist[sr][sc] = 0; const queue = [[sr, sc]]; //@gr-start
  for (let head = 0; head < queue.length; head++) {
    const [ur, uc] = queue[head];
    if (grid[ur][uc] === "T") return dist[ur][uc];
    for (const [dr, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
      const [r, c] = [ur + dr, uc + dc];
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      if (grid[r][c] === "#" || dist[r][c] !== -1) continue;
      dist[r][c] = dist[ur][uc] + 1; //@gr-new
      queue.push([r, c]);
    }
  }
  return -1;
} //@gr-end`,
  pseudocode: `
// δακτύλιο δακτύλιο: από την απόσταση d στην απόσταση d + 1
rings(s): //@wv-begin
    δακτύλιος ← { s }, σημείωσε τον s
    όσο ο δακτύλιος δεν είναι άδειος:
        επόμενος ← όσοι γείτονες του δακτυλίου δεν είναι σημειωμένοι
        σημείωσέ τους
        δακτύλιος ← επόμενος //@wv-next
    τέλος //@wv-end

// BFS με μία ουρά
bfs(s): //@bf-begin
    dist ← −1 παντού, parent ← −1 παντού
    dist[s] ← 0, βάλε τον s στην ουρά //@bf-start
    όσο η ουρά δεν είναι άδεια:
        u ← βγάλε τον πρώτο της ουράς //@bf-take
        για κάθε γείτονα v του u:
            αν dist[v] ≠ −1: προσπέρασε //@bf-seen
            dist[v] ← dist[u] + 1 //@bf-new
            parent[v] ← u
            βάλε τον v στο τέλος της ουράς
    τέλος //@bf-end

// η διαδρομή ως τον t, από τους γονιούς
pathTo(t): //@pa-begin
    αν dist[t] = −1: επέστρεψε τίποτα //@pa-none
    v ← t
    όσο v ≠ −1:
        πρόσθεσε v στη διαδρομή, v ← parent[v] //@pa-add
    επέστρεψε τη διαδρομή ανάποδα //@pa-end

// ΛΑΘΟΣ: σημείωση στην έξοδο
lateBfs(s): //@ml-begin
    βάλε τον s στην ουρά //@ml-start
    όσο η ουρά δεν είναι άδεια:
        u ← βγάλε τον πρώτο, σημείωσε τον u //@ml-take
        για κάθε γείτονα v του u:
            αν ο v είναι σημειωμένος: προσπέρασε //@ml-seen
            βάλε τον v στην ουρά //@ml-new
    τέλος //@ml-end

// ο ίδιος βρόχος με στοίβα
withStack(s): //@st-begin
    dist[s] ← 0, βάλε τον s στη στοίβα //@st-start
    όσο η στοίβα δεν είναι άδεια:
        u ← βγάλε τον τελευταίο που μπήκε //@st-take
        για κάθε γείτονα v του u:
            αν dist[v] ≠ −1: προσπέρασε //@st-seen
            dist[v] ← dist[u] + 1, βάλε τον v στη στοίβα //@st-new
    τέλος //@st-end

// με βάρη: κόστος = άθροισμα των ακμών
cost(διαδρομή): //@wt-begin
    άθροισμα ← 0
    για κάθε ακμή της διαδρομής:
        άθροισμα ← άθροισμα + βάρος //@wt-add
    επέστρεψε άθροισμα //@wt-end

// BFS σε πλέγμα
shortest(πλέγμα, S): //@gr-begin
    dist[S] ← 0, βάλε το S στην ουρά //@gr-start
    όσο η ουρά δεν είναι άδεια:
        u ← βγάλε το πρώτο κελί
        αν u = T: επέστρεψε dist[u]
        για κάθε κελί v πάνω, δεξιά, κάτω, αριστερά:
            αν εκτός, τείχος ή dist[v] ≠ −1: προσπέρασε
            dist[v] ← dist[u] + 1, βάλε το v στην ουρά //@gr-new
    επέστρεψε −1 //@gr-end`,
};

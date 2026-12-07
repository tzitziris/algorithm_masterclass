import type { CodeSample } from "@/lib/code/types";

/**
 * 2D arrays. Markers: ac-* (access), rw-* (row walk), cl-* (column walk),
 * nb-* (neighbours), rt-* (rotation).
 */
export const matrixCode: CodeSample = {
  java: `
// Πρόσβαση σε row-major λωρίδα: O(1)
static int get(int[] flat, int cols, int r, int c) { //@ac-begin
    int k = r * cols + c;                     // θέση στη μία σειρά //@ac-index
    return flat[k];                           // ένα διάβασμα //@ac-read
} //@ac-end

// Ανά γραμμή: διπλανά κελιά στη μνήμη
static long sumByRows(int[][] m) { //@rw-begin
    long s = 0;
    for (int r = 0; r < m.length; r++)        // γραμμές έξω
        for (int c = 0; c < m[0].length; c++) // στήλες μέσα
            s += m[r][c];                     // +1 στη μνήμη //@rw-visit
    return s; //@rw-done
} //@rw-end

// Ανά στήλη: άλματα ίσα με το πλάτος
static long sumByCols(int[][] m) { //@cl-begin
    long s = 0;
    for (int c = 0; c < m[0].length; c++)     // στήλες έξω
        for (int r = 0; r < m.length; r++)    // γραμμές μέσα
            s += m[r][c];                     // +cols στη μνήμη //@cl-visit
    return s; //@cl-done
} //@cl-end

static final int[][] DIRS = { { -1, 0 }, { 1, 0 }, { 0, -1 }, { 0, 1 } };

// Οι 4 γείτονες με έλεγχο ορίων
static List<int[]> neighbours(int[][] m, int r, int c) { //@nb-begin
    List<int[]> out = new ArrayList<>();
    for (int[] d : DIRS) {
        int nr = r + d[0], nc = c + d[1];
        if (nr < 0 || nr >= m.length || nc < 0 || nc >= m[0].length)
            continue;                         // εκτός ορίων //@nb-out
        out.add(new int[] { nr, nc });        // μέσα //@nb-in
    }
    return out; //@nb-done
} //@nb-end

// Περιστροφή 90° δεξιά: R×C → C×R
static int[][] rotate(int[][] m) { //@rt-begin
    int R = m.length, C = m[0].length;
    int[][] t = new int[C][R]; //@rt-start
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++)
            t[c][r] = m[r][c];                // ανάστροφος //@rt-transpose
    for (int[] row : t)
        for (int i = 0, j = R - 1; i < j; i++, j--) {
            int x = row[i]; row[i] = row[j]; row[j] = x;  // αντιστροφή γραμμής //@rt-reverse
        }
    return t;
} //@rt-end`,
  python: `
# Πρόσβαση σε row-major λωρίδα: O(1)
def get(flat, cols, r, c):  #@ac-begin
    k = r * cols + c  # θέση στη μία σειρά  #@ac-index
    return flat[k]  #@ac-read,ac-end

def sum_by_rows(m):  #@rw-begin
    s = 0
    for r in range(len(m)):  # γραμμές έξω
        for c in range(len(m[0])):  # στήλες μέσα
            s += m[r][c]  #@rw-visit
    return s  #@rw-done,rw-end

def sum_by_cols(m):  #@cl-begin
    s = 0
    for c in range(len(m[0])):  # στήλες έξω
        for r in range(len(m)):  # γραμμές μέσα
            s += m[r][c]  #@cl-visit
    return s  #@cl-done,cl-end

DIRS = [(-1, 0), (1, 0), (0, -1), (0, 1)]

def neighbours(m, r, c):  #@nb-begin
    out = []
    for dr, dc in DIRS:
        nr, nc = r + dr, c + dc
        if not (0 <= nr < len(m) and 0 <= nc < len(m[0])):
            continue  # εκτός ορίων  #@nb-out
        out.append((nr, nc))  #@nb-in
    return out  #@nb-done,nb-end

def rotate(m):  #@rt-begin
    R, C = len(m), len(m[0])  #@rt-start
    t = [[m[r][c] for r in range(R)] for c in range(C)]  # ανάστροφος  #@rt-transpose
    return [row[::-1] for row in t]  # αντιστροφή κάθε γραμμής  #@rt-reverse,rt-end`,
  typescript: `
// Πρόσβαση σε row-major λωρίδα: O(1)
function get(flat: number[], cols: number, r: number, c: number): number { //@ac-begin
  const k = r * cols + c;                     // θέση στη μία σειρά //@ac-index
  return flat[k]; //@ac-read
} //@ac-end

function sumByRows(m: number[][]): number { //@rw-begin
  let s = 0;
  for (let r = 0; r < m.length; r++)
    for (let c = 0; c < m[0].length; c++)
      s += m[r][c]; //@rw-visit
  return s; //@rw-done
} //@rw-end

function sumByCols(m: number[][]): number { //@cl-begin
  let s = 0;
  for (let c = 0; c < m[0].length; c++)
    for (let r = 0; r < m.length; r++)
      s += m[r][c]; //@cl-visit
  return s; //@cl-done
} //@cl-end

const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function neighbours(m: number[][], r: number, c: number): [number, number][] { //@nb-begin
  const out: [number, number][] = [];
  for (const [dr, dc] of DIRS) {
    const nr = r + dr, nc = c + dc;
    if (nr < 0 || nr >= m.length || nc < 0 || nc >= m[0].length)
      continue; //@nb-out
    out.push([nr, nc]); //@nb-in
  }
  return out; //@nb-done
} //@nb-end

function rotate(m: number[][]): number[][] { //@rt-begin
  const R = m.length, C = m[0].length; //@rt-start
  const t = Array.from({ length: C }, (_, c) => Array.from({ length: R }, (_, r) => m[r][c])); //@rt-transpose
  return t.map((row) => row.reverse()); //@rt-reverse
} //@rt-end`,
  pseudocode: `
get(flat, C, r, c): //@ac-begin
    k ← r · C + c //@ac-index
    επίστρεψε flat[k] //@ac-read,ac-end

ανά γραμμή(m): //@rw-begin
    για r από 0 έως R − 1:
        για c από 0 έως C − 1:
            επισκέψου m[r][c]   (+1 στη μνήμη) //@rw-visit
    τέλος //@rw-done,rw-end

ανά στήλη(m): //@cl-begin
    για c από 0 έως C − 1:
        για r από 0 έως R − 1:
            επισκέψου m[r][c]   (+C στη μνήμη) //@cl-visit
    τέλος //@cl-done,cl-end

γείτονες(m, r, c): //@nb-begin
    για κάθε (dr, dc) στα πάνω, κάτω, αριστερά, δεξιά:
        (nr, nc) ← (r + dr, c + dc)
        αν εκτός 0..R−1 ή 0..C−1: προσπέρασε //@nb-out
        αλλιώς: πρόσθεσε (nr, nc) //@nb-in
    επίστρεψε τη λίστα //@nb-done,nb-end

περιστροφή(m): //@rt-begin
    t ← νέος πίνακας C × R //@rt-start
    t[c][r] ← m[r][c] για κάθε κελί   (ανάστροφος) //@rt-transpose
    αντίστρεψε κάθε γραμμή του t //@rt-reverse
    επίστρεψε t //@rt-end`,
};

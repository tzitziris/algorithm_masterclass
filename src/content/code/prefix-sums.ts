import type { CodeSample } from "@/lib/code/types";

/**
 * Prefix sums. Markers: ps-* (naive, build, query), pu-* (update), pk-* (count stretches with sum k).
 */
export const prefixCode: CodeSample = {
  java: `
// Χωρίς προετοιμασία: O(j − i + 1) για κάθε ερώτηση
static int naiveSum(int[] a, int i, int j) { //@ps-begin
    int s = 0;
    for (int k = i; k <= j; k++) s += a[k]; //@ps-naive
    return s;
}

// Ένα πέρασμα: total[k] = a[0] + … + a[k]
static int[] build(int[] a) {
    int[] total = new int[a.length];
    for (int k = 0; k < a.length; k++)
        total[k] = (k == 0 ? 0 : total[k - 1]) + a[k]; //@ps-build
    return total;
}

// Άθροισμα a[i..j] με μία αφαίρεση: O(1)
static int sum(int[] total, int i, int j) {
    if (i == 0) return total[j];          // τίποτα πριν από την αρχή //@ps-from-start
    return total[j] - total[i - 1]; //@ps-query
} //@ps-end

// Αλλαγή μιας τιμής: κάθε επόμενο total πρέπει να διορθωθεί, O(n)
static void update(int[] a, int[] total, int at, int value) { //@pu-begin
    int by = value - a[at];
    a[at] = value; //@pu-change
    for (int k = at; k < total.length; k++) total[k] += by; //@pu-fix
} //@pu-end

// Πόσα κομμάτια έχουν άθροισμα k: O(n) με HashMap
static int countK(int[] a, int k) { //@pk-begin
    Map<Integer, Integer> seen = new HashMap<>(Map.of(0, 1));  // το 0 πριν από την αρχή
    int total = 0, count = 0;
    for (int x : a) {
        total += x;
        int hits = seen.getOrDefault(total - k, 0); //@pk-miss
        count += hits;                               // κάθε προηγούμενο total − k ξεκινά ένα κομμάτι //@pk-hit
        seen.merge(total, 1, Integer::sum);
    }
    return count;
} //@pk-end`,
  python: `
# Χωρίς προετοιμασία
def naive_sum(a, i, j):  #@ps-begin
    return sum(a[i:j + 1])  #@ps-naive

def build(a):
    total, s = [], 0
    for x in a:
        s += x
        total.append(s)  #@ps-build
    return total

def range_sum(total, i, j):
    if i == 0:
        return total[j]  #@ps-from-start
    return total[j] - total[i - 1]  #@ps-query,ps-end

def update(a, total, at, value):  #@pu-begin
    by = value - a[at]
    a[at] = value  #@pu-change
    for k in range(at, len(total)):
        total[k] += by  #@pu-fix,pu-end

def count_k(a, k):  #@pk-begin
    seen, total, count = {0: 1}, 0, 0
    for x in a:
        total += x
        hits = seen.get(total - k, 0)  #@pk-miss
        count += hits  #@pk-hit
        seen[total] = seen.get(total, 0) + 1
    return count  #@pk-end`,
  typescript: `
// Χωρίς προετοιμασία
function naiveSum(a: number[], i: number, j: number): number { //@ps-begin
  let s = 0;
  for (let k = i; k <= j; k++) s += a[k]; //@ps-naive
  return s;
}

function build(a: number[]): number[] {
  const total: number[] = [];
  a.forEach((x, k) => total.push((k === 0 ? 0 : total[k - 1]) + x)); //@ps-build
  return total;
}

function rangeSum(total: number[], i: number, j: number): number {
  if (i === 0) return total[j]; //@ps-from-start
  return total[j] - total[i - 1]; //@ps-query
} //@ps-end

function update(a: number[], total: number[], at: number, value: number): void { //@pu-begin
  const by = value - a[at];
  a[at] = value; //@pu-change
  for (let k = at; k < total.length; k++) total[k] += by; //@pu-fix
} //@pu-end

function countK(a: number[], k: number): number { //@pk-begin
  const seen = new Map<number, number>([[0, 1]]);
  let total = 0, count = 0;
  for (const x of a) {
    total += x;
    const hits = seen.get(total - k) ?? 0; //@pk-miss
    count += hits; //@pk-hit
    seen.set(total, (seen.get(total) ?? 0) + 1);
  }
  return count;
} //@pk-end`,
  pseudocode: `
naiveSum(A, i, j): //@ps-begin
    s ← A[i] + A[i+1] + … + A[j] //@ps-naive

build(A):
    για k από 0 έως n − 1:
        total[k] ← (k = 0 ? 0 : total[k − 1]) + A[k] //@ps-build

sum(i, j):
    αν i = 0: επίστρεψε total[j] //@ps-from-start
    επίστρεψε total[j] − total[i − 1] //@ps-query,ps-end

update(at, value): //@pu-begin
    by ← value − A[at];  A[at] ← value //@pu-change
    για k από at έως n − 1: total[k] ← total[k] + by //@pu-fix,pu-end

countK(A, k): //@pk-begin
    seen ← {0: 1};  total ← 0;  count ← 0
    για κάθε x στο A:
        total ← total + x
        hits ← seen[total − k] (ή 0) //@pk-miss
        count ← count + hits //@pk-hit
        seen[total] ← seen[total] + 1
    επίστρεψε count //@pk-end`,
};

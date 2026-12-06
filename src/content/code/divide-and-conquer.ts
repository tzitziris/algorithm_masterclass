import type { CodeSample } from "@/lib/code/types";

/**
 * Merge sort and recursive binary search over half-open ranges [lo, hi).
 * Markers: ms-* (merge sort trace lines), bs-* (binary search trace lines).
 */
export const divideCode: CodeSample = {
  java: `
// Merge Sort: ταξινομεί το a[lo..hi) και επιστρέφει νέο πίνακα
static int[] mergeSort(int[] a, int lo, int hi) { //@ms-begin
    if (hi - lo <= 1) return Arrays.copyOfRange(a, lo, hi);  // base case //@ms-base
    int mid = lo + (hi - lo) / 2;                             // divide //@ms-split
    int[] left = mergeSort(a, lo, mid);                       // conquer
    int[] right = mergeSort(a, mid, hi);
    return merge(left, right);                                // combine //@ms-merge
}

static int[] merge(int[] l, int[] r) {
    int[] out = new int[l.length + r.length];
    int i = 0, j = 0, k = 0;
    while (i < l.length && j < r.length) {
        if (l[i] <= r[j]) out[k++] = l[i++];   // <= : σταθερή (stable) //@ms-take-left
        else              out[k++] = r[j++]; //@ms-take-right
    }
    while (i < l.length) out[k++] = l[i++];  // ό,τι περίσσεψε //@ms-rest
    while (j < r.length) out[k++] = r[j++];
    return out; //@ms-done,ms-end
}

// Binary Search στα ίδια μισά: ένα κλαδί ανά επίπεδο
static int search(int[] a, int x, int lo, int hi) { //@bs-begin
    if (hi - lo == 1) return a[lo] == x ? lo : -1;  // base case //@bs-found,bs-missing
    int mid = lo + (hi - lo) / 2;
    if (x >= a[mid]) return search(a, x, mid, hi);  // κρατά το δεξί //@bs-right
    else             return search(a, x, lo, mid);  // κρατά το αριστερό //@bs-left,bs-end
}`,
  python: `
# Merge Sort: επιστρέφει ταξινομημένο αντίγραφο του a[lo:hi]
def merge_sort(a, lo, hi):  #@ms-begin
    if hi - lo <= 1:  #@ms-base
        return a[lo:hi]
    mid = lo + (hi - lo) // 2  #@ms-split
    left = merge_sort(a, lo, mid)
    right = merge_sort(a, mid, hi)
    return merge(left, right)  #@ms-merge

def merge(l, r):
    out, i, j = [], 0, 0
    while i < len(l) and j < len(r):
        if l[i] <= r[j]:  #@ms-take-left
            out.append(l[i]); i += 1
        else:  #@ms-take-right
            out.append(r[j]); j += 1
    out += l[i:] + r[j:]  #@ms-rest
    return out  #@ms-done,ms-end

# Binary Search στα ίδια μισά
def search(a, x, lo, hi):  #@bs-begin
    if hi - lo == 1:  #@bs-found,bs-missing
        return lo if a[lo] == x else -1
    mid = lo + (hi - lo) // 2
    if x >= a[mid]:  #@bs-right
        return search(a, x, mid, hi)
    return search(a, x, lo, mid)  #@bs-left,bs-end`,
  typescript: `
// Merge Sort: επιστρέφει ταξινομημένο αντίγραφο του a[lo..hi)
function mergeSort(a: number[], lo: number, hi: number): number[] { //@ms-begin
  if (hi - lo <= 1) return a.slice(lo, hi);               // base case //@ms-base
  const mid = lo + Math.floor((hi - lo) / 2);             // divide //@ms-split
  const left = mergeSort(a, lo, mid);
  const right = mergeSort(a, mid, hi);
  return merge(left, right);                              // combine //@ms-merge
}

function merge(l: number[], r: number[]): number[] {
  const out: number[] = [];
  let i = 0, j = 0;
  while (i < l.length && j < r.length) {
    if (l[i] <= r[j]) out.push(l[i++]); //@ms-take-left
    else out.push(r[j++]); //@ms-take-right
  }
  while (i < l.length) out.push(l[i++]); //@ms-rest
  while (j < r.length) out.push(r[j++]);
  return out; //@ms-done,ms-end
}

// Binary Search στα ίδια μισά
function search(a: number[], x: number, lo: number, hi: number): number { //@bs-begin
  if (hi - lo === 1) return a[lo] === x ? lo : -1; //@bs-found,bs-missing
  const mid = lo + Math.floor((hi - lo) / 2);
  if (x >= a[mid]) return search(a, x, mid, hi); //@bs-right
  return search(a, x, lo, mid); //@bs-left,bs-end
}`,
  pseudocode: `
function MERGE-SORT(A, lo, hi) //@ms-begin
    if hi − lo ≤ 1 then return A[lo..hi) //@ms-base
    mid ← lo + ⌊(hi − lo) / 2⌋ //@ms-split
    L ← MERGE-SORT(A, lo, mid)
    R ← MERGE-SORT(A, mid, hi)
    return MERGE(L, R) //@ms-merge

function MERGE(L, R)
    while both non-empty do
        if L.head ≤ R.head then take L.head //@ms-take-left
        else take R.head //@ms-take-right
    append what is left //@ms-rest
    return output //@ms-done,ms-end

function SEARCH(A, x, lo, hi) //@bs-begin
    if hi − lo = 1 then return (A[lo] = x ? lo : −1) //@bs-found,bs-missing
    mid ← lo + ⌊(hi − lo) / 2⌋
    if x ≥ A[mid] then return SEARCH(A, x, mid, hi) //@bs-right
    return SEARCH(A, x, lo, mid) //@bs-left,bs-end`,
};

/** Recurrence intuition: quick sort partition (theory tab). */
export const quickSortCode: CodeSample = {
  java: `
// Quick Sort: η δουλειά γίνεται ΠΡΙΝ την αναδρομή (partition), όχι μετά
static void quickSort(int[] a, int lo, int hi) {   // [lo, hi]
    if (lo >= hi) return;
    int p = partition(a, lo, hi);                  // O(n): μικρότερα αριστερά του pivot
    quickSort(a, lo, p - 1);
    quickSort(a, p + 1, hi);                       // καμία συγχώνευση στο τέλος
}

static int partition(int[] a, int lo, int hi) {
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; j++)
        if (a[j] < pivot) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; }
    int t = a[i]; a[i] = a[hi]; a[hi] = t;
    return i;
}`,
  python: `
def quick_sort(a, lo, hi):
    if lo >= hi:
        return
    p = partition(a, lo, hi)
    quick_sort(a, lo, p - 1)
    quick_sort(a, p + 1, hi)

def partition(a, lo, hi):
    pivot, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    return i`,
  typescript: `
function quickSort(a: number[], lo: number, hi: number): void {
  if (lo >= hi) return;
  const p = partition(a, lo, hi);
  quickSort(a, lo, p - 1);
  quickSort(a, p + 1, hi);
}

function partition(a: number[], lo: number, hi: number): number {
  const pivot = a[hi];
  let i = lo;
  for (let j = lo; j < hi; j++) if (a[j] < pivot) { [a[i], a[j]] = [a[j], a[i]]; i++; }
  [a[i], a[hi]] = [a[hi], a[i]];
  return i;
}`,
};

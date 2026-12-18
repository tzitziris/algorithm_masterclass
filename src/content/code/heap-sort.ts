import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: hs-* (heap sort: build, then swap and repair behind a fence),
 * dn-* (sift down within the heap), tk-* (stop after k rounds: the biggest k),
 * nf-* (the trap: sift down over the whole array).
 */
export const sortCode: CodeSample = {
  java: `
static void heapSort(int[] a) { //@hs-begin
    int n = a.length;
    for (int i = n / 2 - 1; i >= 0; i--)    // πρώτα: max-heap, O(n)
        siftDown(a, i, n); //@hs-build
    for (int end = n - 1; end > 0; end--) { // ο φράχτης είναι το end
        swap(a, 0, end); //@hs-swap
        siftDown(a, 0, end); //@hs-fix
    }
} //@hs-done,hs-end

// κατεβαίνει μέσα στο a[0..end − 1]: τα κελιά από το end και μετά δεν τα αγγίζει
static void siftDown(int[] a, int i, int end) { //@dn-begin
    while (2 * i + 1 < end) { //@dn-leaf
        int c = 2 * i + 1;
        if (c + 1 < end && a[c + 1] > a[c]) c++; //@dn-pick
        if (a[c] <= a[i]) return; //@dn-stop
        swap(a, i, c); //@dn-swap
        i = c;
    }
} //@dn-end

// μόνο τα k μεγαλύτερα, στο τέλος και σε σειρά: O(n + k log n)
static void largestK(int[] a, int k) { //@tk-begin
    int n = a.length;
    for (int i = n / 2 - 1; i >= 0; i--)
        siftDown(a, i, n); //@tk-build
    for (int end = n - 1; end >= n - k && end > 0; end--) {
        swap(a, 0, end); //@tk-swap
        siftDown(a, 0, end); //@tk-fix
    }
} //@tk-done,tk-end

// ΛΑΘΟΣ: το όριο είναι όλος ο πίνακας, όχι ο heap
static void brokenSort(int[] a) { //@nf-begin
    for (int i = a.length / 2 - 1; i >= 0; i--) siftDown(a, i, a.length);
    for (int end = a.length - 1; end > 0; end--) {
        swap(a, 0, end); //@nf-swap
        siftDown(a, 0, a.length); //@nf-fix
    }
} //@nf-done,nf-end

static void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }`,
  python: `
def heap_sort(a):  #@hs-begin
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):  # πρώτα: max-heap, O(n)
        sift_down(a, i, n)  #@hs-build
    for end in range(n - 1, 0, -1):      # ο φράχτης είναι το end
        a[0], a[end] = a[end], a[0]  #@hs-swap
        sift_down(a, 0, end)  #@hs-fix
    return a  # ο ίδιος πίνακας, ταξινομημένος  #@hs-done,hs-end

# κατεβαίνει μέσα στο a[0..end − 1]
def sift_down(a, i, end):  #@dn-begin
    while 2 * i + 1 < end:  #@dn-leaf
        c = 2 * i + 1
        if c + 1 < end and a[c + 1] > a[c]: c += 1  #@dn-pick
        if a[c] <= a[i]: return  #@dn-stop
        a[i], a[c] = a[c], a[i]  #@dn-swap
        i = c  #@dn-end

# μόνο τα k μεγαλύτερα, στο τέλος και σε σειρά
def largest_k(a, k):  #@tk-begin
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(a, i, n)  #@tk-build
    for end in range(n - 1, max(n - k, 1) - 1, -1):
        a[0], a[end] = a[end], a[0]  #@tk-swap
        sift_down(a, 0, end)  #@tk-fix
    return a[n - k:]  #@tk-done,tk-end

# ΛΑΘΟΣ: το όριο είναι όλος ο πίνακας
def broken_sort(a):  #@nf-begin
    for i in range(len(a) // 2 - 1, -1, -1): sift_down(a, i, len(a))
    for end in range(len(a) - 1, 0, -1):
        a[0], a[end] = a[end], a[0]  #@nf-swap
        sift_down(a, 0, len(a))  #@nf-fix
    return a  #@nf-done,nf-end`,
  typescript: `
function heapSort(a: number[]): void { //@hs-begin
  const n = a.length;
  for (let i = (n >> 1) - 1; i >= 0; i--) // πρώτα: max-heap, O(n)
    siftDown(a, i, n); //@hs-build
  for (let end = n - 1; end > 0; end--) { // ο φράχτης είναι το end
    [a[0], a[end]] = [a[end], a[0]]; //@hs-swap
    siftDown(a, 0, end); //@hs-fix
  }
} //@hs-done,hs-end

// κατεβαίνει μέσα στο a[0..end − 1]
function siftDown(a: number[], i: number, end: number): void { //@dn-begin
  while (2 * i + 1 < end) { //@dn-leaf
    let c = 2 * i + 1;
    if (c + 1 < end && a[c + 1] > a[c]) c++; //@dn-pick
    if (a[c] <= a[i]) return; //@dn-stop
    [a[i], a[c]] = [a[c], a[i]]; //@dn-swap
    i = c;
  }
} //@dn-end

// μόνο τα k μεγαλύτερα, στο τέλος και σε σειρά
function largestK(a: number[], k: number): void { //@tk-begin
  const n = a.length;
  for (let i = (n >> 1) - 1; i >= 0; i--)
    siftDown(a, i, n); //@tk-build
  for (let end = n - 1; end >= n - k && end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]]; //@tk-swap
    siftDown(a, 0, end); //@tk-fix
  }
} //@tk-done,tk-end

// ΛΑΘΟΣ: το όριο είναι όλος ο πίνακας
function brokenSort(a: number[]): void { //@nf-begin
  for (let i = (a.length >> 1) - 1; i >= 0; i--) siftDown(a, i, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]]; //@nf-swap
    siftDown(a, 0, a.length); //@nf-fix
  }
} //@nf-done,nf-end`,
  pseudocode: `
heapSort(a): //@hs-begin
    n ← μήκος του a
    για i από ⌊n / 2⌋ − 1 ως 0: //@hs-build
        siftDown(a, i, n)
    για end από n − 1 ως 1: //@hs-swap
        αντάλλαξε a[0] με a[end]       // το μεγαλύτερο στο τέλος
        siftDown(a, 0, end)            // ο heap είναι το a[0..end − 1] //@hs-fix
    επίστρεψε a, σε αύξουσα σειρά //@hs-done,hs-end

siftDown(a, i, end): //@dn-begin
    όσο το 2i + 1 < end: //@dn-leaf
        c ← το μεγαλύτερο παιδί του i, μέσα στο a[0..end − 1] //@dn-pick
        αν a[c] ≤ a[i]: τέλος //@dn-stop
        αντάλλαξε a[i] με a[c] //@dn-swap
        i ← c //@dn-end

largestK(a, k): //@tk-begin
    για i από ⌊n / 2⌋ − 1 ως 0: siftDown(a, i, n) //@tk-build
    για end από n − 1 ως n − k: //@tk-swap
        αντάλλαξε a[0] με a[end]; siftDown(a, 0, end) //@tk-fix
    επίστρεψε a[n − k..n − 1] //@tk-done,tk-end

ΛΑΘΟΣ, brokenSort(a): //@nf-begin
    για end από n − 1 ως 1: //@nf-swap
        αντάλλαξε a[0] με a[end]; siftDown(a, 0, n)   // n, όχι end //@nf-fix
    επίστρεψε a: μάλλον όχι ταξινομημένο //@nf-done,nf-end`,
};

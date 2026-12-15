import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: rl-* (which edges break the rule), bd-* (build: every parent from
 * the last back to the root), dn-* (sift down), in-* and up-* (one push at a
 * time, for comparison), tw-* (the wrong order, from the root down).
 */
export const buildCode: CodeSample = {
  java: `
// πρέπει το x να είναι πάνω από το y; (x > y: max-heap)
static boolean above(int x, int y) { return x < y; }

static boolean isHeap(int[] a) { //@rl-begin
    for (int i = 1; i < a.length; i++)
        if (above(a[i], a[(i - 1) / 2])) return false; //@rl-check
    return true; //@rl-done
} //@rl-end

static void buildHeap(int[] a) { //@bd-begin
    // οι θέσεις n/2 ως n − 1 είναι φύλλα: δεν χρειάζονται τίποτα
    for (int i = a.length / 2 - 1; i >= 0; i--) //@bd-start
        siftDown(a, i, a.length); //@bd-loop
} //@bd-done,bd-end

static void siftDown(int[] a, int i, int n) { //@dn-begin
    while (2 * i + 1 < n) { //@dn-leaf
        int c = 2 * i + 1;
        if (c + 1 < n && above(a[c + 1], a[c])) c++; //@dn-pick
        if (!above(a[c], a[i])) break; //@dn-stop
        swap(a, i, c); //@dn-swap
        i = c;
    }
} //@dn-end

// για σύγκριση: ένα στοιχείο τη φορά, O(n log n) στη χειρότερη
static void buildByInserts(int[] a) { //@in-begin
    for (int n = 1; n < a.length; n++)     // το a[0..n − 1] είναι ήδη heap
        siftUp(a, n);                      // το a[n] μπαίνει στο τέλος //@in-place
} //@in-end
static void siftUp(int[] a, int i) { //@up-begin
    while (i > 0 && above(a[i], a[(i - 1) / 2])) { //@up-cmp
        swap(a, i, (i - 1) / 2); //@up-swap
        i = (i - 1) / 2;
    }
} //@up-stop,up-end

// ΛΑΘΟΣ: από τη ρίζα προς τα κάτω
static void buildTopDown(int[] a) { //@tw-begin
    for (int i = 0; i <= a.length / 2 - 1; i++)
        siftDown(a, i, a.length); //@tw-loop
} //@tw-done,tw-end

static void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }`,
  python: `
def above(x, y):  # x > y: max-heap
    return x < y

def is_heap(a):  #@rl-begin
    for i in range(1, len(a)):
        if above(a[i], a[(i - 1) // 2]): return False  #@rl-check
    return True  #@rl-done,rl-end

def build_heap(a):  #@bd-begin
    # οι θέσεις n/2 ως n − 1 είναι φύλλα: δεν χρειάζονται τίποτα
    for i in range(len(a) // 2 - 1, -1, -1):  #@bd-start
        sift_down(a, i, len(a))  #@bd-loop,bd-done,bd-end

def sift_down(a, i, n):  #@dn-begin
    while 2 * i + 1 < n:  #@dn-leaf
        c = 2 * i + 1
        if c + 1 < n and above(a[c + 1], a[c]): c += 1  #@dn-pick
        if not above(a[c], a[i]): break  #@dn-stop
        a[i], a[c] = a[c], a[i]  #@dn-swap
        i = c  #@dn-end

# για σύγκριση: ένα στοιχείο τη φορά, O(n log n) στη χειρότερη
def build_by_inserts(a):  #@in-begin
    for n in range(1, len(a)):  # το a[:n] είναι ήδη heap
        sift_up(a, n)  # το a[n] μπαίνει στο τέλος  #@in-place,in-end

def sift_up(a, i):  #@up-begin
    while i > 0 and above(a[i], a[(i - 1) // 2]):  #@up-cmp
        p = (i - 1) // 2
        a[i], a[p] = a[p], a[i]  #@up-swap
        i = p  #@up-stop,up-end

# ΛΑΘΟΣ: από τη ρίζα προς τα κάτω
def build_top_down(a):  #@tw-begin
    for i in range(len(a) // 2):
        sift_down(a, i, len(a))  #@tw-loop,tw-done,tw-end`,
  typescript: `
// πρέπει το x να είναι πάνω από το y; (x > y: max-heap)
const above = (x: number, y: number) => x < y;

function isHeap(a: number[]): boolean { //@rl-begin
  for (let i = 1; i < a.length; i++)
    if (above(a[i], a[(i - 1) >> 1])) return false; //@rl-check
  return true; //@rl-done
} //@rl-end

function buildHeap(a: number[]) { //@bd-begin
  // οι θέσεις n/2 ως n − 1 είναι φύλλα: δεν χρειάζονται τίποτα
  for (let i = (a.length >> 1) - 1; i >= 0; i--) //@bd-start
    siftDown(a, i, a.length); //@bd-loop
} //@bd-done,bd-end

function siftDown(a: number[], i: number, n: number) { //@dn-begin
  while (2 * i + 1 < n) { //@dn-leaf
    let c = 2 * i + 1;
    if (c + 1 < n && above(a[c + 1], a[c])) c++; //@dn-pick
    if (!above(a[c], a[i])) break; //@dn-stop
    [a[i], a[c]] = [a[c], a[i]]; //@dn-swap
    i = c;
  }
} //@dn-end

// για σύγκριση: ένα στοιχείο τη φορά, O(n log n) στη χειρότερη
function buildByInserts(a: number[]) { //@in-begin
  for (let n = 1; n < a.length; n++)      // το a[0..n − 1] είναι ήδη heap
    siftUp(a, n);                          // το a[n] μπαίνει στο τέλος //@in-place
} //@in-end
function siftUp(a: number[], i: number) { //@up-begin
  while (i > 0 && above(a[i], a[(i - 1) >> 1])) { //@up-cmp
    const p = (i - 1) >> 1;
    [a[i], a[p]] = [a[p], a[i]]; //@up-swap
    i = p;
  }
} //@up-stop,up-end

// ΛΑΘΟΣ: από τη ρίζα προς τα κάτω
function buildTopDown(a: number[]) { //@tw-begin
  for (let i = 0; i < a.length >> 1; i++)
    siftDown(a, i, a.length); //@tw-loop
} //@tw-done,tw-end`,
  pseudocode: `
isHeap(a): //@rl-begin
    για i από 1 ως n − 1:
        αν a[i] πρέπει να είναι πάνω από τον γονιό του: false //@rl-check
    true //@rl-done,rl-end

buildHeap(a): //@bd-begin
    για i από ⌊n / 2⌋ − 1 ως 0, προς τα πίσω: //@bd-start
        siftDown(a, i) //@bd-loop,bd-done,bd-end

siftDown(a, i): //@dn-begin
    όσο το i έχει παιδιά: //@dn-leaf
        c ← το παιδί που πρέπει να είναι πιο πάνω //@dn-pick
        αν το a[c] δεν πρέπει να είναι πάνω από το a[i]: τέλος //@dn-stop
        swap(a[i], a[c]); i ← c //@dn-swap,dn-end

buildByInserts(a):               // για σύγκριση //@in-begin
    για n από 1 ως n − 1: siftUp(a, n) //@in-place,in-end

siftUp(a, i): //@up-begin
    όσο i > 0 και a[i] πρέπει να είναι πάνω από τον γονιό: //@up-cmp
        swap με τον γονιό; i ← γονιός //@up-swap
    τέλος //@up-stop,up-end

buildTopDown(a):                 // ΛΑΘΟΣ //@tw-begin
    για i από 0 ως ⌊n / 2⌋ − 1: siftDown(a, i) //@tw-loop,tw-done,tw-end`,
};

import type { CodeSample } from "@/lib/code/types";

/**
 * Maximum subarray. Markers: kd-* (Kadane), pr-* (best rise of the prefix staircase).
 */
export const maxSubarrayCode: CodeSample = {
  java: `
// Kadane: O(n) χρόνος, O(1) μνήμη
static int maxSubarray(int[] a) { //@kd-begin
    int run = 0, best = a[0];          // best από το a[0], όχι από το 0!
    for (int x : a) {
        run += x; //@kd-add
        if (run > best) best = run;    // νέο καλύτερο //@kd-best
        if (run < 0) run = 0;          // κομμάτι σε χρέος: πέτα το //@kd-drop
    }
    return best;
} //@kd-end

// Ίδια απάντηση: μέγιστη άνοδος της σκάλας των prefix sums
static int maxRise(int[] a) { //@pr-begin
    int prefix = 0, low = 0, best = Integer.MIN_VALUE;
    for (int x : a) {
        prefix += x;
        best = Math.max(best, prefix - low);  // άνοδος από το χαμηλότερο //@pr-rise,pr-best
        low = Math.min(low, prefix);          // νέο χαμηλότερο σκαλί //@pr-low
    }
    return best;
} //@pr-end`,
  python: `
# Kadane: O(n) χρόνος, O(1) μνήμη
def max_subarray(a):  #@kd-begin
    run, best = 0, a[0]  # best από το a[0]
    for x in a:
        run += x  #@kd-add
        best = max(best, run)  #@kd-best
        if run < 0:
            run = 0  #@kd-drop
    return best  #@kd-end

# Ίδια απάντηση από τη σκάλα των prefix sums
def max_rise(a):  #@pr-begin
    prefix, low, best = 0, 0, float("-inf")
    for x in a:
        prefix += x
        best = max(best, prefix - low)  #@pr-rise,pr-best
        low = min(low, prefix)  #@pr-low
    return best  #@pr-end`,
  typescript: `
// Kadane: O(n) χρόνος, O(1) μνήμη
function maxSubarray(a: number[]): number { //@kd-begin
  let run = 0, best = a[0]; // best από το a[0]
  for (const x of a) {
    run += x; //@kd-add
    if (run > best) best = run; //@kd-best
    if (run < 0) run = 0; //@kd-drop
  }
  return best;
} //@kd-end

// Ίδια απάντηση από τη σκάλα των prefix sums
function maxRise(a: number[]): number { //@pr-begin
  let prefix = 0, low = 0, best = -Infinity;
  for (const x of a) {
    prefix += x;
    best = Math.max(best, prefix - low); //@pr-rise,pr-best
    low = Math.min(low, prefix); //@pr-low
  }
  return best;
} //@pr-end`,
  pseudocode: `
maxSubarray(A): //@kd-begin
    run ← 0;  best ← A[0]
    για κάθε x στο A:
        run ← run + x //@kd-add
        αν run > best: best ← run //@kd-best
        αν run < 0: run ← 0   (το χρέος πετιέται) //@kd-drop
    επίστρεψε best //@kd-end

maxRise(A): //@pr-begin
    prefix ← 0;  low ← 0;  best ← −∞
    για κάθε x στο A:
        prefix ← prefix + x
        best ← max(best, prefix − low) //@pr-rise,pr-best
        low ← min(low, prefix) //@pr-low
    επίστρεψε best //@pr-end`,
};

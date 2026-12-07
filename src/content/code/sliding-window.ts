import type { CodeSample } from "@/lib/code/types";

/**
 * Fixed and variable sliding windows. Markers: fw-* (best sum of k), vw-* (longest run without repeats).
 */
export const slidingWindowCode: CodeSample = {
  java: `
// Μέγιστο άθροισμα k διαδοχικών: O(n)
static int bestRun(int[] a, int k) { //@fw-begin
    int sum = 0;
    for (int i = 0; i < k; i++) sum += a[i];  // πρώτο παράθυρο //@fw-init
    int best = sum;
    for (int right = k; right < a.length; right++) {
        sum += a[right] - a[right - k];  // μπαίνει ένα, φεύγει ένα //@fw-slide
        if (sum > best) best = sum;      // νέο καλύτερο //@fw-best
    }
    return best;
} //@fw-end

// Μεγαλύτερο κομμάτι χωρίς επαναλαμβανόμενο χαρακτήρα: O(n)
static int longestUnique(String s) { //@vw-begin
    Set<Character> window = new HashSet<>();
    int left = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        char c = s.charAt(right);
        while (window.contains(c)) {
            window.remove(s.charAt(left++));  // μίκρυνε από αριστερά //@vw-shrink
        }
        window.add(c);                         // μεγάλωσε από δεξιά //@vw-grow
        best = Math.max(best, right - left + 1); //@vw-best
    }
    return best;
} //@vw-end`,
  python: `
# Μέγιστο άθροισμα k διαδοχικών: O(n)
def best_run(a, k):  #@fw-begin
    s = sum(a[:k])  # πρώτο παράθυρο  #@fw-init
    best = s
    for right in range(k, len(a)):
        s += a[right] - a[right - k]  #@fw-slide
        best = max(best, s)  #@fw-best
    return best  #@fw-end

# Μεγαλύτερο κομμάτι χωρίς επανάληψη: O(n)
def longest_unique(s):  #@vw-begin
    window, left, best = set(), 0, 0
    for right, c in enumerate(s):
        while c in window:
            window.remove(s[left])  #@vw-shrink
            left += 1
        window.add(c)  #@vw-grow
        best = max(best, right - left + 1)  #@vw-best
    return best  #@vw-end`,
  typescript: `
// Μέγιστο άθροισμα k διαδοχικών: O(n)
function bestRun(a: number[], k: number): number { //@fw-begin
  let sum = 0;
  for (let i = 0; i < k; i++) sum += a[i]; //@fw-init
  let best = sum;
  for (let right = k; right < a.length; right++) {
    sum += a[right] - a[right - k]; //@fw-slide
    if (sum > best) best = sum; //@fw-best
  }
  return best;
} //@fw-end

// Μεγαλύτερο κομμάτι χωρίς επανάληψη: O(n)
function longestUnique(s: string): number { //@vw-begin
  const window = new Set<string>();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    while (window.has(s[right])) window.delete(s[left++]); //@vw-shrink
    window.add(s[right]); //@vw-grow
    best = Math.max(best, right - left + 1); //@vw-best
  }
  return best;
} //@vw-end`,
  pseudocode: `
bestRun(A, k): //@fw-begin
    sum ← A[0] + … + A[k − 1] //@fw-init
    best ← sum
    για right από k έως n − 1:
        sum ← sum + A[right] − A[right − k] //@fw-slide
        αν sum > best: best ← sum //@fw-best
    επίστρεψε best //@fw-end

longestUnique(S): //@vw-begin
    window ← ∅;  left ← 0;  best ← 0
    για right από 0 έως n − 1:
        όσο S[right] ∈ window:
            αφαίρεσε S[left] από window;  left++ //@vw-shrink
        πρόσθεσε S[right] στο window //@vw-grow
        best ← max(best, right − left + 1) //@vw-best
    επίστρεψε best //@vw-end`,
};

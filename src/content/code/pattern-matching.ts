import type { CodeSample } from "@/lib/code/types";

/**
 * Pattern matching. Markers: bf-* (naive), rk-* (Rabin–Karp), kmp-* (the KMP jump).
 * The diagram's Rabin–Karp uses base 10 with A = 1 … and no modulus so the
 * hashes read like the letters; the code uses a real base and a large prime.
 */
export const matchingCode: CodeSample = {
  java: `
// Naive αναζήτηση: κάθε αρχή, γράμμα-γράμμα. O(n·m)
static int naive(String text, String pat) { //@bf-begin
    int n = text.length(), m = pat.length();
    for (int i = 0; i + m <= n; i++) {              // κάθε δυνατή αρχή //@bf-shift
        int j = 0;
        while (j < m) {
            if (text.charAt(i + j) != pat.charAt(j)) break;  // αποτυχία //@bf-miss
            j++;                                    // ίδιο γράμμα //@bf-match
        }
        if (j == m) return i;                       // όλα ταίριαξαν //@bf-found
    }
    return -1;                                      // πουθενά //@bf-none
} //@bf-end

// Rabin–Karp: κυλιόμενο hash, γράμματα μόνο όταν τα hash συμπίπτουν
static int rabinKarp(String text, String pat) { //@rk-begin
    final long B = 256, P = 1_000_000_007L;         // βάση, μεγάλος πρώτος
    int n = text.length(), m = pat.length();
    if (m > n) return -1;
    long top = 1, hp = 0, hw = 0;                   // top = B^(m-1) mod P
    for (int k = 1; k < m; k++) top = top * B % P;
    for (int k = 0; k < m; k++) {
        hp = (hp * B + pat.charAt(k)) % P;
        hw = (hw * B + text.charAt(k)) % P;         // πρώτο παράθυρο //@rk-init
    }
    for (int i = 0; ; i++) {
        boolean same = hw == hp;                    // αριθμοί, όχι γράμματα //@rk-skip
        if (same) {                                 // πιθανό ταίριασμα //@rk-hit
            int j = 0;
            while (j < m && text.charAt(i + j) == pat.charAt(j)) j++;  // έλεγχος //@rk-verify
            if (j == m) return i; //@rk-found
        }
        if (i + m >= n) break;
        hw = ((hw - text.charAt(i) * top % P + P) * B + text.charAt(i + m)) % P;  // O(1) //@rk-roll
    }
    return -1; //@rk-none
} //@rk-end

// Το άλμα του KMP (λεπτομέρειες στο επόμενο μάθημα): O(n + m)
static int kmp(String text, String pat) { //@kmp-begin
    int n = text.length(), m = pat.length();
    int[] lps = prefixTable(pat);                   // «ήδη γνωστά» ανά j //@kmp-start
    for (int i = 0, j = 0; i < n; ) {
        if (text.charAt(i) == pat.charAt(j)) {      // σύγκριση //@kmp-miss
            i++; j++;                               // και οι δύο προχωρούν //@kmp-match
            if (j == m) return i - m; //@kmp-found
        } else if (j > 0) {
            j = lps[j - 1];                         // άλμα: το i ΔΕΝ γυρίζει πίσω //@kmp-jump
        } else {
            i++;                                    // αποτυχία στο πρώτο γράμμα //@kmp-shift
        }
    }
    return -1; //@kmp-none
} //@kmp-end

static int[] prefixTable(String p) {
    int[] lps = new int[p.length()];
    for (int k = 1, len = 0; k < p.length(); ) {
        if (p.charAt(k) == p.charAt(len)) lps[k++] = ++len;
        else if (len > 0) len = lps[len - 1];
        else lps[k++] = 0;
    }
    return lps;
}`,
  python: `
# Naive αναζήτηση: O(n·m)
def naive(text, pat):  #@bf-begin
    n, m = len(text), len(pat)
    for i in range(n - m + 1):  # κάθε δυνατή αρχή  #@bf-shift
        j = 0
        while j < m:
            if text[i + j] != pat[j]:
                break  # αποτυχία  #@bf-miss
            j += 1  # ίδιο γράμμα  #@bf-match
        if j == m:
            return i  #@bf-found
    return -1  #@bf-none,bf-end

# Rabin–Karp με κυλιόμενο hash
def rabin_karp(text, pat, B=256, P=1_000_000_007):  #@rk-begin
    n, m = len(text), len(pat)
    if m > n:
        return -1
    top = pow(B, m - 1, P)
    hp = hw = 0
    for k in range(m):
        hp = (hp * B + ord(pat[k])) % P
        hw = (hw * B + ord(text[k])) % P  #@rk-init
    for i in range(n - m + 1):
        if hw == hp:  # αριθμοί, όχι γράμματα  #@rk-skip,rk-hit
            if text[i:i + m] == pat:  # έλεγχος  #@rk-verify
                return i  #@rk-found
        if i + m < n:
            hw = ((hw - ord(text[i]) * top) * B + ord(text[i + m])) % P  #@rk-roll
    return -1  #@rk-none,rk-end

# Το άλμα του KMP: O(n + m)
def kmp(text, pat):  #@kmp-begin
    lps = prefix_table(pat)  # «ήδη γνωστά»  #@kmp-start
    i = j = 0
    while i < len(text):
        if text[i] == pat[j]:  # σύγκριση  #@kmp-miss
            i += 1; j += 1  #@kmp-match
            if j == len(pat):
                return i - j  #@kmp-found
        elif j > 0:
            j = lps[j - 1]  # άλμα, το i μένει  #@kmp-jump
        else:
            i += 1  #@kmp-shift
    return -1  #@kmp-none,kmp-end

def prefix_table(p):
    lps, length = [0] * len(p), 0
    for k in range(1, len(p)):
        while length and p[k] != p[length]:
            length = lps[length - 1]
        if p[k] == p[length]:
            length += 1
        lps[k] = length
    return lps`,
  typescript: `
// Naive αναζήτηση: O(n·m)
function naive(text: string, pat: string): number { //@bf-begin
  const n = text.length, m = pat.length;
  for (let i = 0; i + m <= n; i++) {          // κάθε δυνατή αρχή //@bf-shift
    let j = 0;
    while (j < m) {
      if (text[i + j] !== pat[j]) break;      // αποτυχία //@bf-miss
      j++;                                    // ίδιο γράμμα //@bf-match
    }
    if (j === m) return i; //@bf-found
  }
  return -1; //@bf-none
} //@bf-end

// Rabin–Karp (BigInt αποφεύγει υπερχείλιση)
function rabinKarp(text: string, pat: string): number { //@rk-begin
  const B = 256n, P = 1_000_000_007n;
  const n = text.length, m = pat.length;
  if (m > n) return -1;
  let top = 1n, hp = 0n, hw = 0n;
  for (let k = 1; k < m; k++) top = (top * B) % P;
  for (let k = 0; k < m; k++) {
    hp = (hp * B + BigInt(pat.charCodeAt(k))) % P;
    hw = (hw * B + BigInt(text.charCodeAt(k))) % P; //@rk-init
  }
  for (let i = 0; ; i++) {
    const same = hw === hp;                   // αριθμοί, όχι γράμματα //@rk-skip
    if (same) { //@rk-hit
      if (text.startsWith(pat, i)) //@rk-verify
        return i; //@rk-found
    }
    if (i + m >= n) break;
    const out = (BigInt(text.charCodeAt(i)) * top) % P;
    hw = (((hw - out + P) % P) * B + BigInt(text.charCodeAt(i + m))) % P; //@rk-roll
  }
  return -1; //@rk-none
} //@rk-end

// Το άλμα του KMP: O(n + m)
function kmp(text: string, pat: string): number { //@kmp-begin
  const lps = prefixTable(pat);               // «ήδη γνωστά» //@kmp-start
  for (let i = 0, j = 0; i < text.length; ) {
    if (text[i] === pat[j]) {                 // σύγκριση //@kmp-miss
      i++; j++; //@kmp-match
      if (j === pat.length) return i - j; //@kmp-found
    } else if (j > 0) {
      j = lps[j - 1];                         // άλμα, το i μένει //@kmp-jump
    } else {
      i++; //@kmp-shift
    }
  }
  return -1; //@kmp-none
} //@kmp-end

function prefixTable(p: string): number[] {
  const lps = new Array<number>(p.length).fill(0);
  for (let k = 1, len = 0; k < p.length; ) {
    if (p[k] === p[len]) lps[k++] = ++len;
    else if (len > 0) len = lps[len - 1];
    else lps[k++] = 0;
  }
  return lps;
}`,
  pseudocode: `
naive(text, pat): //@bf-begin
    για κάθε αρχή i από 0 έως n − m: //@bf-shift
        j ← 0
        όσο j < m:
            αν text[i + j] ≠ pat[j]: σταμάτα //@bf-miss
            j ← j + 1 //@bf-match
        αν j = m: επίστρεψε i //@bf-found
    επίστρεψε «δεν βρέθηκε» //@bf-none,bf-end

rabinKarp(text, pat): //@rk-begin
    hp ← hash(pat); hw ← hash(text[0 .. m)) //@rk-init
    για κάθε αρχή i από 0 έως n − m:
        αν hw ≠ hp: προχώρα χωρίς γράμματα //@rk-skip
        αλλιώς: πιθανό ταίριασμα //@rk-hit
            αν text[i .. i+m) = pat: //@rk-verify
                επίστρεψε i //@rk-found
        hw ← κύλισε(hw, βγαίνει text[i], μπαίνει text[i+m]) //@rk-roll
    επίστρεψε «δεν βρέθηκε» //@rk-none,rk-end

kmp(text, pat): //@kmp-begin
    lps ← πίνακας «ήδη γνωστών» του pat; i ← 0; j ← 0 //@kmp-start
    όσο i < n:
        αν text[i] = pat[j]: //@kmp-miss
            i ← i + 1; j ← j + 1 //@kmp-match
            αν j = m: επίστρεψε i − m //@kmp-found
        αλλιώς αν j > 0: j ← lps[j − 1]   (το i μένει) //@kmp-jump
        αλλιώς: i ← i + 1 //@kmp-shift
    επίστρεψε «δεν βρέθηκε» //@kmp-none,kmp-end`,
};

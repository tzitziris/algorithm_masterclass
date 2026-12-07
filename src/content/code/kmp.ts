import type { CodeSample } from "@/lib/code/types";

/**
 * KMP search and the fallback table. Markers: ks-* (search), lp-* (table).
 */
export const kmpCode: CodeSample = {
  java: `
// KMP: O(n + m), ο δείκτης i του κειμένου δεν γυρίζει ποτέ πίσω
static int kmp(String text, String pat) { //@ks-begin
    int n = text.length(), m = pat.length();
    if (m == 0) return 0;
    int[] lps = buildLps(pat);                  // μόνο από το μοτίβο //@ks-start
    for (int i = 0, j = 0; i < n; ) {           // j = πόσα έχουν ταιριάξει
        if (text.charAt(i) == pat.charAt(j)) {  // σύγκριση //@ks-miss
            i++; j++;                           // και οι δύο προχωρούν //@ks-match
            if (j == m) return i - m;           // βρέθηκε //@ks-found
        } else if (j > 0) {
            j = lps[j - 1];                     // πτώση: το i μένει //@ks-jump
        } else {
            i++;                                // τίποτα δεν ταίριαξε //@ks-shift
        }
    }
    return -1; //@ks-none
} //@ks-end

// lps[k] = μεγαλύτερο κομμάτι που είναι και αρχή και τέλος του p[0..k]
static int[] buildLps(String p) { //@lp-begin
    int m = p.length();
    int[] lps = new int[m];                     // lps[0] = 0
    int len = 0;                                // τρέχον κοινό κομμάτι //@lp-init
    for (int k = 1; k < m; ) {
        if (p.charAt(k) == p.charAt(len)) {     // σύγκριση //@lp-miss
            lps[k++] = ++len;                   // μεγαλώνει //@lp-match
        } else if (len > 0) {
            len = lps[len - 1];                 // πτώση: το k μένει //@lp-fall
        } else {
            lps[k++] = 0;                       // κανένα κοινό κομμάτι //@lp-zero
        }
    }
    return lps; //@lp-done
} //@lp-end`,
  python: `
# KMP: O(n + m)
def kmp(text, pat):  #@ks-begin
    if not pat:
        return 0
    lps = build_lps(pat)  # μόνο από το μοτίβο  #@ks-start
    i = j = 0
    while i < len(text):
        if text[i] == pat[j]:  # σύγκριση  #@ks-miss
            i += 1; j += 1  #@ks-match
            if j == len(pat):
                return i - j  #@ks-found
        elif j > 0:
            j = lps[j - 1]  # πτώση, το i μένει  #@ks-jump
        else:
            i += 1  #@ks-shift
    return -1  #@ks-none,ks-end

# lps[k] = μεγαλύτερο κομμάτι που είναι και αρχή και τέλος του p[:k+1]
def build_lps(p):  #@lp-begin
    lps = [0] * len(p)
    length, k = 0, 1  #@lp-init
    while k < len(p):
        if p[k] == p[length]:  # σύγκριση  #@lp-miss
            length += 1; lps[k] = length; k += 1  #@lp-match
        elif length > 0:
            length = lps[length - 1]  # πτώση  #@lp-fall
        else:
            lps[k] = 0; k += 1  #@lp-zero
    return lps  #@lp-done,lp-end`,
  typescript: `
// KMP: O(n + m)
function kmp(text: string, pat: string): number { //@ks-begin
  if (pat.length === 0) return 0;
  const lps = buildLps(pat);                  // μόνο από το μοτίβο //@ks-start
  for (let i = 0, j = 0; i < text.length; ) {
    if (text[i] === pat[j]) {                 // σύγκριση //@ks-miss
      i++; j++; //@ks-match
      if (j === pat.length) return i - j; //@ks-found
    } else if (j > 0) {
      j = lps[j - 1];                         // πτώση, το i μένει //@ks-jump
    } else {
      i++; //@ks-shift
    }
  }
  return -1; //@ks-none
} //@ks-end

function buildLps(p: string): number[] { //@lp-begin
  const lps = new Array<number>(p.length).fill(0);
  let len = 0; //@lp-init
  for (let k = 1; k < p.length; ) {
    if (p[k] === p[len]) {                    // σύγκριση //@lp-miss
      lps[k++] = ++len; //@lp-match
    } else if (len > 0) {
      len = lps[len - 1];                     // πτώση, το k μένει //@lp-fall
    } else {
      lps[k++] = 0; //@lp-zero
    }
  }
  return lps; //@lp-done
} //@lp-end`,
  pseudocode: `
kmp(text, pat): //@ks-begin
    lps ← buildLps(pat); i ← 0; j ← 0 //@ks-start
    όσο i < n:
        αν text[i] = pat[j]: //@ks-miss
            i ← i + 1; j ← j + 1 //@ks-match
            αν j = m: επίστρεψε i − m //@ks-found
        αλλιώς αν j > 0: j ← lps[j − 1]   (πτώση, το i μένει) //@ks-jump
        αλλιώς: i ← i + 1 //@ks-shift
    επίστρεψε «δεν βρέθηκε» //@ks-none,ks-end

buildLps(p): //@lp-begin
    lps[0] ← 0; len ← 0; k ← 1 //@lp-init
    όσο k < m:
        αν p[k] = p[len]: //@lp-miss
            len ← len + 1; lps[k] ← len; k ← k + 1 //@lp-match
        αλλιώς αν len > 0: len ← lps[len − 1]   (πτώση) //@lp-fall
        αλλιώς: lps[k] ← 0; k ← k + 1 //@lp-zero
    επίστρεψε lps //@lp-done,lp-end`,
};

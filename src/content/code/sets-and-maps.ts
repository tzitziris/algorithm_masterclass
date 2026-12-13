import type { CodeSample } from "@/lib/code/types";

/**
 * Sets and maps through their library interface. Markers: hs-* (contains),
 * dd-* (unique), cm-* (common), gt-* (get), ct-* (count), pr-* (pair with a
 * sum), gr-* (groups), or-* (iteration order), fl-* (nearest key).
 */
export const setsMapsCode: CodeSample = {
  java: `
boolean seen(Set<String> set, String key) { //@hs-begin
    if (set.contains(key)) //@hs-look
        return true; //@hs-yes
    return false; //@hs-no
} //@hs-end

List<String> unique(List<String> items) { //@dd-begin
    Set<String> seen = new HashSet<>();
    List<String> out = new ArrayList<>();
    for (String x : items) { //@dd-next
        if (seen.contains(x)) //@dd-look
            continue; //@dd-skip
        seen.add(x); out.add(x); //@dd-add
    }
    return out;   // ή: if (seen.add(x)) out.add(x)
} //@dd-end

List<String> common(Set<String> a, List<String> b) { //@cm-begin
    List<String> out = new ArrayList<>();
    for (String x : b) //@cm-next,cm-drop
        if (a.contains(x)) //@cm-look
            out.add(x); //@cm-take
    return out;
} //@cm-end

void print(Map<String, Integer> visits, String key) { //@gt-begin
    Integer v = visits.get(key); //@gt-look
    if (v != null) System.out.println(v); //@gt-hit
    else System.out.println("δεν υπάρχει"); //@gt-none
} //@gt-end

Map<String, Integer> count(List<String> items) { //@ct-begin
    Map<String, Integer> count = new HashMap<>();
    for (String x : items) //@ct-next
        if (count.containsKey(x)) //@ct-look
            count.put(x, count.get(x) + 1); //@ct-more
        else
            count.put(x, 1); //@ct-one
    return count;   // ή: count.merge(x, 1, Integer::sum)
} //@ct-end

int[] pair(int[] a, int target) { //@pr-begin
    Map<Integer, Integer> at = new HashMap<>();   // αριθμός → θέση
    for (int i = 0; i < a.length; i++) { //@pr-next
        Integer j = at.get(target - a[i]); //@pr-look
        if (j != null) return new int[] { j, i }; //@pr-hit
        at.put(a[i], i); //@pr-put
    }
    return null; //@pr-none
} //@pr-end

Map<String, List<String>> groups(List<String> words) { //@gr-begin
    Map<String, List<String>> groups = new HashMap<>();
    for (String w : words) {
        String key = sortLetters(w); //@gr-key
        if (!groups.containsKey(key)) //@gr-look
            groups.put(key, new ArrayList<>()); //@gr-new
        groups.get(key).add(w); //@gr-add
    }
    return groups;
} //@gr-end

void orders(List<String> keys) { //@or-begin
    Set<String> hash = new HashSet<>();
    Set<String> linked = new LinkedHashSet<>();
    Set<String> tree = new TreeSet<>();
    for (String k : keys) {   // αν υπάρχει ήδη: καμία αλλαγή //@or-same
        hash.add(k); //@or-hash
        linked.add(k); //@or-link
        tree.add(k); //@or-tree
    }
} //@or-end

// Έτοιμο: new TreeMap<>(tiers).floorKey(q)
Integer floor(int[] keys, int q) {   // keys: ταξινομημένα //@fl-begin
    int lo = 0, hi = keys.length - 1, best = -1; //@fl-init
    while (lo <= hi) {
        int mid = (lo + hi) / 2;
        if (keys[mid] <= q) { best = mid; lo = mid + 1; } //@fl-take
        else hi = mid - 1; //@fl-drop
    }
    return best < 0 ? null : keys[best]; //@fl-end
}`,
  python: `
def seen(s, key):  #@hs-begin
    if key in s:  #@hs-look
        return True  #@hs-yes
    return False  #@hs-no,hs-end

def unique(items):  #@dd-begin
    seen, out = set(), []
    for x in items:  #@dd-next
        if x in seen:  #@dd-look
            continue  #@dd-skip
        seen.add(x); out.append(x)  #@dd-add
    return out  # ή: list(dict.fromkeys(items))  #@dd-end

def common(a, b):  #@cm-begin
    out = []
    for x in b:  #@cm-next,cm-drop
        if x in a:  #@cm-look
            out.append(x)  #@cm-take
    return out  # ή, για δύο set: a & b  #@cm-end

def show(visits, key):  #@gt-begin
    v = visits.get(key)  #@gt-look
    if v is not None: print(v)  #@gt-hit
    else: print("δεν υπάρχει")  #@gt-none,gt-end

def count(items):  #@ct-begin
    count = {}
    for x in items:  #@ct-next
        if x in count:  #@ct-look
            count[x] += 1  #@ct-more
        else:
            count[x] = 1  #@ct-one
    return count  # ή: collections.Counter(items)  #@ct-end

def pair(a, target):  #@pr-begin
    at = {}  # αριθμός → θέση
    for i, x in enumerate(a):  #@pr-next
        j = at.get(target - x)  #@pr-look
        if j is not None: return j, i  #@pr-hit
        at[x] = i  #@pr-put
    return None  #@pr-none,pr-end

def groups(words):  #@gr-begin
    groups = {}
    for w in words:
        key = "".join(sorted(w))  #@gr-key
        if key not in groups:  #@gr-look
            groups[key] = []  #@gr-new
        groups[key].append(w)  #@gr-add
    return groups  #@gr-end

def orders(keys):  #@or-begin
    hashed, linked, tree = set(), {}, []
    for k in keys:
        if k in hashed: continue  #@or-same
        hashed.add(k)  #@or-hash
        linked[k] = True  # το dict κρατά τη σειρά εισαγωγής  #@or-link
        bisect.insort(tree, k)  # δεν υπάρχει έτοιμο ταξινομημένο set  #@or-tree,or-end

def floor(keys, q):  # keys: ταξινομημένα  #@fl-begin
    lo, hi, best = 0, len(keys) - 1, -1  #@fl-init
    while lo <= hi:
        mid = (lo + hi) // 2
        if keys[mid] <= q: best = mid; lo = mid + 1  #@fl-take
        else: hi = mid - 1  #@fl-drop
    return None if best < 0 else keys[best]  #@fl-end`,
  typescript: `
function seen(set: Set<string>, key: string): boolean { //@hs-begin
  if (set.has(key)) //@hs-look
    return true; //@hs-yes
  return false; //@hs-no
} //@hs-end

function unique(items: string[]): string[] { //@dd-begin
  const seen = new Set<string>();
  const out: string[] = [];
  for (const x of items) { //@dd-next
    if (seen.has(x)) //@dd-look
      continue; //@dd-skip
    seen.add(x); out.push(x); //@dd-add
  }
  return out;   // ή: [...new Set(items)]
} //@dd-end

function common(a: Set<string>, b: string[]): string[] { //@cm-begin
  const out: string[] = [];
  for (const x of b) //@cm-next,cm-drop
    if (a.has(x)) //@cm-look
      out.push(x); //@cm-take
  return out;
} //@cm-end

function show(visits: Map<string, number>, key: string): void { //@gt-begin
  const v = visits.get(key); //@gt-look
  if (v !== undefined) console.log(v); //@gt-hit
  else console.log("δεν υπάρχει"); //@gt-none
} //@gt-end

function count(items: string[]): Map<string, number> { //@ct-begin
  const count = new Map<string, number>();
  for (const x of items) //@ct-next
    if (count.has(x)) //@ct-look
      count.set(x, count.get(x)! + 1); //@ct-more
    else
      count.set(x, 1); //@ct-one
  return count;
} //@ct-end

function pair(a: number[], target: number): [number, number] | null { //@pr-begin
  const at = new Map<number, number>();   // αριθμός → θέση
  for (let i = 0; i < a.length; i++) { //@pr-next
    const j = at.get(target - a[i]); //@pr-look
    if (j !== undefined) return [j, i]; //@pr-hit
    at.set(a[i], i); //@pr-put
  }
  return null; //@pr-none
} //@pr-end

function groups(words: string[]): Map<string, string[]> { //@gr-begin
  const groups = new Map<string, string[]>();
  for (const w of words) {
    const key = [...w].sort().join(""); //@gr-key
    if (!groups.has(key)) //@gr-look
      groups.set(key, []); //@gr-new
    groups.get(key)!.push(w); //@gr-add
  }
  return groups;
} //@gr-end

function orders(keys: string[]): void { //@or-begin
  // Στο JavaScript κάθε Set κρατά τη σειρά εισαγωγής: δεν υπάρχει αντίστοιχο του HashSet //@or-hash
  const linked = new Set<string>();
  let tree: string[] = [];
  for (const k of keys) { //@or-same
    linked.add(k); //@or-link
    tree = [...linked].sort(); // ούτε έτοιμο ταξινομημένο set //@or-tree
  }
} //@or-end

function floor(keys: number[], q: number): number | null {   // keys: ταξινομημένα //@fl-begin
  let lo = 0, hi = keys.length - 1, best = -1; //@fl-init
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (keys[mid] <= q) { best = mid; lo = mid + 1; } //@fl-take
    else hi = mid - 1; //@fl-drop
  }
  return best < 0 ? null : keys[best]; //@fl-end
}`,
  pseudocode: `
υπάρχει(set, κλειδί): //@hs-begin
    άνοιξε τον κάδο του κλειδιού //@hs-look
    αν είναι εκεί: ναι //@hs-yes
    αλλιώς: όχι //@hs-no,hs-end

μοναδικά(στοιχεία): //@dd-begin
    είδα ← άδειο set
    για κάθε x: //@dd-next
        αν το είδα έχει το x: //@dd-look
            προσπέρασέ το //@dd-skip
        αλλιώς: βάλ' το στο είδα και στο αποτέλεσμα //@dd-add,dd-end

κοινά(Α, Β): //@cm-begin
    για κάθε x του Β: //@cm-next,cm-drop
        αν το set του Α έχει το x: //@cm-look
            βάλ' το στο αποτέλεσμα //@cm-take,cm-end

τιμή(map, κλειδί): //@gt-begin
    άνοιξε τον κάδο του κλειδιού //@gt-look
    αν είναι εκεί: επίστρεψε την τιμή δίπλα του //@gt-hit
    αλλιώς «δεν υπάρχει» //@gt-none,gt-end

μέτρησε(στοιχεία): //@ct-begin
    πλήθος ← άδειο map
    για κάθε x: //@ct-next
        αν το πλήθος έχει το x: //@ct-look
            πλήθος[x] ← πλήθος[x] + 1 //@ct-more
        αλλιώς: πλήθος[x] ← 1 //@ct-one,ct-end

ζευγάρι(a, στόχος): //@pr-begin
    θέση ← άδειο map
    για κάθε i: //@pr-next
        ψάξε το στόχος − a[i] στο θέση //@pr-look
        αν υπάρχει: βρέθηκε το ζευγάρι //@pr-hit
        θέση[a[i]] ← i //@pr-put
    δεν υπάρχει ζευγάρι //@pr-none,pr-end

ομάδες(λέξεις): //@gr-begin
    για κάθε λέξη w:
        κλειδί ← τα γράμματα της w στη σειρά //@gr-key
        αν δεν υπάρχει ομάδα με αυτό το κλειδί: //@gr-look
            φτιάξε άδεια ομάδα //@gr-new
        βάλε τη w στην ομάδα //@gr-add,gr-end

σειρές(κλειδιά): //@or-begin
    για κάθε k (αν υπάρχει ήδη, καμία αλλαγή): //@or-same
        hash set: στον κάδο του //@or-hash
        linked set: και στο τέλος της λίστας //@or-link
        tree set: στη θέση της ταξινόμησης //@or-tree,or-end

floor(ταξινομημένα κλειδιά, q): //@fl-begin
    υποψήφια ← όλα //@fl-init
    όσο υπάρχουν, δες το μεσαίο:
        αν μεσαίο ≤ q: κράτα το, συνέχισε δεξιά //@fl-take
        αλλιώς: συνέχισε αριστερά //@fl-drop
    επίστρεψε όποιο κράτησες τελευταίο //@fl-end`,
};

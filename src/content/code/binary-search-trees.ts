import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: rl-* (the rule), se-* (search), in-* (insert), io-* (in-order),
 * fl-* (floor), rg-* (range), nv-* (the check that is not enough), vb-* (the
 * check with limits), bd-* (build from an order of arrival).
 */
export const bstCode: CodeSample = {
  java: `
class Node { //@rl-begin
    int value;   // αριστερά μόνο μικρότερες, δεξιά μόνο μεγαλύτερες //@rl-rule
    Node left;   // όλο το υποδέντρο, όχι μόνο το παιδί
    Node right;
    Node(int value) { this.value = value; }
} //@rl-end

Node search(Node n, int x) { //@se-begin
    while (n != null) {
        if (x == n.value) return n; //@se-hit
        if (x < n.value) n = n.left; //@se-left
        else n = n.right; //@se-right
    }
    return null;                    // κενή θέση: δεν υπάρχει //@se-miss
} //@se-end

Node insert(Node n, int x) { //@in-begin
    if (n == null) return new Node(x); //@in-new
    if (x < n.value) n.left = insert(n.left, x); //@in-left
    else if (x > n.value) n.right = insert(n.right, x); //@in-right
    return n;                       // ίσο: υπάρχει ήδη //@in-same
} //@in-end

void inOrder(Node n, List<Integer> out) { //@io-begin
    if (n == null) return;
    inOrder(n.left, out);           // πρώτα τα μικρότερα
    out.add(n.value); //@io-add
    inOrder(n.right, out);          // μετά τα μεγαλύτερα
} //@io-done,io-end

// η μεγαλύτερη τιμή που δεν ξεπερνά το x
Node floor(Node n, int x) { //@fl-begin
    Node best = null;
    while (n != null) {
        if (n.value == x) return n; //@fl-hit
        if (n.value > x) n = n.left; //@fl-left
        else { best = n; n = n.right; } // υποψήφιος //@fl-keep
    }
    return best; //@fl-done
} //@fl-end

void range(Node n, int lo, int hi, List<Integer> out) { //@rg-begin
    if (n == null) return;
    if (n.value > lo) range(n.left, lo, hi, out); //@rg-left
    if (lo <= n.value && n.value <= hi) out.add(n.value); //@rg-add
    if (n.value < hi) range(n.right, lo, hi, out); //@rg-right
} //@rg-done,rg-end

// ΛΑΘΟΣ: κοιτάζει μόνο τα δύο παιδιά
boolean looksValid(Node n) { //@nv-begin
    if (n == null) return true;
    if (n.left != null && n.left.value >= n.value) return false; //@nv-left
    if (n.right != null && n.right.value <= n.value) return false; //@nv-right
    return looksValid(n.left) && looksValid(n.right); //@nv-next
} //@nv-end

// στη ρίζα: valid(root, Long.MIN_VALUE, Long.MAX_VALUE)
boolean valid(Node n, long lo, long hi) { //@vb-begin
    if (n == null) return true;
    if (n.value <= lo || n.value >= hi) return false; //@vb-out
    return valid(n.left, lo, n.value)      // πιο χαμηλό ταβάνι //@vb-in
        && valid(n.right, n.value, hi);    // πιο ψηλό πάτωμα
} //@vb-end

Node build(int[] values) { //@bd-begin
    Node root = null;
    for (int x : values) root = insert(root, x); //@bd-add
    return root;
} //@bd-end`,
  python: `
class Node:  #@rl-begin
    def __init__(self, value):
        self.value = value  # αριστερά μικρότερες, δεξιά μεγαλύτερες  #@rl-rule
        self.left = None    # όλο το υποδέντρο, όχι μόνο το παιδί
        self.right = None  #@rl-end

def search(n, x):  #@se-begin
    while n:
        if x == n.value: return n  #@se-hit
        if x < n.value: n = n.left  #@se-left
        else: n = n.right  #@se-right
    return None  # κενή θέση: δεν υπάρχει  #@se-miss,se-end

def insert(n, x):  #@in-begin
    if n is None: return Node(x)  #@in-new
    if x < n.value: n.left = insert(n.left, x)  #@in-left
    elif x > n.value: n.right = insert(n.right, x)  #@in-right
    return n  # ίσο: υπάρχει ήδη  #@in-same,in-end

def in_order(n, out):  #@io-begin
    if n is None: return
    in_order(n.left, out)   # πρώτα τα μικρότερα
    out.append(n.value)  #@io-add
    in_order(n.right, out)  # μετά τα μεγαλύτερα  #@io-done,io-end

# η μεγαλύτερη τιμή που δεν ξεπερνά το x
def floor(n, x):  #@fl-begin
    best = None
    while n:
        if n.value == x: return n  #@fl-hit
        if n.value > x: n = n.left  #@fl-left
        else: best, n = n, n.right  # υποψήφιος  #@fl-keep
    return best  #@fl-done,fl-end

def in_range(n, lo, hi, out):  #@rg-begin
    if n is None: return
    if n.value > lo: in_range(n.left, lo, hi, out)  #@rg-left
    if lo <= n.value <= hi: out.append(n.value)  #@rg-add
    if n.value < hi: in_range(n.right, lo, hi, out)  #@rg-right,rg-done,rg-end

# ΛΑΘΟΣ: κοιτάζει μόνο τα δύο παιδιά
def looks_valid(n):  #@nv-begin
    if n is None: return True
    if n.left and n.left.value >= n.value: return False  #@nv-left
    if n.right and n.right.value <= n.value: return False  #@nv-right
    return looks_valid(n.left) and looks_valid(n.right)  #@nv-next,nv-end

def valid(n, lo=float("-inf"), hi=float("inf")):  #@vb-begin
    if n is None: return True
    if not lo < n.value < hi: return False  #@vb-out
    return (valid(n.left, lo, n.value)  # πιο χαμηλό ταβάνι  #@vb-in
        and valid(n.right, n.value, hi))  # πιο ψηλό πάτωμα  #@vb-end

def build(values):  #@bd-begin
    root = None
    for x in values: root = insert(root, x)  #@bd-add
    return root  #@bd-end`,
  typescript: `
class Node { //@rl-begin
  left: Node | null = null;       // όλο το υποδέντρο, όχι μόνο το παιδί
  right: Node | null = null;
  constructor(public value: number) {} // αριστερά μικρότερες, δεξιά μεγαλύτερες //@rl-rule
} //@rl-end

function search(n: Node | null, x: number): Node | null { //@se-begin
  while (n) {
    if (x === n.value) return n; //@se-hit
    if (x < n.value) n = n.left; //@se-left
    else n = n.right; //@se-right
  }
  return null;                    // κενή θέση: δεν υπάρχει //@se-miss
} //@se-end

function insert(n: Node | null, x: number): Node { //@in-begin
  if (n === null) return new Node(x); //@in-new
  if (x < n.value) n.left = insert(n.left, x); //@in-left
  else if (x > n.value) n.right = insert(n.right, x); //@in-right
  return n;                       // ίσο: υπάρχει ήδη //@in-same
} //@in-end

function inOrder(n: Node | null, out: number[]): void { //@io-begin
  if (n === null) return;
  inOrder(n.left, out);           // πρώτα τα μικρότερα
  out.push(n.value); //@io-add
  inOrder(n.right, out);          // μετά τα μεγαλύτερα
} //@io-done,io-end

// η μεγαλύτερη τιμή που δεν ξεπερνά το x
function floor(n: Node | null, x: number): Node | null { //@fl-begin
  let best: Node | null = null;
  while (n) {
    if (n.value === x) return n; //@fl-hit
    if (n.value > x) n = n.left; //@fl-left
    else { best = n; n = n.right; } // υποψήφιος //@fl-keep
  }
  return best; //@fl-done
} //@fl-end

function range(n: Node | null, lo: number, hi: number, out: number[]): void { //@rg-begin
  if (n === null) return;
  if (n.value > lo) range(n.left, lo, hi, out); //@rg-left
  if (lo <= n.value && n.value <= hi) out.push(n.value); //@rg-add
  if (n.value < hi) range(n.right, lo, hi, out); //@rg-right
} //@rg-done,rg-end

// ΛΑΘΟΣ: κοιτάζει μόνο τα δύο παιδιά
function looksValid(n: Node | null): boolean { //@nv-begin
  if (n === null) return true;
  if (n.left && n.left.value >= n.value) return false; //@nv-left
  if (n.right && n.right.value <= n.value) return false; //@nv-right
  return looksValid(n.left) && looksValid(n.right); //@nv-next
} //@nv-end

function valid(n: Node | null, lo = -Infinity, hi = Infinity): boolean { //@vb-begin
  if (n === null) return true;
  if (n.value <= lo || n.value >= hi) return false; //@vb-out
  return valid(n.left, lo, n.value)  // πιο χαμηλό ταβάνι //@vb-in
      && valid(n.right, n.value, hi); // πιο ψηλό πάτωμα
} //@vb-end

function build(values: number[]): Node | null { //@bd-begin
  let root: Node | null = null;
  for (const x of values) root = insert(root, x); //@bd-add
  return root;
} //@bd-end`,
  pseudocode: `
κανόνας, σε κάθε κόμβο: //@rl-begin
    όλο το αριστερό υποδέντρο < τιμή < όλο το δεξί //@rl-rule,rl-end

αναζήτηση(κόμβος, x): //@se-begin
    όσο υπάρχει κόμβος:
        x = τιμή: βρέθηκε //@se-hit
        x < τιμή: πήγαινε αριστερά //@se-left
        x > τιμή: πήγαινε δεξιά //@se-right
    δεν υπάρχει //@se-miss,se-end

εισαγωγή(κόμβος, x): //@in-begin
    κενή θέση: βάλε εδώ νέο κόμβο με το x //@in-new
    x < τιμή: εισαγωγή στο αριστερό υποδέντρο //@in-left
    x > τιμή: εισαγωγή στο δεξί υποδέντρο //@in-right
    x = τιμή: υπάρχει ήδη, μην αλλάξεις τίποτα //@in-same,in-end

σε σειρά(κόμβος): //@io-begin
    όλο το αριστερό υποδέντρο
    γράψε την τιμή //@io-add
    όλο το δεξί υποδέντρο //@io-done,io-end

floor(κόμβος, x): //@fl-begin
    όσο υπάρχει κόμβος:
        τιμή = x: αυτή είναι η απάντηση //@fl-hit
        τιμή > x: πήγαινε αριστερά //@fl-left
        τιμή < x: κράτα την, πήγαινε δεξιά //@fl-keep
    επίστρεψε την τελευταία που κράτησες //@fl-done,fl-end

διάστημα(κόμβος, από, ως): //@rg-begin
    αν τιμή > από: διάστημα στο αριστερό υποδέντρο //@rg-left
    αν από ≤ τιμή ≤ ως: γράψε την τιμή //@rg-add
    αν τιμή < ως: διάστημα στο δεξί υποδέντρο //@rg-right,rg-done,rg-end

ΛΑΘΟΣ έλεγχος(κόμβος): //@nv-begin
    αριστερό παιδί ≥ τιμή: false //@nv-left
    δεξί παιδί ≤ τιμή: false //@nv-right
    αλλιώς έλεγξε τα δύο υποδέντρα //@nv-next,nv-end

έλεγχος(κόμβος, πάτωμα, ταβάνι): //@vb-begin
    τιμή έξω από το (πάτωμα, ταβάνι): false //@vb-out
    αριστερά με ταβάνι την τιμή, δεξιά με πάτωμα την τιμή //@vb-in,vb-end

χτίσιμο(τιμές): //@bd-begin
    για κάθε x, με τη σειρά που έρχεται: εισαγωγή(ρίζα, x) //@bd-add,bd-end`,
};

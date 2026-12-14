import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: an-* (ancestors), fc-* (first common, with a set), cl-* (climb
 * together), tp-* (from the root down), rc-* (one recursion), sf-* (the safe
 * version), bs-* (search tree).
 */
export const lcaCode: CodeSample = {
  java: `
// parent: κάθε κόμβος ξέρει και τον γονιό του (null στη ρίζα)
List<Node> ancestors(Node n) { //@an-begin
    List<Node> out = new ArrayList<>();
    for (; n != null; n = n.parent)
        out.add(n);                 // πρώτα ο ίδιος, τελευταία η ρίζα //@an-add
    return out;
} //@an-end

Node lcaWithSet(Node p, Node q) { //@fc-begin
    Set<Node> mine = new HashSet<>();
    for (Node n = p; n != null; n = n.parent)
        mine.add(n); //@fc-mark
    Node n = q;
    while (!mine.contains(n))
        n = n.parent;               // όχι κοινός, πιο πάνω //@fc-miss
    return n;                       // ο πρώτος κοινός //@fc-hit
} //@fc-end

Node lcaClimb(Node p, Node q) { //@cl-begin
    int dp = depth(p), dq = depth(q); //@cl-depth
    for (; dp > dq; dp--) p = p.parent; //@cl-liftp
    for (; dq > dp; dq--) q = q.parent; //@cl-liftq
    while (p != q) {
        p = p.parent; q = q.parent; // ίδιο βάθος, ίδιος ρυθμός //@cl-both
    }
    return p; //@cl-meet
} //@cl-end

// has(n, x): υπάρχει ο x στο υποδέντρο του n;
Node lcaDown(Node n, Node p, Node q) { //@tp-begin
    if (has(n.left, p) && has(n.left, q))
        return lcaDown(n.left, p, q); //@tp-left
    if (has(n.right, p) && has(n.right, q))
        return lcaDown(n.right, p, q); //@tp-right
    return n;                       // εδώ χωρίζουν //@tp-split
} //@tp-end

Node lca(Node n, Node p, Node q) { //@rc-begin
    if (n == null) return null;
    if (n == p || n == q) return n; //@rc-hit
    Node left = lca(n.left, p, q); //@rc-call
    Node right = lca(n.right, p, q);
    if (left != null && right != null) return n; //@rc-both
    return left != null ? left : right; //@rc-pass
} //@rc-end

int found;
Node lcaSafe(Node root, Node p, Node q) { //@sf-begin
    found = 0;
    Node answer = walk(root, p, q);
    return found == 2 ? answer : null; //@sf-done
}
Node walk(Node n, Node p, Node q) {
    if (n == null) return null;
    Node left = walk(n.left, p, q); // πάντα ως κάτω //@sf-call
    Node right = walk(n.right, p, q);
    if (n == p || n == q) { found++; return n; } //@sf-hit
    if (left != null && right != null) return n; //@sf-both
    return left != null ? left : right; //@sf-pass
} //@sf-end

Node lcaSearchTree(Node n, int p, int q) { //@bs-begin
    while (true) {
        if (p < n.value && q < n.value) n = n.left; //@bs-left
        else if (p > n.value && q > n.value) n = n.right; //@bs-right
        else return n; //@bs-split
    }
} //@bs-end`,
  python: `
# parent: κάθε κόμβος ξέρει και τον γονιό του (None στη ρίζα)
def ancestors(n):  #@an-begin
    out = []
    while n:
        out.append(n)  # πρώτα ο ίδιος, τελευταία η ρίζα  #@an-add
        n = n.parent
    return out  #@an-end

def lca_with_set(p, q):  #@fc-begin
    mine = set(ancestors(p))  #@fc-mark
    n = q
    while n not in mine:
        n = n.parent  # όχι κοινός, πιο πάνω  #@fc-miss
    return n  # ο πρώτος κοινός  #@fc-hit,fc-end

def lca_climb(p, q):  #@cl-begin
    dp, dq = depth(p), depth(q)  #@cl-depth
    while dp > dq: p, dp = p.parent, dp - 1  #@cl-liftp
    while dq > dp: q, dq = q.parent, dq - 1  #@cl-liftq
    while p is not q:
        p, q = p.parent, q.parent  # ίδιο βάθος, ίδιος ρυθμός  #@cl-both
    return p  #@cl-meet,cl-end

# has(n, x): υπάρχει ο x στο υποδέντρο του n;
def lca_down(n, p, q):  #@tp-begin
    if has(n.left, p) and has(n.left, q):
        return lca_down(n.left, p, q)  #@tp-left
    if has(n.right, p) and has(n.right, q):
        return lca_down(n.right, p, q)  #@tp-right
    return n  # εδώ χωρίζουν  #@tp-split,tp-end

def lca(n, p, q):  #@rc-begin
    if n is None: return None
    if n is p or n is q: return n  #@rc-hit
    left = lca(n.left, p, q)  #@rc-call
    right = lca(n.right, p, q)
    if left and right: return n  #@rc-both
    return left or right  #@rc-pass,rc-end

def lca_safe(root, p, q):  #@sf-begin
    found = 0
    def walk(n):
        nonlocal found
        if n is None: return None
        left, right = walk(n.left), walk(n.right)  # πάντα ως κάτω  #@sf-call
        if n is p or n is q:
            found += 1; return n  #@sf-hit
        if left and right: return n  #@sf-both
        return left or right  #@sf-pass
    answer = walk(root)
    return answer if found == 2 else None  #@sf-done,sf-end

def lca_search_tree(n, p, q):  #@bs-begin
    while True:
        if p < n.value and q < n.value: n = n.left  #@bs-left
        elif p > n.value and q > n.value: n = n.right  #@bs-right
        else: return n  #@bs-split,bs-end`,
  typescript: `
// parent: κάθε κόμβος ξέρει και τον γονιό του (null στη ρίζα)
function ancestors(start: Node): Node[] { //@an-begin
  const out: Node[] = [];
  for (let n: Node | null = start; n; n = n.parent)
    out.push(n);                  // πρώτα ο ίδιος, τελευταία η ρίζα //@an-add
  return out;
} //@an-end

function lcaWithSet(p: Node, q: Node): Node { //@fc-begin
  const mine = new Set(ancestors(p)); //@fc-mark
  let n = q;
  while (!mine.has(n))
    n = n.parent!;                // όχι κοινός, πιο πάνω //@fc-miss
  return n;                       // ο πρώτος κοινός //@fc-hit
} //@fc-end

function lcaClimb(p: Node, q: Node): Node { //@cl-begin
  let dp = depth(p), dq = depth(q); //@cl-depth
  for (; dp > dq; dp--) p = p.parent!; //@cl-liftp
  for (; dq > dp; dq--) q = q.parent!; //@cl-liftq
  while (p !== q) {
    p = p.parent!; q = q.parent!; // ίδιο βάθος, ίδιος ρυθμός //@cl-both
  }
  return p; //@cl-meet
} //@cl-end

// has(n, x): υπάρχει ο x στο υποδέντρο του n;
function lcaDown(n: Node, p: Node, q: Node): Node { //@tp-begin
  if (has(n.left, p) && has(n.left, q))
    return lcaDown(n.left!, p, q); //@tp-left
  if (has(n.right, p) && has(n.right, q))
    return lcaDown(n.right!, p, q); //@tp-right
  return n;                       // εδώ χωρίζουν //@tp-split
} //@tp-end

function lca(n: Node | null, p: Node, q: Node): Node | null { //@rc-begin
  if (n === null) return null;
  if (n === p || n === q) return n; //@rc-hit
  const left = lca(n.left, p, q); //@rc-call
  const right = lca(n.right, p, q);
  if (left && right) return n; //@rc-both
  return left ?? right; //@rc-pass
} //@rc-end

function lcaSafe(root: Node, p: Node, q: Node): Node | null { //@sf-begin
  let found = 0;
  const walk = (n: Node | null): Node | null => {
    if (n === null) return null;
    const left = walk(n.left);    // πάντα ως κάτω //@sf-call
    const right = walk(n.right);
    if (n === p || n === q) { found++; return n; } //@sf-hit
    if (left && right) return n; //@sf-both
    return left ?? right; //@sf-pass
  };
  const answer = walk(root);
  return found === 2 ? answer : null; //@sf-done
} //@sf-end

function lcaSearchTree(n: Node, p: number, q: number): Node { //@bs-begin
  while (true) {
    if (p < n.value && q < n.value) n = n.left!; //@bs-left
    else if (p > n.value && q > n.value) n = n.right!; //@bs-right
    else return n; //@bs-split
  }
} //@bs-end`,
  pseudocode: `
πρόγονοι(κόμβος): //@an-begin
    όσο υπάρχει κόμβος:
        γράψ' τον, πήγαινε στον γονιό του //@an-add,an-end

πρώτος κοινός(p, q): //@fc-begin
    βάλε όλους τους προγόνους του p σε σύνολο //@fc-mark
    ανέβα από τον q όσο δεν είσαι στο σύνολο //@fc-miss
    ο πρώτος που είναι μέσα είναι η απάντηση //@fc-hit,fc-end

ανέβα μαζί(p, q): //@cl-begin
    βρες το βάθος των δύο //@cl-depth
    όσο ο p είναι πιο βαθιά: p ← γονιός του p //@cl-liftp
    όσο ο q είναι πιο βαθιά: q ← γονιός του q //@cl-liftq
    όσο p ≠ q: ανέβασε και τους δύο //@cl-both
    επίστρεψε τον p //@cl-meet,cl-end

κατέβα(κόμβος, p, q): //@tp-begin
    και οι δύο αριστερά: κατέβα αριστερά //@tp-left
    και οι δύο δεξιά: κατέβα δεξιά //@tp-right
    αλλιώς χωρίζουν εδώ: επίστρεψε τον κόμβο //@tp-split,tp-end

lca(κόμβος, p, q): //@rc-begin
    null: επίστρεψε null
    είναι ο p ή ο q: επίστρεψε τον κόμβο //@rc-hit
    ρώτα το αριστερό και το δεξί παιδί //@rc-call
    απάντησαν και τα δύο: επίστρεψε τον κόμβο //@rc-both
    αλλιώς επίστρεψε όποια απάντηση υπάρχει //@rc-pass,rc-end

ασφαλές lca(ρίζα, p, q): //@sf-begin
    για κάθε κόμβο, από κάτω προς τα πάνω:
        ρώτα πρώτα και τα δύο παιδιά //@sf-call
        είναι ο p ή ο q: μέτρησέ τον, επίστρεψέ τον //@sf-hit
        απάντησαν και τα δύο: επίστρεψε τον κόμβο //@sf-both
        αλλιώς επίστρεψε όποια απάντηση υπάρχει //@sf-pass
    αν μέτρησες λιγότερους από 2: null //@sf-done,sf-end

lca σε δέντρο αναζήτησης(κόμβος, p, q): //@bs-begin
    και οι δύο μικρότεροι: πήγαινε αριστερά //@bs-left
    και οι δύο μεγαλύτεροι: πήγαινε δεξιά //@bs-right
    αλλιώς επίστρεψε τον κόμβο //@bs-split,bs-end`,
};

import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: bd-* (hang a child), lf-* (leaf), wk-* (walk by directions), sz-*
 * (size), ht-* (height), gw-* (grow a level), sh-* (shape), mh-* (least height).
 */
export const binaryTreesCode: CodeSample = {
  java: `
class Node {
    String value;
    Node left, right;        // null: δεν υπάρχει παιδί
    Node(String value) { this.value = value; }
}

void attach(Node parent, boolean left, Node child) { //@bd-begin
    if (parent == null) root = child; //@bd-root
    else if (left) parent.left = child; //@bd-left
    else parent.right = child; //@bd-right
} //@bd-end

boolean isLeaf(Node n) { //@lf-begin
    return n.left == null && n.right == null; //@lf-check
} //@lf-end

int walk(Node root, String directions) {     // π.χ. "ΑΔ" //@wk-begin
    Node at = root;
    int depth = 0; //@wk-start
    for (char c : directions.toCharArray()) {
        at = c == 'Α' ? at.left : at.right; depth++; //@wk-step
    }
    return depth; //@wk-end
}

int size(Node n) { //@sz-begin
    if (n == null) return 0; //@sz-null
    int left = size(n.left), right = size(n.right); //@sz-call
    return 1 + left + right; //@sz-done
} //@sz-end

int height(Node n) { //@ht-begin
    if (n == null) return -1; //@ht-null
    int left = height(n.left), right = height(n.right); //@ht-call
    return 1 + Math.max(left, right); //@ht-done
} //@ht-end

Node perfect(int height) { //@gw-begin
    Node root = new Node("•");
    List<Node> level = List.of(root); //@gw-root
    for (int d = 1; d <= height; d++) {
        List<Node> next = new ArrayList<>();
        for (Node n : level) {
            next.add(n.left = new Node("•")); next.add(n.right = new Node("•"));
        }
        level = next;        // διπλάσιοι από πριν //@gw-level
    }
    return root;
} //@gw-end

boolean isPerfect(Node root) { //@sh-begin
    return size(root) == (1 << (height(root) + 1)) - 1; //@sh-check
} //@sh-end

int minHeight(int n) {       // το χαμηλότερο δέντρο με n κόμβους //@mh-begin
    int h = -1;
    for (int room = 0; room < n; room = 2 * room + 1) h++; //@mh-loop
    return h;
} //@mh-end`,
  python: `
class Node:
    def __init__(self, value):
        self.value = value
        self.left = None  # None: δεν υπάρχει παιδί
        self.right = None

def attach(tree, parent, left, child):  #@bd-begin
    if parent is None: tree.root = child  #@bd-root
    elif left: parent.left = child  #@bd-left
    else: parent.right = child  #@bd-right,bd-end

def is_leaf(n):  #@lf-begin
    return n.left is None and n.right is None  #@lf-check,lf-end

def walk(root, directions):  # π.χ. "ΑΔ"  #@wk-begin
    at, depth = root, 0  #@wk-start
    for c in directions:
        at = at.left if c == "Α" else at.right; depth += 1  #@wk-step
    return depth  #@wk-end

def size(n):  #@sz-begin
    if n is None: return 0  #@sz-null
    left, right = size(n.left), size(n.right)  #@sz-call
    return 1 + left + right  #@sz-done,sz-end

def height(n):  #@ht-begin
    if n is None: return -1  #@ht-null
    left, right = height(n.left), height(n.right)  #@ht-call
    return 1 + max(left, right)  #@ht-done,ht-end

def perfect(height):  #@gw-begin
    root = Node("•")
    level = [root]  #@gw-root
    for _ in range(height):
        for n in level: n.left, n.right = Node("•"), Node("•")
        level = [c for n in level for c in (n.left, n.right)]  # διπλάσιοι  #@gw-level
    return root  #@gw-end

def is_perfect(root):  #@sh-begin
    return size(root) == 2 ** (height(root) + 1) - 1  #@sh-check,sh-end

def min_height(n):  # το χαμηλότερο δέντρο με n κόμβους  #@mh-begin
    h, room = -1, 0
    while room < n: h, room = h + 1, 2 * room + 1  #@mh-loop
    return h  #@mh-end`,
  typescript: `
class Node {
  left: Node | null = null;    // null: δεν υπάρχει παιδί
  right: Node | null = null;
  constructor(public value: string) {}
}

function attach(tree: Tree, parent: Node | null, left: boolean, child: Node): void { //@bd-begin
  if (parent === null) tree.root = child; //@bd-root
  else if (left) parent.left = child; //@bd-left
  else parent.right = child; //@bd-right
} //@bd-end

function isLeaf(n: Node): boolean { //@lf-begin
  return n.left === null && n.right === null; //@lf-check
} //@lf-end

function walk(root: Node, directions: string): number {   // π.χ. "ΑΔ" //@wk-begin
  let at = root, depth = 0; //@wk-start
  for (const c of directions) {
    at = (c === "Α" ? at.left : at.right)!; depth++; //@wk-step
  }
  return depth; //@wk-end
}

function size(n: Node | null): number { //@sz-begin
  if (n === null) return 0; //@sz-null
  const left = size(n.left), right = size(n.right); //@sz-call
  return 1 + left + right; //@sz-done
} //@sz-end

function height(n: Node | null): number { //@ht-begin
  if (n === null) return -1; //@ht-null
  const left = height(n.left), right = height(n.right); //@ht-call
  return 1 + Math.max(left, right); //@ht-done
} //@ht-end

function perfect(height: number): Node { //@gw-begin
  const root = new Node("•");
  let level = [root]; //@gw-root
  for (let d = 1; d <= height; d++)
    level = level.flatMap((n) => [(n.left = new Node("•")), (n.right = new Node("•"))]);   // διπλάσιοι //@gw-level
  return root;
} //@gw-end

function isPerfect(root: Node): boolean { //@sh-begin
  return size(root) === 2 ** (height(root) + 1) - 1; //@sh-check
} //@sh-end

function minHeight(n: number): number {   // το χαμηλότερο δέντρο με n κόμβους //@mh-begin
  let h = -1;
  for (let room = 0; room < n; room = 2 * room + 1) h++; //@mh-loop
  return h;
} //@mh-end`,
  pseudocode: `
κόμβος: τιμή, αριστερό, δεξί        // παιδί ή null

κρέμασε(γονιός, πλευρά, παιδί): //@bd-begin
    χωρίς γονιό: ρίζα ← παιδί //@bd-root
    αριστερά: γονιός.αριστερό ← παιδί //@bd-left
    δεξιά: γονιός.δεξί ← παιδί //@bd-right,bd-end

φύλλο(κόμβος): //@lf-begin
    και τα δύο παιδιά είναι null //@lf-check,lf-end

περπάτα(οδηγίες): //@wk-begin
    ξεκίνα από τη ρίζα, βάθος 0 //@wk-start
    για κάθε οδηγία: πήγαινε στο παιδί, βάθος + 1 //@wk-step
    επίστρεψε το βάθος //@wk-end

μέγεθος(κόμβος): //@sz-begin
    αν είναι null: 0 //@sz-null
    ρώτησε το αριστερό και το δεξί παιδί //@sz-call
    επίστρεψε 1 + αριστερά + δεξιά //@sz-done,sz-end

ύψος(κόμβος): //@ht-begin
    αν είναι null: −1 //@ht-null
    ρώτησε το αριστερό και το δεξί παιδί //@ht-call
    επίστρεψε 1 + το μεγαλύτερο από τα δύο //@ht-done,ht-end

γεμάτο(ύψος): //@gw-begin
    επίπεδο ← μόνο η ρίζα //@gw-root
    επανάλαβε: δώσε δύο παιδιά σε κάθε κόμβο του επιπέδου //@gw-level,gw-end

τέλειο(ρίζα): //@sh-begin
    μέγεθος = 2^(ύψος + 1) − 1 //@sh-check,sh-end

ελάχιστο_ύψος(n): //@mh-begin
    πρόσθετε επίπεδα μέχρι να χωρέσουν n κόμβοι //@mh-loop,mh-end`,
};

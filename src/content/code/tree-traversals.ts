import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: wa-* (the shared walk), pe-*, io-*, po-* (the three orders), lv-*
 * (queue), st-* (stack), ev-* (expression), rb-* (rebuild).
 */
export const traversalsCode: CodeSample = {
  java: `
void walk(Node n) { //@wa-begin
    if (n == null) return;
    first(n);          // 1ο πέρασμα: pre-order //@wa-1
    walk(n.left);
    second(n);         // 2ο πέρασμα: in-order //@wa-2
    walk(n.right);
    third(n);          // 3ο πέρασμα: post-order //@wa-3
} //@wa-end

void preorder(Node n, List<String> out) { //@pe-begin
    if (n == null) return;
    out.add(n.value); //@pe-visit
    preorder(n.left, out);
    preorder(n.right, out);
} //@pe-end

void inorder(Node n, List<String> out) { //@io-begin
    if (n == null) return;
    inorder(n.left, out); //@io-call
    out.add(n.value); //@io-visit
    inorder(n.right, out);
} //@io-end

void postorder(Node n, List<String> out) { //@po-begin
    if (n == null) return;
    postorder(n.left, out); //@po-call
    postorder(n.right, out);
    out.add(n.value); //@po-visit
} //@po-end

List<String> levelOrder(Node root) { //@lv-begin
    List<String> out = new ArrayList<>();
    Queue<Node> queue = new ArrayDeque<>();
    if (root != null) queue.add(root); //@lv-init
    while (!queue.isEmpty()) {
        Node n = queue.remove(); out.add(n.value);   // από μπροστά //@lv-take
        if (n.left != null) queue.add(n.left);       // στο τέλος //@lv-push
        if (n.right != null) queue.add(n.right);
    }
    return out;
} //@lv-end

List<String> preorderLoop(Node root) { //@st-begin
    List<String> out = new ArrayList<>();
    Deque<Node> stack = new ArrayDeque<>();
    if (root != null) stack.push(root); //@st-init
    while (!stack.isEmpty()) {
        Node n = stack.pop(); out.add(n.value);      // από την κορυφή //@st-take
        if (n.right != null) stack.push(n.right);    // πρώτα το δεξί //@st-push
        if (n.left != null) stack.push(n.left);
    }
    return out;
} //@st-end

int eval(Node n) { //@ev-begin
    if (n.left == null) return Integer.parseInt(n.value); //@ev-num
    int a = eval(n.left), b = eval(n.right);
    return apply(n.value, a, b);   // αφού υπολογιστούν τα παιδιά //@ev-op
} //@ev-end

// pos: τιμή → θέση στο in-order. next: επόμενη θέση στο pre-order
Node rebuild(String[] pre, int lo, int hi) { //@rb-begin
    if (lo > hi) return null;
    Node n = new Node(pre[next++]); //@rb-take
    int mid = pos.get(n.value);    // χωρίζει το in-order στα δύο //@rb-split
    n.left = rebuild(pre, lo, mid - 1);
    n.right = rebuild(pre, mid + 1, hi);
    return n;
} //@rb-end`,
  python: `
def walk(n):  #@wa-begin
    if n is None: return
    first(n)  # 1ο πέρασμα: pre-order  #@wa-1
    walk(n.left)
    second(n)  # 2ο πέρασμα: in-order  #@wa-2
    walk(n.right)
    third(n)  # 3ο πέρασμα: post-order  #@wa-3,wa-end

def preorder(n, out):  #@pe-begin
    if n is None: return
    out.append(n.value)  #@pe-visit
    preorder(n.left, out)
    preorder(n.right, out)  #@pe-end

def inorder(n, out):  #@io-begin
    if n is None: return
    inorder(n.left, out)  #@io-call
    out.append(n.value)  #@io-visit
    inorder(n.right, out)  #@io-end

def postorder(n, out):  #@po-begin
    if n is None: return
    postorder(n.left, out)  #@po-call
    postorder(n.right, out)
    out.append(n.value)  #@po-visit,po-end

def level_order(root):  #@lv-begin
    out = []
    queue = deque([root] if root else [])  #@lv-init
    while queue:
        n = queue.popleft(); out.append(n.value)  # από μπροστά  #@lv-take
        queue.extend(c for c in (n.left, n.right) if c)  # στο τέλος  #@lv-push
    return out  #@lv-end

def preorder_loop(root):  #@st-begin
    out = []
    stack = [root] if root else []  #@st-init
    while stack:
        n = stack.pop(); out.append(n.value)  # από την κορυφή  #@st-take
        stack.extend(c for c in (n.right, n.left) if c)  # πρώτα το δεξί  #@st-push
    return out  #@st-end

def evaluate(n):  #@ev-begin
    if n.left is None: return int(n.value)  #@ev-num
    a, b = evaluate(n.left), evaluate(n.right)
    return apply(n.value, a, b)  # αφού υπολογιστούν τα παιδιά  #@ev-op,ev-end

# pos: τιμή → θέση στο in-order. pre: iterator πάνω στο pre-order
def rebuild(pre, lo, hi):  #@rb-begin
    if lo > hi: return None
    n = Node(next(pre))  #@rb-take
    mid = pos[n.value]  # χωρίζει το in-order στα δύο  #@rb-split
    n.left = rebuild(pre, lo, mid - 1)
    n.right = rebuild(pre, mid + 1, hi)
    return n  #@rb-end`,
  typescript: `
function walk(n: Node | null): void { //@wa-begin
  if (n === null) return;
  first(n);          // 1ο πέρασμα: pre-order //@wa-1
  walk(n.left);
  second(n);         // 2ο πέρασμα: in-order //@wa-2
  walk(n.right);
  third(n);          // 3ο πέρασμα: post-order //@wa-3
} //@wa-end

function preorder(n: Node | null, out: string[]): void { //@pe-begin
  if (n === null) return;
  out.push(n.value); //@pe-visit
  preorder(n.left, out);
  preorder(n.right, out);
} //@pe-end

function inorder(n: Node | null, out: string[]): void { //@io-begin
  if (n === null) return;
  inorder(n.left, out); //@io-call
  out.push(n.value); //@io-visit
  inorder(n.right, out);
} //@io-end

function postorder(n: Node | null, out: string[]): void { //@po-begin
  if (n === null) return;
  postorder(n.left, out); //@po-call
  postorder(n.right, out);
  out.push(n.value); //@po-visit
} //@po-end

function levelOrder(root: Node | null): string[] { //@lv-begin
  const out: string[] = [];
  const queue: Node[] = root ? [root] : []; //@lv-init
  for (let head = 0; head < queue.length; head++) {
    const n = queue[head]; out.push(n.value);      // από μπροστά, χωρίς shift() //@lv-take
    if (n.left) queue.push(n.left);                // στο τέλος //@lv-push
    if (n.right) queue.push(n.right);
  }
  return out;
} //@lv-end

function preorderLoop(root: Node | null): string[] { //@st-begin
  const out: string[] = [];
  const stack: Node[] = root ? [root] : []; //@st-init
  while (stack.length) {
    const n = stack.pop()!; out.push(n.value);     // από την κορυφή //@st-take
    if (n.right) stack.push(n.right);              // πρώτα το δεξί //@st-push
    if (n.left) stack.push(n.left);
  }
  return out;
} //@st-end

function evaluate(n: Node): number { //@ev-begin
  if (n.left === null) return Number(n.value); //@ev-num
  const a = evaluate(n.left), b = evaluate(n.right!);
  return apply(n.value, a, b);   // αφού υπολογιστούν τα παιδιά //@ev-op
} //@ev-end

// pos: τιμή → θέση στο in-order. next: επόμενη θέση στο pre-order
function rebuild(pre: string[], lo: number, hi: number): Node | null { //@rb-begin
  if (lo > hi) return null;
  const n = new Node(pre[next++]); //@rb-take
  const mid = pos.get(n.value)!;   // χωρίζει το in-order στα δύο //@rb-split
  n.left = rebuild(pre, lo, mid - 1);
  n.right = rebuild(pre, mid + 1, hi);
  return n;
} //@rb-end`,
  pseudocode: `
περίπατος(κόμβος): //@wa-begin
    αν είναι null: τέλος
    1ο πέρασμα        // pre-order //@wa-1
    περίπατος(αριστερό)
    2ο πέρασμα        // in-order //@wa-2
    περίπατος(δεξί)
    3ο πέρασμα        // post-order //@wa-3,wa-end

pre-order(κόμβος): //@pe-begin
    γράψε τον κόμβο //@pe-visit
    αριστερό, μετά δεξί //@pe-end

in-order(κόμβος): //@io-begin
    αριστερό //@io-call
    γράψε τον κόμβο //@io-visit
    δεξί //@io-end

post-order(κόμβος): //@po-begin
    αριστερό, μετά δεξί //@po-call
    γράψε τον κόμβο //@po-visit,po-end

level-order(ρίζα): //@lv-begin
    βάλε τη ρίζα σε ουρά //@lv-init
    όσο η ουρά έχει κόμβους:
        βγάλε τον πρώτο, γράψ' τον //@lv-take
        βάλε τα παιδιά του στο τέλος //@lv-push,lv-end

pre-order με στοίβα(ρίζα): //@st-begin
    βάλε τη ρίζα σε στοίβα //@st-init
    όσο η στοίβα έχει κόμβους:
        βγάλε την κορυφή, γράψ' την //@st-take
        βάλε πρώτα το δεξί παιδί, μετά το αριστερό //@st-push,st-end

υπολόγισε(κόμβος): //@ev-begin
    φύλλο: επίστρεψε τον αριθμό //@ev-num
    υπολόγισε τα δύο παιδιά, εφάρμοσε την πράξη //@ev-op,ev-end

ξαναχτίσε(μέρος του in-order): //@rb-begin
    πάρε τον επόμενο του pre-order: είναι η ρίζα //@rb-take
    βρες τον στο in-order: ό,τι είναι αριστερά του πάει αριστερά //@rb-split
    ξαναχτίσε τα δύο μέρη //@rb-end`,
};

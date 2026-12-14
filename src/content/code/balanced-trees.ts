import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: hb-* (height and balance), rl-* and rr-* (rotations), in-* (insert),
 * rb-* (rebalance), dl-* (delete), cl-* (red-black rules), bd-* (build).
 */
export const balancedCode: CodeSample = {
  java: `
// κάθε κόμβος κρατά και το ύψος του: int height
int height(Node n) { //@hb-begin
    return n == null ? -1 : n.height;
}
int balance(Node n) {               // θετικό: ψηλότερη η δεξιά πλευρά
    return height(n.right) - height(n.left); //@hb-balance
}
void update(Node n) {
    n.height = 1 + Math.max(height(n.left), height(n.right));
} //@hb-end

Node rotateLeft(Node n) { //@rl-begin
    Node up = n.right; //@rl-up
    n.right = up.left;              // το μεσαίο υποδέντρο αλλάζει πλευρά //@rl-middle
    up.left = n; //@rl-down
    update(n); update(up);          // πρώτα ο χαμηλότερος
    return up;                      // αυτός παίρνει τη θέση
} //@rl-end

Node rotateRight(Node n) { //@rr-begin
    Node up = n.left; //@rr-up
    n.left = up.right; //@rr-middle
    up.right = n; //@rr-down
    update(n); update(up);
    return up;
} //@rr-end

Node rebalance(Node n) { //@rb-begin
    update(n);
    if (balance(n) > 1) {           // γέρνει δεξιά
        if (balance(n.right) < 0)
            n.right = rotateRight(n.right); //@rb-inright
        return rotateLeft(n); //@rb-left
    }
    if (balance(n) < -1) {          // γέρνει αριστερά
        if (balance(n.left) > 0)
            n.left = rotateLeft(n.left); //@rb-inleft
        return rotateRight(n); //@rb-right
    }
    return n;
} //@rb-end

Node insert(Node n, int x) { //@in-begin
    if (n == null) return new Node(x); //@in-new
    if (x < n.value) n.left = insert(n.left, x); //@in-left
    else if (x > n.value) n.right = insert(n.right, x); //@in-right
    else return n; //@in-same
    return rebalance(n);            // στην επιστροφή, σε κάθε κόμβο //@in-check
} //@in-end

Node delete(Node n, int x) { //@dl-begin
    if (n == null) return null; //@dl-none
    if (x < n.value) n.left = delete(n.left, x); //@dl-left
    else if (x > n.value) n.right = delete(n.right, x); //@dl-right
    else if (n.left == null || n.right == null)
        return n.left != null ? n.left : n.right; //@dl-one
    else {
        Node next = n.right;
        while (next.left != null) next = next.left;
        n.value = next.value; //@dl-two
        n.right = delete(n.right, next.value);
    }
    return rebalance(n);            // το μόνο που προστέθηκε //@dl-check
} //@dl-end

// red-black: μαύροι σε κάθε δρόμο προς τα κάτω, ή -1 αν χαλάει κανόνας
int blacks(Node n) { //@cl-begin
    if (n == null) return 0;
    if (n.red && (isRed(n.left) || isRed(n.right))) return -1; //@cl-red
    int l = blacks(n.left), r = blacks(n.right);
    if (l < 0 || l != r) return -1; //@cl-uneven
    return n.red ? l : l + 1; //@cl-ok
}
boolean validColors(Node root) {
    return !isRed(root) && blacks(root) >= 0; //@cl-root
} //@cl-end

Node build(int[] values) { //@bd-begin
    Node root = null;
    for (int x : values) root = insert(root, x); //@bd-add
    return root;
} //@bd-end`,
  python: `
# κάθε κόμβος κρατά και το ύψος του: n.height
def height(n):  #@hb-begin
    return -1 if n is None else n.height

def balance(n):  # θετικό: ψηλότερη η δεξιά πλευρά
    return height(n.right) - height(n.left)  #@hb-balance

def update(n):
    n.height = 1 + max(height(n.left), height(n.right))  #@hb-end

def rotate_left(n):  #@rl-begin
    up = n.right  #@rl-up
    n.right = up.left  # το μεσαίο υποδέντρο αλλάζει πλευρά  #@rl-middle
    up.left = n  #@rl-down
    update(n); update(up)  # πρώτα ο χαμηλότερος
    return up  # αυτός παίρνει τη θέση  #@rl-end

def rotate_right(n):  #@rr-begin
    up = n.left  #@rr-up
    n.left = up.right  #@rr-middle
    up.right = n  #@rr-down
    update(n); update(up)
    return up  #@rr-end

def rebalance(n):  #@rb-begin
    update(n)
    if balance(n) > 1:  # γέρνει δεξιά
        if balance(n.right) < 0:
            n.right = rotate_right(n.right)  #@rb-inright
        return rotate_left(n)  #@rb-left
    if balance(n) < -1:  # γέρνει αριστερά
        if balance(n.left) > 0:
            n.left = rotate_left(n.left)  #@rb-inleft
        return rotate_right(n)  #@rb-right
    return n  #@rb-end

def insert(n, x):  #@in-begin
    if n is None: return Node(x)  #@in-new
    if x < n.value: n.left = insert(n.left, x)  #@in-left
    elif x > n.value: n.right = insert(n.right, x)  #@in-right
    else: return n  #@in-same
    return rebalance(n)  # στην επιστροφή, σε κάθε κόμβο  #@in-check,in-end

def delete(n, x):  #@dl-begin
    if n is None: return None  #@dl-none
    if x < n.value: n.left = delete(n.left, x)  #@dl-left
    elif x > n.value: n.right = delete(n.right, x)  #@dl-right
    elif n.left is None or n.right is None:
        return n.left or n.right  #@dl-one
    else:
        next = n.right
        while next.left: next = next.left
        n.value = next.value  #@dl-two
        n.right = delete(n.right, next.value)
    return rebalance(n)  # το μόνο που προστέθηκε  #@dl-check,dl-end

# red-black: μαύροι σε κάθε δρόμο προς τα κάτω, ή -1 αν χαλάει κανόνας
def blacks(n):  #@cl-begin
    if n is None: return 0
    if n.red and (is_red(n.left) or is_red(n.right)): return -1  #@cl-red
    l, r = blacks(n.left), blacks(n.right)
    if l < 0 or l != r: return -1  #@cl-uneven
    return l if n.red else l + 1  #@cl-ok

def valid_colors(root):
    return not is_red(root) and blacks(root) >= 0  #@cl-root,cl-end

def build(values):  #@bd-begin
    root = None
    for x in values: root = insert(root, x)  #@bd-add
    return root  #@bd-end`,
  typescript: `
// κάθε κόμβος κρατά και το ύψος του: height: number
const height = (n: Node | null) => (n === null ? -1 : n.height); //@hb-begin
const balance = (n: Node) =>      // θετικό: ψηλότερη η δεξιά πλευρά
  height(n.right) - height(n.left); //@hb-balance
function update(n: Node): void {
  n.height = 1 + Math.max(height(n.left), height(n.right));
} //@hb-end

function rotateLeft(n: Node): Node { //@rl-begin
  const up = n.right!; //@rl-up
  n.right = up.left;              // το μεσαίο υποδέντρο αλλάζει πλευρά //@rl-middle
  up.left = n; //@rl-down
  update(n); update(up);          // πρώτα ο χαμηλότερος
  return up;                      // αυτός παίρνει τη θέση
} //@rl-end

function rotateRight(n: Node): Node { //@rr-begin
  const up = n.left!; //@rr-up
  n.left = up.right; //@rr-middle
  up.right = n; //@rr-down
  update(n); update(up);
  return up;
} //@rr-end

function rebalance(n: Node): Node { //@rb-begin
  update(n);
  if (balance(n) > 1) {           // γέρνει δεξιά
    if (balance(n.right!) < 0)
      n.right = rotateRight(n.right!); //@rb-inright
    return rotateLeft(n); //@rb-left
  }
  if (balance(n) < -1) {          // γέρνει αριστερά
    if (balance(n.left!) > 0)
      n.left = rotateLeft(n.left!); //@rb-inleft
    return rotateRight(n); //@rb-right
  }
  return n;
} //@rb-end

function insert(n: Node | null, x: number): Node { //@in-begin
  if (n === null) return new Node(x); //@in-new
  if (x < n.value) n.left = insert(n.left, x); //@in-left
  else if (x > n.value) n.right = insert(n.right, x); //@in-right
  else return n; //@in-same
  return rebalance(n);            // στην επιστροφή, σε κάθε κόμβο //@in-check
} //@in-end

function remove(n: Node | null, x: number): Node | null { //@dl-begin
  if (n === null) return null; //@dl-none
  if (x < n.value) n.left = remove(n.left, x); //@dl-left
  else if (x > n.value) n.right = remove(n.right, x); //@dl-right
  else if (n.left === null || n.right === null)
    return n.left ?? n.right; //@dl-one
  else {
    let next = n.right;
    while (next.left) next = next.left;
    n.value = next.value; //@dl-two
    n.right = remove(n.right, next.value);
  }
  return rebalance(n);            // το μόνο που προστέθηκε //@dl-check
} //@dl-end

// red-black: μαύροι σε κάθε δρόμο προς τα κάτω, ή -1 αν χαλάει κανόνας
function blacks(n: Node | null): number { //@cl-begin
  if (n === null) return 0;
  if (n.red && (isRed(n.left) || isRed(n.right))) return -1; //@cl-red
  const l = blacks(n.left), r = blacks(n.right);
  if (l < 0 || l !== r) return -1; //@cl-uneven
  return n.red ? l : l + 1; //@cl-ok
}
function validColors(root: Node | null): boolean {
  return !isRed(root) && blacks(root) >= 0; //@cl-root
} //@cl-end

function build(values: number[]): Node | null { //@bd-begin
  let root: Node | null = null;
  for (const x of values) root = insert(root, x); //@bd-add
  return root;
} //@bd-end`,
  pseudocode: `
διαφορά(κόμβος): //@hb-begin
    ύψος δεξιά − ύψος αριστερά, με ύψος −1 για το κενό //@hb-balance,hb-end

περιστροφή αριστερά(κόμβος): //@rl-begin
    πάνω ← δεξί παιδί //@rl-up
    δεξιά του κόμβου ← αριστερό παιδί του πάνω //@rl-middle
    αριστερά του πάνω ← κόμβος //@rl-down
    επίστρεψε τον πάνω //@rl-end

περιστροφή δεξιά(κόμβος): //@rr-begin
    πάνω ← αριστερό παιδί //@rr-up
    αριστερά του κόμβου ← δεξί παιδί του πάνω //@rr-middle
    δεξιά του πάνω ← κόμβος //@rr-down
    επίστρεψε τον πάνω //@rr-end

διόρθωση(κόμβος): //@rb-begin
    αν γέρνει δεξιά:
        αν το δεξί παιδί γέρνει αριστερά: γύρισέ το πρώτα δεξιά //@rb-inright
        περιστροφή αριστερά //@rb-left
    αν γέρνει αριστερά:
        αν το αριστερό παιδί γέρνει δεξιά: γύρισέ το πρώτα αριστερά //@rb-inleft
        περιστροφή δεξιά //@rb-right,rb-end

εισαγωγή(κόμβος, x): //@in-begin
    κενή θέση: νέος κόμβος //@in-new
    x < τιμή: εισαγωγή αριστερά //@in-left
    x > τιμή: εισαγωγή δεξιά //@in-right
    x = τιμή: υπάρχει ήδη //@in-same
    στην επιστροφή: διόρθωση(κόμβος) //@in-check,in-end

διαγραφή(κόμβος, x): //@dl-begin
    κενή θέση: δεν υπάρχει //@dl-none
    x < τιμή: διαγραφή αριστερά //@dl-left
    x > τιμή: διαγραφή δεξιά //@dl-right
    το πολύ ένα παιδί: ανεβαίνει εκείνο //@dl-one
    δύο παιδιά: πάρε την επόμενη τιμή, σβήσε τον κόμβο της //@dl-two
    στην επιστροφή: διόρθωση(κόμβος) //@dl-check,dl-end

κανόνες red-black, σε κάθε κόμβο: //@cl-begin
    κόκκινος με κόκκινο παιδί: λάθος //@cl-red
    άλλο πλήθος μαύρων αριστερά και δεξιά: λάθος //@cl-uneven
    αλλιώς ανάφερε πόσους μαύρους έχει κάθε δρόμος //@cl-ok
η ρίζα είναι μαύρη //@cl-root,cl-end

χτίσιμο(τιμές): //@bd-begin
    για κάθε x: ρίζα ← εισαγωγή(ρίζα, x) //@bd-add,bd-end`,
};

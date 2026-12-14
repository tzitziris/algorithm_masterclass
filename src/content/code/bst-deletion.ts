import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: ct-* (the cut that loses a subtree), cs-* (how many children),
 * de-* (delete, with the next value), pd-* (the same with the previous value),
 * rt-* (the caller and the root), lz-* (marks instead of removal).
 */
export const deletionCode: CodeSample = {
  java: `
// ΛΑΘΟΣ: χάνεται και ό,τι κρέμεται από τον n
void cut(Node parent, Node n) { //@ct-begin
    if (parent.left == n) parent.left = null; //@ct-left
    else parent.right = null; //@ct-right
} //@ct-end

int children(Node n) { //@cs-begin
    if (n.left == null && n.right == null) return 0; //@cs-none
    if (n.left == null || n.right == null) return 1; //@cs-one
    return 2; //@cs-two
} //@cs-end

Node delete(Node n, int x) { //@de-begin
    if (n == null) return null;     // δεν υπάρχει //@de-none
    if (x < n.value) n.left = delete(n.left, x); //@de-left
    else if (x > n.value) n.right = delete(n.right, x); //@de-right
    else if (n.left == null) return n.right; // φύλλο ή μόνο δεξί //@de-noleft
    else if (n.right == null) return n.left; // μόνο αριστερό //@de-noright
    else {                          // δύο παιδιά
        Node next = n.right; //@de-next
        while (next.left != null) next = next.left; //@de-min
        n.value = next.value; //@de-copy
        n.right = delete(n.right, next.value); //@de-again
    }
    return n;
} //@de-end

// δύο παιδιά, με την προηγούμενη τιμή
void replaceWithPrevious(Node n) { //@pd-begin
    Node prev = n.left; //@pd-prev
    while (prev.right != null) prev = prev.right; //@pd-max
    n.value = prev.value; //@pd-copy
    n.left = delete(n.left, prev.value); //@pd-again
} //@pd-end

Node root;
void removeWrong(int x) { //@rt-begin
    delete(root, x);                // ΛΑΘΟΣ: η νέα ρίζα χάνεται //@rt-lose
}
void remove(int x) {
    root = delete(root, x); //@rt-keep
} //@rt-end

// κάθε κόμβος έχει και πεδίο boolean deleted
void mark(int x) { //@lz-begin
    Node n = search(root, x); //@lz-find
    if (n != null) n.deleted = true; //@lz-mark
}
boolean contains(int x) {
    Node n = search(root, x); //@lz-search
    return n != null && !n.deleted; //@lz-check
} //@lz-end`,
  python: `
# ΛΑΘΟΣ: χάνεται και ό,τι κρέμεται από τον n
def cut(parent, n):  #@ct-begin
    if parent.left is n: parent.left = None  #@ct-left
    else: parent.right = None  #@ct-right,ct-end

def children(n):  #@cs-begin
    if not n.left and not n.right: return 0  #@cs-none
    if not n.left or not n.right: return 1  #@cs-one
    return 2  #@cs-two,cs-end

def delete(n, x):  #@de-begin
    if n is None: return None  # δεν υπάρχει  #@de-none
    if x < n.value: n.left = delete(n.left, x)  #@de-left
    elif x > n.value: n.right = delete(n.right, x)  #@de-right
    elif n.left is None: return n.right  # φύλλο ή μόνο δεξί  #@de-noleft
    elif n.right is None: return n.left  # μόνο αριστερό  #@de-noright
    else:  # δύο παιδιά
        next = n.right  #@de-next
        while next.left: next = next.left  #@de-min
        n.value = next.value  #@de-copy
        n.right = delete(n.right, next.value)  #@de-again
    return n  #@de-end

# δύο παιδιά, με την προηγούμενη τιμή
def replace_with_previous(n):  #@pd-begin
    prev = n.left  #@pd-prev
    while prev.right: prev = prev.right  #@pd-max
    n.value = prev.value  #@pd-copy
    n.left = delete(n.left, prev.value)  #@pd-again,pd-end

class SearchTree:
    root = None
    def remove_wrong(self, x):  #@rt-begin
        delete(self.root, x)  # ΛΑΘΟΣ: η νέα ρίζα χάνεται  #@rt-lose
    def remove(self, x):
        self.root = delete(self.root, x)  #@rt-keep,rt-end

# κάθε κόμβος έχει και πεδίο deleted
def mark(root, x):  #@lz-begin
    n = search(root, x)  #@lz-find
    if n: n.deleted = True  #@lz-mark

def contains(root, x):
    n = search(root, x)  #@lz-search
    return n is not None and not n.deleted  #@lz-check,lz-end`,
  typescript: `
// ΛΑΘΟΣ: χάνεται και ό,τι κρέμεται από τον n
function cut(parent: Node, n: Node): void { //@ct-begin
  if (parent.left === n) parent.left = null; //@ct-left
  else parent.right = null; //@ct-right
} //@ct-end

function children(n: Node): number { //@cs-begin
  if (!n.left && !n.right) return 0; //@cs-none
  if (!n.left || !n.right) return 1; //@cs-one
  return 2; //@cs-two
} //@cs-end

function remove(n: Node | null, x: number): Node | null { //@de-begin
  if (n === null) return null;    // δεν υπάρχει //@de-none
  if (x < n.value) n.left = remove(n.left, x); //@de-left
  else if (x > n.value) n.right = remove(n.right, x); //@de-right
  else if (n.left === null) return n.right; // φύλλο ή μόνο δεξί //@de-noleft
  else if (n.right === null) return n.left; // μόνο αριστερό //@de-noright
  else {                          // δύο παιδιά
    let next = n.right; //@de-next
    while (next.left) next = next.left; //@de-min
    n.value = next.value; //@de-copy
    n.right = remove(n.right, next.value); //@de-again
  }
  return n;
} //@de-end

// δύο παιδιά, με την προηγούμενη τιμή
function replaceWithPrevious(n: Node): void { //@pd-begin
  let prev = n.left!; //@pd-prev
  while (prev.right) prev = prev.right; //@pd-max
  n.value = prev.value; //@pd-copy
  n.left = remove(n.left, prev.value); //@pd-again
} //@pd-end

class SearchTree {
  root: Node | null = null;
  deleteWrong(x: number) { //@rt-begin
    remove(this.root, x);         // ΛΑΘΟΣ: η νέα ρίζα χάνεται //@rt-lose
  }
  delete(x: number) {
    this.root = remove(this.root, x); //@rt-keep
  } //@rt-end
}

// κάθε κόμβος έχει και πεδίο deleted: boolean
function mark(root: Node | null, x: number): void { //@lz-begin
  const n = search(root, x); //@lz-find
  if (n) n.deleted = true; //@lz-mark
}
function contains(root: Node | null, x: number): boolean {
  const n = search(root, x); //@lz-search
  return n !== null && !n.deleted; //@lz-check
} //@lz-end`,
  pseudocode: `
ΛΑΘΟΣ κόψιμο(γονιός, κόμβος): //@ct-begin
    ο κόμβος είναι αριστερά: αριστερός δείκτης ← null //@ct-left
    αλλιώς: δεξιός δείκτης ← null //@ct-right,ct-end

πόσα παιδιά έχει ο κόμβος; //@cs-begin
    κανένα: ξεκρέμασέ τον //@cs-none
    ένα: βάλε το παιδί στη θέση του //@cs-one
    δύο: βρες αντικαταστάτη //@cs-two,cs-end

διαγραφή(κόμβος, x): //@de-begin
    null: δεν υπάρχει //@de-none
    x < τιμή: διαγραφή από το αριστερό υποδέντρο //@de-left
    x > τιμή: διαγραφή από το δεξί υποδέντρο //@de-right
    δεν έχει αριστερό παιδί: επίστρεψε το δεξί //@de-noleft
    δεν έχει δεξί παιδί: επίστρεψε το αριστερό //@de-noright
    δύο παιδιά:
        επόμενος ← δεξί παιδί //@de-next
        όσο έχει αριστερό παιδί: πήγαινε εκεί //@de-min
        τιμή του κόμβου ← τιμή του επόμενου //@de-copy
        διαγραφή του επόμενου από το δεξί υποδέντρο //@de-again,de-end

με τον προηγούμενο(κόμβος): //@pd-begin
    προηγούμενος ← αριστερό παιδί //@pd-prev
    όσο έχει δεξί παιδί: πήγαινε εκεί //@pd-max
    τιμή του κόμβου ← τιμή του προηγούμενου //@pd-copy
    διαγραφή του προηγούμενου από το αριστερό υποδέντρο //@pd-again,pd-end

ποιος κρατά τη ρίζα: //@rt-begin
    ΛΑΘΟΣ: διαγραφή(ρίζα, x) //@rt-lose
    σωστό: ρίζα ← διαγραφή(ρίζα, x) //@rt-keep,rt-end

σημάδι(x): //@lz-begin
    βρες τον κόμβο του x //@lz-find
    σημείωσέ τον ως διαγραμμένο //@lz-mark
υπάρχει(x):
    βρες τον κόμβο του x //@lz-search
    υπάρχει, αν βρέθηκε και δεν είναι σημειωμένος //@lz-check,lz-end`,
};

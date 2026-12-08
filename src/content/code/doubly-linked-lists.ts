import type { CodeSample } from "@/lib/code/types";

/**
 * Doubly linked list. Markers: nd-* (node), wb-* (walk back), rm-* (remove),
 * pb-* (push back), po-* (pop back), ia-* (insert after).
 */
export const dlistCode: CodeSample = {
  java: `
// Ένας κόμβος: τιμή + αναφορά προς τα πίσω και προς τα μπρος
static final class Node { //@nd-begin
    int value;
    Node prev, next;                      // null στις άκρες
    Node(int value) { this.value = value; }
}

Node head, tail;                          // η λίστα θυμάται και τις δύο άκρες //@nd-end

// Διάσχιση ανάποδα: O(n)
void walkBack() { //@wb-begin
    Node cur = tail; //@wb-start
    while (cur != null) {
        visit(cur);
        cur = cur.prev;                   // ένα άλμα πίσω //@wb-hop
    }
} //@wb-done,wb-end

// Αφαίρεση ενός κόμβου που κρατάς: O(1)
void remove(Node node) { //@rm-begin
    if (node.prev != null) node.prev.next = node.next; //@rm-unlink-next
    else head = node.next;                // ήταν πρώτος //@rm-head
    if (node.next != null) node.next.prev = node.prev; //@rm-unlink-prev
    else tail = node.prev;                // ήταν τελευταίος //@rm-tail
} //@rm-end

// Προσθήκη στο τέλος: O(1)
void pushBack(int value) { //@pb-begin
    Node node = new Node(value); //@pb-create
    node.prev = tail; //@pb-set-prev
    if (tail == null) head = node;        // ήταν κενή //@pb-head
    else tail.next = node; //@pb-link
    tail = node; //@pb-tail
} //@pb-end

// Αφαίρεση από το τέλος: O(1)
int popBack() { //@po-begin
    Node old = tail;
    tail = old.prev; //@po-tail
    if (tail == null) head = null;        // έμεινε κενή //@po-head
    else tail.next = null; //@po-cut
    return old.value;
} //@po-end

// Εισαγωγή μετά από τον prev: O(1), τέσσερις εγγραφές
void insertAfter(Node prev, int value) { //@ia-begin
    Node node = new Node(value); //@ia-create
    node.prev = prev; //@ia-set-prev
    node.next = prev.next; //@ia-set-next
    if (prev.next != null) prev.next.prev = node; //@ia-fix-back
    else tail = node; //@ia-tail
    prev.next = node;                     // τελευταίο //@ia-fix-fwd
} //@ia-end`,
  python: `
class Node:  #@nd-begin
    def __init__(self, value):
        self.value = value
        self.prev = self.next = None  # None στις άκρες

head = tail = None  #@nd-end

def walk_back(tail):  #@wb-begin
    cur = tail  #@wb-start
    while cur:
        visit(cur)
        cur = cur.prev  # ένα άλμα πίσω  #@wb-hop
    # cur is None: τέλος  #@wb-done,wb-end

def remove(lst, node):  #@rm-begin
    if node.prev: node.prev.next = node.next  #@rm-unlink-next
    else: lst.head = node.next  #@rm-head
    if node.next: node.next.prev = node.prev  #@rm-unlink-prev
    else: lst.tail = node.prev  #@rm-tail,rm-end

def push_back(lst, value):  #@pb-begin
    node = Node(value)  #@pb-create
    node.prev = lst.tail  #@pb-set-prev
    if lst.tail is None: lst.head = node  #@pb-head
    else: lst.tail.next = node  #@pb-link
    lst.tail = node  #@pb-tail,pb-end

def pop_back(lst):  #@po-begin
    old = lst.tail
    lst.tail = old.prev  #@po-tail
    if lst.tail is None: lst.head = None  #@po-head
    else: lst.tail.next = None  #@po-cut
    return old.value  #@po-end

def insert_after(lst, prev, value):  #@ia-begin
    node = Node(value)  #@ia-create
    node.prev = prev  #@ia-set-prev
    node.next = prev.next  #@ia-set-next
    if prev.next: prev.next.prev = node  #@ia-fix-back
    else: lst.tail = node  #@ia-tail
    prev.next = node  # τελευταίο  #@ia-fix-fwd,ia-end`,
  typescript: `
class DNode { //@nd-begin
  prev: DNode | null = null;
  next: DNode | null = null;
  constructor(public value: number) {}
}

let head: DNode | null = null, tail: DNode | null = null; //@nd-end

function walkBack(): void { //@wb-begin
  let cur = tail; //@wb-start
  while (cur) {
    visit(cur);
    cur = cur.prev; //@wb-hop
  }
} //@wb-done,wb-end

function remove(node: DNode): void { //@rm-begin
  if (node.prev) node.prev.next = node.next; //@rm-unlink-next
  else head = node.next; //@rm-head
  if (node.next) node.next.prev = node.prev; //@rm-unlink-prev
  else tail = node.prev; //@rm-tail
} //@rm-end

function pushBack(value: number): void { //@pb-begin
  const node = new DNode(value); //@pb-create
  node.prev = tail; //@pb-set-prev
  if (!tail) head = node; //@pb-head
  else tail.next = node; //@pb-link
  tail = node; //@pb-tail
} //@pb-end

function popBack(): number { //@po-begin
  const old = tail!;
  tail = old.prev; //@po-tail
  if (!tail) head = null; //@po-head
  else tail.next = null; //@po-cut
  return old.value;
} //@po-end

function insertAfter(prev: DNode, value: number): void { //@ia-begin
  const node = new DNode(value); //@ia-create
  node.prev = prev; //@ia-set-prev
  node.next = prev.next; //@ia-set-next
  if (prev.next) prev.next.prev = node; //@ia-fix-back
  else tail = node; //@ia-tail
  prev.next = node; //@ia-fix-fwd
} //@ia-end`,
  pseudocode: `
κόμβος: //@nd-begin
    τιμή
    prev → ο προηγούμενος ή null
    next → ο επόμενος ή null
λίστα: head, tail //@nd-end

walk_back(): //@wb-begin
    cur ← tail //@wb-start
    όσο cur ≠ null:
        επισκέψου cur
        cur ← cur.prev //@wb-hop
    τέλος //@wb-done,wb-end

remove(node): //@rm-begin
    αν node.prev: node.prev.next ← node.next //@rm-unlink-next
    αλλιώς: head ← node.next //@rm-head
    αν node.next: node.next.prev ← node.prev //@rm-unlink-prev
    αλλιώς: tail ← node.prev //@rm-tail,rm-end

push_back(x): //@pb-begin
    node ← νέος κόμβος με x //@pb-create
    node.prev ← tail //@pb-set-prev
    αν tail = null: head ← node //@pb-head
    αλλιώς: tail.next ← node //@pb-link
    tail ← node //@pb-tail,pb-end

pop_back(): //@po-begin
    tail ← tail.prev //@po-tail
    αν tail = null: head ← null //@po-head
    αλλιώς: tail.next ← null //@po-cut,po-end

insert_after(prev, x): //@ia-begin
    node ← νέος κόμβος με x //@ia-create
    node.prev ← prev //@ia-set-prev
    node.next ← prev.next //@ia-set-next
    αν prev.next: prev.next.prev ← node //@ia-fix-back
    αλλιώς: tail ← node //@ia-tail
    prev.next ← node //@ia-fix-fwd,ia-end`,
};

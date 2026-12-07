import type { CodeSample } from "@/lib/code/types";

/**
 * Singly linked list. Markers: nd-* (node), gt-* (get), in-* (insert after),
 * dl-* (delete after), pf-* (push front).
 */
export const listCode: CodeSample = {
  java: `
// Ένας κόμβος: τιμή + αναφορά στον επόμενο
static final class Node { //@nd-begin
    int value;
    Node next;                            // null στον τελευταίο
    Node(int value) { this.value = value; }
} //@nd-end

Node head;                                // η λίστα θυμάται μόνο αυτό

// Το k-οστό στοιχείο: O(n)
Node get(int k) { //@gt-begin
    Node cur = head; //@gt-start
    for (int i = 0; i < k; i++)
        cur = cur.next;                   // ένα άλμα //@gt-hop
    return cur; //@gt-done
} //@gt-end

// Εισαγωγή μετά από τον prev: O(1)
void insertAfter(Node prev, int value) { //@in-begin
    Node node = new Node(value);          // κάπου στη heap //@in-create
    node.next = prev.next;                // ΠΡΩΤΑ: δείξε μπροστά //@in-link-next
    prev.next = node;                     // ΜΕΤΑ: ξανασύνδεσε //@in-link-prev
} //@in-end

// Διαγραφή του κόμβου μετά τον prev: O(1)
void deleteAfter(Node prev) { //@dl-begin
    if (prev.next != null)
        prev.next = prev.next.next;       // παράκαμψη //@dl-bypass
} //@dl-end

// Εισαγωγή στην αρχή: O(1)
void pushFront(int value) { //@pf-begin
    Node node = new Node(value); //@pf-create
    node.next = head; //@pf-link-next
    head = node; //@pf-head
} //@pf-end`,
  python: `
class Node:  #@nd-begin
    def __init__(self, value):
        self.value = value
        self.next = None  # None στον τελευταίο  #@nd-end

def get(head, k):  #@gt-begin
    cur = head  #@gt-start
    for _ in range(k):
        cur = cur.next  # ένα άλμα  #@gt-hop
    return cur  #@gt-done,gt-end

def insert_after(prev, value):  #@in-begin
    node = Node(value)  #@in-create
    node.next = prev.next  # πρώτα: δείξε μπροστά  #@in-link-next
    prev.next = node  # μετά: ξανασύνδεσε  #@in-link-prev,in-end

def delete_after(prev):  #@dl-begin
    if prev.next:
        prev.next = prev.next.next  # παράκαμψη  #@dl-bypass,dl-end

def push_front(head, value):  #@pf-begin
    node = Node(value)  #@pf-create
    node.next = head  #@pf-link-next
    return node  # το νέο head  #@pf-head,pf-end`,
  typescript: `
class ListNode { //@nd-begin
  next: ListNode | null = null;
  constructor(public value: number) {}
} //@nd-end

function get(head: ListNode, k: number): ListNode { //@gt-begin
  let cur = head; //@gt-start
  for (let i = 0; i < k; i++)
    cur = cur.next!; //@gt-hop
  return cur; //@gt-done
} //@gt-end

function insertAfter(prev: ListNode, value: number): void { //@in-begin
  const node = new ListNode(value); //@in-create
  node.next = prev.next; //@in-link-next
  prev.next = node; //@in-link-prev
} //@in-end

function deleteAfter(prev: ListNode): void { //@dl-begin
  if (prev.next) prev.next = prev.next.next; //@dl-bypass
} //@dl-end

function pushFront(head: ListNode | null, value: number): ListNode { //@pf-begin
  const node = new ListNode(value); //@pf-create
  node.next = head; //@pf-link-next
  return node; //@pf-head
} //@pf-end`,
  pseudocode: `
κόμβος: //@nd-begin
    τιμή
    next → ο επόμενος κόμβος ή null //@nd-end

get(head, k): //@gt-begin
    cur ← head //@gt-start
    επανέλαβε k φορές: cur ← cur.next //@gt-hop
    επίστρεψε cur //@gt-done,gt-end

insert_after(prev, τιμή): //@in-begin
    node ← νέος κόμβος με την τιμή //@in-create
    node.next ← prev.next //@in-link-next
    prev.next ← node //@in-link-prev,in-end

delete_after(prev): //@dl-begin
    prev.next ← prev.next.next //@dl-bypass,dl-end

push_front(τιμή): //@pf-begin
    node ← νέος κόμβος //@pf-create
    node.next ← head //@pf-link-next
    head ← node //@pf-head,pf-end`,
};

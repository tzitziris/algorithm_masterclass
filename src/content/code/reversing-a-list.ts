import type { CodeSample } from "@/lib/code/types";

/**
 * Reversing a singly linked list. Markers: rv-* (reverse), rb-* (the bug:
 * next not saved), rr-* (reverse positions l..r).
 */
export const reverseCode: CodeSample = {
  java: `
// Αντιστροφή επί τόπου: O(n) χρόνος, O(1) μνήμη
Node reverse(Node head) { //@rv-begin
    Node prev = null, cur = head; //@rv-init
    while (cur != null) {
        Node next = cur.next;     // 1. κράτα τη συνέχεια //@rv-save
        cur.next = prev;          // 2. γύρνα τον δείκτη //@rv-turn
        prev = cur;               // 3. ένα βήμα μπροστά
        cur = next; //@rv-advance
    }
    return prev;                  // το νέο head //@rv-head
} //@rv-end

// ✗ Λάθος: χωρίς next
Node reverseBroken(Node head) { //@rb-begin
    Node prev = null, cur = head; //@rb-init
    while (cur != null) {
        cur.next = prev;          // ο μόνος δρόμος προς τη συνέχεια χάθηκε //@rb-turn
        prev = cur;
        cur = cur.next;           // = το παλιό prev, όχι ο επόμενος //@rb-advance
    }
    return prev; //@rb-head
} //@rb-end

// Αντιστροφή των θέσεων l..r (από 0)
Node reverseBetween(Node head, int l, int r) { //@rr-begin
    Node before = null, cur = head;
    for (int i = 0; i < l; i++) { before = cur; cur = cur.next; }
    Node after = cur;
    for (int i = l; i <= r; i++) after = after.next; //@rr-find
    Node prev = after;            // το κομμάτι μένει δεμένο με τη συνέχεια
    for (int i = l; i <= r; i++) {
        Node next = cur.next; //@rr-save
        cur.next = prev; //@rr-turn
        prev = cur;
        cur = next; //@rr-advance
    }
    if (before == null) head = prev;
    else before.next = prev; //@rr-link
    return head;
} //@rr-end`,
  python: `
def reverse(head):  #@rv-begin
    prev, cur = None, head  #@rv-init
    while cur:
        nxt = cur.next      # 1. κράτα τη συνέχεια  #@rv-save
        cur.next = prev     # 2. γύρνα τον δείκτη  #@rv-turn
        prev = cur          # 3. ένα βήμα μπροστά
        cur = nxt  #@rv-advance
    return prev             # το νέο head  #@rv-head,rv-end

def reverse_broken(head):  #@rb-begin
    prev, cur = None, head  #@rb-init
    while cur:
        cur.next = prev     # η συνέχεια χάθηκε  #@rb-turn
        prev = cur
        cur = cur.next      # = το παλιό prev  #@rb-advance
    return prev  #@rb-head,rb-end

def reverse_between(head, l, r):  #@rr-begin
    before, cur = None, head
    for _ in range(l):
        before, cur = cur, cur.next
    after = cur
    for _ in range(l, r + 1):
        after = after.next  #@rr-find
    prev = after
    for _ in range(l, r + 1):
        nxt = cur.next  #@rr-save
        cur.next = prev  #@rr-turn
        prev, cur = cur, nxt  #@rr-advance
    if before is None:
        head = prev
    else:
        before.next = prev  #@rr-link
    return head  #@rr-end`,
  typescript: `
function reverse(head: ListNode | null): ListNode | null { //@rv-begin
  let prev: ListNode | null = null, cur = head; //@rv-init
  while (cur) {
    const next = cur.next;     // 1. κράτα τη συνέχεια //@rv-save
    cur.next = prev;           // 2. γύρνα τον δείκτη //@rv-turn
    prev = cur;                // 3. ένα βήμα μπροστά
    cur = next; //@rv-advance
  }
  return prev;                 // το νέο head //@rv-head
} //@rv-end

function reverseBroken(head: ListNode | null): ListNode | null { //@rb-begin
  let prev: ListNode | null = null, cur = head; //@rb-init
  while (cur) {
    cur.next = prev;           // η συνέχεια χάθηκε //@rb-turn
    prev = cur;
    cur = cur.next;            // = το παλιό prev //@rb-advance
  }
  return prev; //@rb-head
} //@rb-end

function reverseBetween(head: ListNode, l: number, r: number): ListNode { //@rr-begin
  let before: ListNode | null = null, cur: ListNode | null = head;
  for (let i = 0; i < l; i++) { before = cur; cur = cur!.next; }
  let after = cur;
  for (let i = l; i <= r; i++) after = after!.next; //@rr-find
  let prev = after;
  for (let i = l; i <= r; i++) {
    const next: ListNode | null = cur!.next; //@rr-save
    cur!.next = prev; //@rr-turn
    prev = cur;
    cur = next; //@rr-advance
  }
  if (before === null) head = prev!;
  else before.next = prev; //@rr-link
  return head;
} //@rr-end`,
  pseudocode: `
reverse(head): //@rv-begin
    prev ← null; cur ← head //@rv-init
    όσο cur ≠ null:
        next ← cur.next        // κράτα τη συνέχεια //@rv-save
        cur.next ← prev        // γύρνα τον δείκτη //@rv-turn
        prev ← cur             // ένα βήμα μπροστά
        cur ← next //@rv-advance
    επίστρεψε prev             // το νέο head //@rv-head,rv-end

reverse_broken(head):          // ✗ χωρίς next //@rb-begin
    prev ← null; cur ← head //@rb-init
    όσο cur ≠ null:
        cur.next ← prev        // η συνέχεια χάθηκε //@rb-turn
        prev ← cur
        cur ← cur.next         // = το παλιό prev //@rb-advance
    επίστρεψε prev //@rb-head,rb-end

reverse_between(head, l, r): //@rr-begin
    before ← ο κόμβος πριν από το l (ή null)
    after ← ο κόμβος μετά το r (ή null) //@rr-find
    prev ← after; cur ← ο κόμβος l
    επανάλαβε r − l + 1 φορές:
        next ← cur.next //@rr-save
        cur.next ← prev //@rr-turn
        prev ← cur; cur ← next //@rr-advance
    αν before = null: head ← prev
    αλλιώς: before.next ← prev //@rr-link
    επίστρεψε head //@rr-end`,
};

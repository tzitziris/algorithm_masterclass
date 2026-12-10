import type { CodeSample } from "@/lib/code/types";

/** Merging two sorted linked lists with a dummy node. Markers: mg-*. */
export const mergeCode: CodeSample = {
  java: `
// Συγχώνευση δύο ταξινομημένων λιστών: O(n + m) χρόνος, O(1) μνήμη
Node merge(Node a, Node b) { //@mg-begin
    Node dummy = new Node(0);             // ψεύτικος κόμβος πριν από το αποτέλεσμα
    Node tail = dummy; //@mg-init
    while (a != null && b != null) {
        if (a.value <= b.value) {         // ≤: στην ισοπαλία πρώτα η A (σταθερή) //@mg-compare
            tail.next = a;
            a = a.next; //@mg-take-a
        } else {
            tail.next = b;
            b = b.next; //@mg-take-b
        }
        tail = tail.next; //@mg-advance
    }
    tail.next = (a != null) ? a : b;      // ό,τι έμεινε, ήδη δεμένο //@mg-rest
    return dummy.next; //@mg-done
} //@mg-end`,
  python: `
def merge(a, b):  #@mg-begin
    dummy = Node(0)           # ψεύτικος κόμβος πριν από το αποτέλεσμα
    tail = dummy  #@mg-init
    while a and b:
        if a.value <= b.value:  # ≤: στην ισοπαλία πρώτα η A  #@mg-compare
            tail.next = a
            a = a.next  #@mg-take-a
        else:
            tail.next = b
            b = b.next  #@mg-take-b
        tail = tail.next  #@mg-advance
    tail.next = a if a else b  # ό,τι έμεινε, ήδη δεμένο  #@mg-rest
    return dummy.next  #@mg-done,mg-end`,
  typescript: `
function merge(a: ListNode | null, b: ListNode | null): ListNode | null { //@mg-begin
  const dummy = new ListNode(0);      // ψεύτικος κόμβος πριν από το αποτέλεσμα
  let tail = dummy; //@mg-init
  while (a && b) {
    if (a.value <= b.value) {         // ≤: στην ισοπαλία πρώτα η A //@mg-compare
      tail.next = a;
      a = a.next; //@mg-take-a
    } else {
      tail.next = b;
      b = b.next; //@mg-take-b
    }
    tail = tail.next; //@mg-advance
  }
  tail.next = a ?? b;                 // ό,τι έμεινε, ήδη δεμένο //@mg-rest
  return dummy.next; //@mg-done
} //@mg-end`,
  pseudocode: `
merge(a, b): //@mg-begin
    dummy ← νέος κόμβος;  tail ← dummy //@mg-init
    όσο a ≠ null και b ≠ null:
        αν a.τιμή ≤ b.τιμή: //@mg-compare
            tail.next ← a;  a ← a.next //@mg-take-a
        αλλιώς:
            tail.next ← b;  b ← b.next //@mg-take-b
        tail ← tail.next //@mg-advance
    tail.next ← όποια λίστα δεν είναι null //@mg-rest
    επίστρεψε dummy.next //@mg-done,mg-end`,
};

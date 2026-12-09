import type { CodeSample } from "@/lib/code/types";

/**
 * Fast & slow pointers. Markers: md-* (middle), cy-* (has a loop),
 * en-* (where the loop starts).
 */
export const fastSlowCode: CodeSample = {
  java: `
// Μέσο λίστας σε ένα πέρασμα: O(n) χρόνος, O(1) μνήμη
Node middle(Node head) { //@md-begin
    Node slow = head, fast = head; //@md-start
    while (fast != null && fast.next != null) {
        slow = slow.next;                 // ένα άλμα
        fast = fast.next.next;            // δύο άλματα //@md-hop
    }
    return slow;                          // ζυγό πλήθος: ο δεύτερος μεσαίος //@md-done
} //@md-end

// Έχει κύκλο; (Floyd): O(n) χρόνος, O(1) μνήμη
boolean hasCycle(Node head) { //@cy-begin
    Node slow = head, fast = head; //@cy-start
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next; //@cy-hop
        if (slow == fast) return true;    // συναντήθηκαν //@cy-meet
    }
    return false;                         // ο fast βρήκε το τέλος //@cy-none
} //@cy-end

// Πού αρχίζει ο κύκλος (meet = ο κόμβος της συνάντησης)
Node cycleStart(Node head, Node meet) { //@en-begin
    Node slow = head, fast = meet; //@en-reset
    while (slow != fast) {
        slow = slow.next;                 // τώρα και οι δύο
        fast = fast.next;                 // ένα άλμα //@en-hop
    }
    return slow;                          // η αρχή του κύκλου //@en-found
} //@en-end`,
  python: `
def middle(head):  #@md-begin
    slow = fast = head  #@md-start
    while fast and fast.next:
        slow = slow.next          # ένα άλμα
        fast = fast.next.next     # δύο άλματα  #@md-hop
    return slow  # ζυγό πλήθος: ο δεύτερος μεσαίος  #@md-done,md-end

def has_cycle(head):  #@cy-begin
    slow = fast = head  #@cy-start
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next  #@cy-hop
        if slow is fast:
            return True  # συναντήθηκαν  #@cy-meet
    return False  # ο fast βρήκε το τέλος  #@cy-none,cy-end

def cycle_start(head, meet):  #@en-begin
    slow, fast = head, meet  #@en-reset
    while slow is not fast:
        slow = slow.next
        fast = fast.next  # και οι δύο ένα άλμα  #@en-hop
    return slow  # η αρχή του κύκλου  #@en-found,en-end`,
  typescript: `
function middle(head: ListNode): ListNode { //@md-begin
  let slow = head, fast: ListNode | null = head; //@md-start
  while (fast && fast.next) {
    slow = slow.next!;               // ένα άλμα
    fast = fast.next.next;           // δύο άλματα //@md-hop
  }
  return slow;                       // ζυγό πλήθος: ο δεύτερος μεσαίος //@md-done
} //@md-end

function hasCycle(head: ListNode | null): boolean { //@cy-begin
  let slow = head, fast = head; //@cy-start
  while (fast && fast.next) {
    slow = slow!.next;
    fast = fast.next.next; //@cy-hop
    if (slow === fast) return true;  // συναντήθηκαν //@cy-meet
  }
  return false;                      // ο fast βρήκε το τέλος //@cy-none
} //@cy-end

function cycleStart(head: ListNode, meet: ListNode): ListNode { //@en-begin
  let slow = head, fast = meet; //@en-reset
  while (slow !== fast) {
    slow = slow.next!;
    fast = fast.next!;               // και οι δύο ένα άλμα //@en-hop
  }
  return slow;                       // η αρχή του κύκλου //@en-found
} //@en-end`,
  pseudocode: `
middle(head): //@md-begin
    slow ← head; fast ← head //@md-start
    όσο fast ≠ null και fast.next ≠ null:
        slow ← slow.next          // ένα άλμα
        fast ← fast.next.next     // δύο άλματα //@md-hop
    επίστρεψε slow //@md-done,md-end

has_cycle(head): //@cy-begin
    slow ← head; fast ← head //@cy-start
    όσο fast ≠ null και fast.next ≠ null:
        slow ← slow.next
        fast ← fast.next.next //@cy-hop
        αν slow = fast: επίστρεψε ναι //@cy-meet
    επίστρεψε όχι                 // ο fast βρήκε το τέλος //@cy-none,cy-end

cycle_start(head, meet): //@en-begin
    slow ← head; fast ← meet //@en-reset
    όσο slow ≠ fast:
        slow ← slow.next
        fast ← fast.next          // και οι δύο ένα άλμα //@en-hop
    επίστρεψε slow                // η αρχή του κύκλου //@en-found,en-end`,
};

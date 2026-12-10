import type { CodeSample } from "@/lib/code/types";

/** LRU cache: HashMap + doubly linked list with sentinels. Markers: lc-* (fields, helpers), lg-* (get), lp-* (put). */
export const lruCode: CodeSample = {
  java: `
class LRUCache { //@lc-begin
    static final class Node {
        int key, value;                   // το κλειδί χρειάζεται στην εκδίωξη
        Node prev, next;
        Node(int k, int v) { key = k; value = v; }
    }
    private final int capacity;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0), tail = new Node(0, 0);   // sentinels

    LRUCache(int capacity) {
        this.capacity = capacity;
        head.next = tail; tail.prev = head;
    }
    private void remove(Node n) {         // 2 εγγραφές
        n.prev.next = n.next;
        n.next.prev = n.prev;
    }
    private void addFront(Node n) {       // 4 εγγραφές
        n.prev = head; n.next = head.next;
        head.next.prev = n; head.next = n;
    } //@lc-end

    int get(int key) { //@lg-begin
        Node n = map.get(key); //@lg-lookup
        if (n == null) return -1; //@lg-miss
        remove(n); //@lg-unlink
        addFront(n);                      // τώρα είναι ο πιο πρόσφατος
        return n.value; //@lg-front
    } //@lg-end

    void put(int key, int value) { //@lp-begin
        Node n = map.get(key); //@lp-lookup
        if (n != null) {
            n.value = value; //@lp-update
            remove(n); //@lp-unlink
            addFront(n); //@lp-refront
            return;
        }
        if (map.size() == capacity) {
            Node lru = tail.prev;         // ο λιγότερο πρόσφατος
            remove(lru);
            map.remove(lru.key); //@lp-evict
        }
        n = new Node(key, value); //@lp-create
        addFront(n);
        map.put(key, n); //@lp-front
    } //@lp-end
}`,
  python: `
class Node:  #@lc-begin
    def __init__(self, key=0, value=0):
        self.key, self.value = key, value
        self.prev = self.next = None

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.map = {}
        self.head, self.tail = Node(), Node()   # sentinels
        self.head.next, self.tail.prev = self.tail, self.head

    def _remove(self, n):         # 2 εγγραφές
        n.prev.next, n.next.prev = n.next, n.prev

    def _add_front(self, n):      # 4 εγγραφές
        n.prev, n.next = self.head, self.head.next
        self.head.next.prev = n
        self.head.next = n  #@lc-end

    def get(self, key):  #@lg-begin
        n = self.map.get(key)  #@lg-lookup
        if n is None:
            return -1  #@lg-miss
        self._remove(n)  #@lg-unlink
        self._add_front(n)
        return n.value  #@lg-front,lg-end

    def put(self, key, value):  #@lp-begin
        n = self.map.get(key)  #@lp-lookup
        if n:
            n.value = value  #@lp-update
            self._remove(n)  #@lp-unlink
            self._add_front(n)  #@lp-refront
            return
        if len(self.map) == self.capacity:
            lru = self.tail.prev
            self._remove(lru)
            del self.map[lru.key]  #@lp-evict
        n = Node(key, value)  #@lp-create
        self._add_front(n)
        self.map[key] = n  #@lp-front,lp-end`,
  typescript: `
class LNode { //@lc-begin
  prev: LNode | null = null;
  next: LNode | null = null;
  constructor(public key = 0, public value = 0) {}
}

class LRUCache {
  private map = new Map<number, LNode>();
  private head = new LNode();               // sentinels
  private tail = new LNode();
  constructor(private capacity: number) {
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  private remove(n: LNode) {                // 2 εγγραφές
    n.prev!.next = n.next;
    n.next!.prev = n.prev;
  }
  private addFront(n: LNode) {              // 4 εγγραφές
    n.prev = this.head;
    n.next = this.head.next;
    this.head.next!.prev = n;
    this.head.next = n;
  } //@lc-end

  get(key: number): number { //@lg-begin
    const n = this.map.get(key); //@lg-lookup
    if (!n) return -1; //@lg-miss
    this.remove(n); //@lg-unlink
    this.addFront(n);
    return n.value; //@lg-front
  } //@lg-end

  put(key: number, value: number): void { //@lp-begin
    let n = this.map.get(key); //@lp-lookup
    if (n) {
      n.value = value; //@lp-update
      this.remove(n); //@lp-unlink
      this.addFront(n); //@lp-refront
      return;
    }
    if (this.map.size === this.capacity) {
      const lru = this.tail.prev!;
      this.remove(lru);
      this.map.delete(lru.key); //@lp-evict
    }
    n = new LNode(key, value); //@lp-create
    this.addFront(n);
    this.map.set(key, n); //@lp-front
  } //@lp-end
}`,
  pseudocode: `
LRU cache: map κλειδί → κόμβος, λίστα HEAD ⇄ … ⇄ TAIL //@lc-begin
remove(n):   n.prev.next ← n.next;  n.next.prev ← n.prev
add_front(n): n.prev ← HEAD;  n.next ← HEAD.next
              HEAD.next.prev ← n;  HEAD.next ← n //@lc-end

get(key): //@lg-begin
    n ← map[key] //@lg-lookup
    αν n = τίποτα: επίστρεψε −1 //@lg-miss
    remove(n) //@lg-unlink
    add_front(n);  επίστρεψε n.τιμή //@lg-front,lg-end

put(key, value): //@lp-begin
    n ← map[key] //@lp-lookup
    αν n υπάρχει:
        n.τιμή ← value //@lp-update
        remove(n) //@lp-unlink
        add_front(n);  τέλος //@lp-refront
    αν η cache είναι γεμάτη:
        lru ← TAIL.prev;  remove(lru);  σβήσε map[lru.key] //@lp-evict
    n ← νέος κόμβος(key, value) //@lp-create
    add_front(n);  map[key] ← n //@lp-front,lp-end`,
};

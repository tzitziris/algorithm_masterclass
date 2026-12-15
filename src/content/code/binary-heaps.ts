import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: rl-* (the rule), fd-* (search), ar-* (places in the array), in-* and
 * up-* (insert, sift up), ex-* and dn-* (take the top, sift down), rm-* (remove
 * a value from the middle).
 */
export const heapCode: CodeSample = {
  java: `
class Heap<T> {
    private final List<T> a = new ArrayList<>();
    private final Comparator<? super T> cmp;   // ανάποδος comparator: max-heap
    Heap(Comparator<? super T> cmp) { this.cmp = cmp; }

    int parent(int i) { return (i - 1) / 2; } //@ar-begin
    int left(int i)   { return 2 * i + 1; }
    int right(int i)  { return 2 * i + 2; } //@ar-slot,ar-end
    // πρέπει το a[i] να είναι πάνω από το a[j];
    boolean above(int i, int j) { return cmp.compare(a.get(i), a.get(j)) < 0; }
    void swap(int i, int j) { Collections.swap(a, i, j); }
    int size() { return a.size(); }
    T peek() { return a.get(0); }               // O(1)

    boolean isHeap() { //@rl-begin
        for (int i = 1; i < size(); i++)
            if (above(i, parent(i))) return false; //@rl-check
        return true; //@rl-done
    } //@rl-end

    boolean contains(T x, int i) { //@fd-begin
        if (i >= size()) return false; //@fd-none
        int c = cmp.compare(a.get(i), x);
        if (c == 0) return true; //@fd-found
        if (c > 0) return false;        // από κάτω όλα είναι πιο πέρα //@fd-skip
        return contains(x, left(i)) || contains(x, right(i)); //@fd-visit
    } //@fd-end

    void push(T x) { //@in-begin
        a.add(x);                       // στην επόμενη ελεύθερη θέση //@in-place
        siftUp(size() - 1);
    } //@in-end
    void siftUp(int i) { //@up-begin
        while (i > 0 && above(i, parent(i))) { //@up-cmp
            swap(i, parent(i)); //@up-swap
            i = parent(i);
        }
    } //@up-stop,up-end

    T pop() { //@ex-begin
        T top = a.get(0);               // το πρώτο στη σειρά //@ex-take
        T last = a.remove(size() - 1);
        if (size() > 0) {
            a.set(0, last);             // το τελευταίο στην κορυφή //@ex-last
            siftDown(0);
        }
        return top; //@ex-done
    } //@ex-end
    void siftDown(int i) { //@dn-begin
        while (left(i) < size()) { //@dn-leaf
            int c = left(i);
            if (c + 1 < size() && above(c + 1, c)) c++; //@dn-pick
            if (!above(c, i)) break;    // κανένα παιδί δεν πρέπει να ανέβει //@dn-stop
            swap(i, c); //@dn-swap
            i = c;
        }
    } //@dn-end

    boolean remove(T x) { //@rm-begin
        int i = a.indexOf(x);           // O(n): ο κανόνας δεν βοηθά //@rm-scan
        if (i < 0) return false;
        T last = a.remove(size() - 1);
        if (i < size()) {
            a.set(i, last); //@rm-last
            siftUp(i);                  // ένα από τα δύο δεν κάνει τίποτα //@rm-fix
            siftDown(i);
        }
        return true;
    } //@rm-end
}`,
  python: `
class Heap:
    def __init__(self, above=lambda x, y: x < y):  # x > y: max-heap
        self.a = []
        self.above_ = above

    def parent(self, i): return (i - 1) // 2  #@ar-begin
    def left(self, i): return 2 * i + 1
    def right(self, i): return 2 * i + 2  #@ar-slot,ar-end
    # πρέπει το a[i] να είναι πάνω από το a[j];
    def above(self, i, j): return self.above_(self.a[i], self.a[j])
    def swap(self, i, j): self.a[i], self.a[j] = self.a[j], self.a[i]
    def peek(self): return self.a[0]  # O(1)

    def is_heap(self):  #@rl-begin
        for i in range(1, len(self.a)):
            if self.above(i, self.parent(i)): return False  #@rl-check
        return True  #@rl-done,rl-end

    def contains(self, x, i=0):  #@fd-begin
        if i >= len(self.a): return False  #@fd-none
        if self.a[i] == x: return True  #@fd-found
        if self.above_(x, self.a[i]): return False  # από κάτω όλα πιο πέρα  #@fd-skip
        return (self.contains(x, self.left(i))
                or self.contains(x, self.right(i)))  #@fd-visit,fd-end

    def push(self, x):  #@in-begin
        self.a.append(x)  # στην επόμενη ελεύθερη θέση  #@in-place
        self.sift_up(len(self.a) - 1)  #@in-end

    def sift_up(self, i):  #@up-begin
        while i > 0 and self.above(i, self.parent(i)):  #@up-cmp
            self.swap(i, self.parent(i))  #@up-swap
            i = self.parent(i)  #@up-stop,up-end

    def pop(self):  #@ex-begin
        top = self.a[0]  # το πρώτο στη σειρά  #@ex-take
        last = self.a.pop()
        if self.a:
            self.a[0] = last  # το τελευταίο στην κορυφή  #@ex-last
            self.sift_down(0)
        return top  #@ex-done,ex-end

    def sift_down(self, i):  #@dn-begin
        while self.left(i) < len(self.a):  #@dn-leaf
            c = self.left(i)
            if c + 1 < len(self.a) and self.above(c + 1, c): c += 1  #@dn-pick
            if not self.above(c, i): break  #@dn-stop
            self.swap(i, c)  #@dn-swap
            i = c  #@dn-end

    def remove(self, x):  #@rm-begin
        if x not in self.a: return False  # O(n): ο κανόνας δεν βοηθά  #@rm-scan
        i = self.a.index(x)
        last = self.a.pop()
        if i < len(self.a):
            self.a[i] = last  #@rm-last
            self.sift_up(i)  # ένα από τα δύο δεν κάνει τίποτα  #@rm-fix
            self.sift_down(i)
        return True  #@rm-end`,
  typescript: `
class Heap<T> {
  private readonly a: T[] = [];
  // πρέπει το x να είναι πάνω από το y; (x > y: max-heap)
  constructor(private readonly before: (x: T, y: T) => boolean) {}

  parent(i: number) { return (i - 1) >> 1; } //@ar-begin
  left(i: number) { return 2 * i + 1; }
  right(i: number) { return 2 * i + 2; } //@ar-slot,ar-end
  above(i: number, j: number) { return this.before(this.a[i], this.a[j]); }
  swap(i: number, j: number) { [this.a[i], this.a[j]] = [this.a[j], this.a[i]]; }
  get size() { return this.a.length; }
  peek() { return this.a[0]; }               // O(1)

  isHeap(): boolean { //@rl-begin
    for (let i = 1; i < this.size; i++)
      if (this.above(i, this.parent(i))) return false; //@rl-check
    return true; //@rl-done
  } //@rl-end

  contains(x: T, i = 0): boolean { //@fd-begin
    if (i >= this.size) return false; //@fd-none
    if (this.a[i] === x) return true; //@fd-found
    if (this.before(x, this.a[i])) return false; // από κάτω όλα πιο πέρα //@fd-skip
    return this.contains(x, this.left(i)) || this.contains(x, this.right(i)); //@fd-visit
  } //@fd-end

  push(x: T) { //@in-begin
    this.a.push(x);                          // στην επόμενη ελεύθερη θέση //@in-place
    this.siftUp(this.size - 1);
  } //@in-end
  siftUp(i: number) { //@up-begin
    while (i > 0 && this.above(i, this.parent(i))) { //@up-cmp
      this.swap(i, this.parent(i)); //@up-swap
      i = this.parent(i);
    }
  } //@up-stop,up-end

  pop(): T | undefined { //@ex-begin
    const top = this.a[0];                   // το πρώτο στη σειρά //@ex-take
    const last = this.a.pop();
    if (this.size > 0) {
      this.a[0] = last!;                     // το τελευταίο στην κορυφή //@ex-last
      this.siftDown(0);
    }
    return top; //@ex-done
  } //@ex-end
  siftDown(i: number) { //@dn-begin
    while (this.left(i) < this.size) { //@dn-leaf
      let c = this.left(i);
      if (c + 1 < this.size && this.above(c + 1, c)) c++; //@dn-pick
      if (!this.above(c, i)) break; //@dn-stop
      this.swap(i, c); //@dn-swap
      i = c;
    }
  } //@dn-end

  remove(x: T): boolean { //@rm-begin
    const i = this.a.indexOf(x);             // O(n): ο κανόνας δεν βοηθά //@rm-scan
    if (i < 0) return false;
    const last = this.a.pop()!;
    if (i < this.size) {
      this.a[i] = last; //@rm-last
      this.siftUp(i);                        // ένα από τα δύο δεν κάνει τίποτα //@rm-fix
      this.siftDown(i);
    }
    return true;
  } //@rm-end
}`,
  pseudocode: `
parent(i) = ⌊(i − 1) / 2⌋ //@ar-begin
left(i) = 2i + 1, right(i) = 2i + 2 //@ar-slot,ar-end

isHeap(): //@rl-begin
    για i από 1 ως n − 1:
        αν a[i] πρέπει να είναι πάνω από a[parent(i)]: false //@rl-check
    true //@rl-done,rl-end

contains(x, i): //@fd-begin
    αν i ≥ n: false //@fd-none
    αν a[i] = x: true //@fd-found
    αν το x πρέπει να είναι πάνω από a[i]: false //@fd-skip
    contains(x, left(i)) ή contains(x, right(i)) //@fd-visit,fd-end

push(x): //@in-begin
    a[n] ← x; n ← n + 1 //@in-place
    siftUp(n − 1) //@in-end

siftUp(i): //@up-begin
    όσο i > 0 και a[i] πρέπει να είναι πάνω από τον γονιό: //@up-cmp
        swap(i, parent(i)); i ← parent(i) //@up-swap
    τέλος //@up-stop,up-end

pop(): //@ex-begin
    top ← a[0] //@ex-take
    a[0] ← a[n − 1]; n ← n − 1 //@ex-last
    siftDown(0); επίστρεψε top //@ex-done,ex-end

siftDown(i): //@dn-begin
    όσο το i έχει παιδιά: //@dn-leaf
        c ← το παιδί που πρέπει να είναι πιο πάνω //@dn-pick
        αν το a[c] δεν πρέπει να είναι πάνω από το a[i]: τέλος //@dn-stop
        swap(i, c); i ← c //@dn-swap,dn-end

remove(x): //@rm-begin
    i ← η θέση του x, ψάχνοντας μία μία //@rm-scan
    a[i] ← a[n − 1]; n ← n − 1 //@rm-last
    siftUp(i); siftDown(i) //@rm-fix,rm-end`,
};

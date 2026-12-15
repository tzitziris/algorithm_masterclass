import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: pf-* (prefix sums, one change), ar-* (storage), bd-* (build), qr-*
 * (query), up-* (point update), lz-* (add to a range, lazy), lq-* (sum with
 * lazy marks).
 */
export const segCode: CodeSample = {
  java: `
class PrefixSums {
    final int[] a;
    final long[] p;                        // p[k] = a[0] + … + a[k]
    PrefixSums(int[] a) {
        this.a = a.clone();
        p = new long[a.length];
        for (int k = 0; k < a.length; k++) p[k] = (k > 0 ? p[k - 1] : 0) + a[k];
    }
    long sum(int l, int r) { return p[r] - (l > 0 ? p[l - 1] : 0); } // O(1)
    void set(int i, int value) { //@pf-begin
        int delta = value - a[i];
        a[i] = value; //@pf-set
        for (int k = i; k < p.length; k++)
            p[k] += delta;                 // O(n) //@pf-fix
    } //@pf-done,pf-end
}

class SegmentTree {
    static final int ID = 0;               // ελάχιστο: Integer.MAX_VALUE
    static int combine(int x, int y) {
        return x + y;                      // ελάχιστο: Math.min(x, y)
    }
    final int n;
    final int[] tree; //@ar-begin
    // ο κόμβος i: παιδιά 2i και 2i + 1, γονιός i / 2 //@ar-slot
    SegmentTree(int[] a) {
        n = a.length;
        tree = new int[4 * n];             // tree[1] είναι η ρίζα //@ar-end
        build(a, 1, 0, n - 1);
    }

    void build(int[] a, int i, int lo, int hi) { //@bd-begin
        if (lo == hi) { tree[i] = a[lo]; return; } //@bd-leaf
        int mid = (lo + hi) / 2;
        build(a, 2 * i, lo, mid);
        build(a, 2 * i + 1, mid + 1, hi);
        tree[i] = combine(tree[2 * i], tree[2 * i + 1]); //@bd-sum
    } //@bd-end

    int query(int l, int r) { //@qr-begin
        return query(1, 0, n - 1, l, r); //@qr-done
    }
    int query(int i, int lo, int hi, int l, int r) {
        if (r < lo || hi < l) return ID;           // έξω //@qr-out
        if (l <= lo && hi <= r) return tree[i];    // ολόκληρος μέσα //@qr-in
        int mid = (lo + hi) / 2;                   // μισός //@qr-split
        return combine(query(2 * i, lo, mid, l, r),
                       query(2 * i + 1, mid + 1, hi, l, r));
    } //@qr-end

    void update(int pos, int value) { //@up-begin
        update(1, 0, n - 1, pos, value);
    }
    void update(int i, int lo, int hi, int pos, int value) {
        if (lo == hi) { tree[i] = value; return; } //@up-leaf
        int mid = (lo + hi) / 2; //@up-down
        if (pos <= mid) update(2 * i, lo, mid, pos, value);
        else update(2 * i + 1, mid + 1, hi, pos, value);
        tree[i] = combine(tree[2 * i], tree[2 * i + 1]); //@up-fix
    } //@up-end
}

class LazySumTree {
    final int n;
    final long[] tree, lazy;               // lazy[i]: χρωστά στα παιδιά του
    LazySumTree(int[] a) {
        n = a.length;
        tree = new long[4 * n];
        lazy = new long[4 * n];
        build(a, 1, 0, n - 1);
    }
    void build(int[] a, int i, int lo, int hi) {
        if (lo == hi) { tree[i] = a[lo]; return; }
        int mid = (lo + hi) / 2;
        build(a, 2 * i, lo, mid);
        build(a, 2 * i + 1, mid + 1, hi);
        tree[i] = tree[2 * i] + tree[2 * i + 1];
    }

    void add(int l, int r, long v) { add(1, 0, n - 1, l, r, v); } //@lz-begin,lz-done
    void add(int i, int lo, int hi, int l, int r, long v) {
        if (r < lo || hi < l) return; //@lz-out
        if (l <= lo && hi <= r) { apply(i, lo, hi, v); return; } //@lz-tag
        push(i, lo, hi);
        int mid = (lo + hi) / 2; //@lz-split
        add(2 * i, lo, mid, l, r, v);
        add(2 * i + 1, mid + 1, hi, l, r, v);
        tree[i] = tree[2 * i] + tree[2 * i + 1]; //@lz-fix
    }
    // όλα τα κελιά lo..hi του i παίρνουν +v, τα παιδιά του αργότερα
    void apply(int i, int lo, int hi, long v) {
        tree[i] += v * (hi - lo + 1);
        if (lo < hi) lazy[i] += v;
    }
    void push(int i, int lo, int hi) {
        if (lazy[i] == 0) return;
        int mid = (lo + hi) / 2;
        apply(2 * i, lo, mid, lazy[i]);
        apply(2 * i + 1, mid + 1, hi, lazy[i]);
        lazy[i] = 0;
    } //@lz-end

    long sum(int l, int r) { return sum(1, 0, n - 1, l, r); } //@lq-begin,lq-done
    long sum(int i, int lo, int hi, int l, int r) {
        if (r < lo || hi < l) return 0; //@lq-out
        if (l <= lo && hi <= r) return tree[i]; //@lq-in
        push(i, lo, hi);                   // πρώτα το σημάδι στα παιδιά //@lq-push
        int mid = (lo + hi) / 2; //@lq-split
        return sum(2 * i, lo, mid, l, r) + sum(2 * i + 1, mid + 1, hi, l, r);
    } //@lq-end
}`,
  python: `
from itertools import accumulate

class PrefixSums:
    def __init__(self, a):
        self.a = list(a)
        self.p = list(accumulate(a))  # p[k] = a[0] + … + a[k]

    def sum(self, l, r):  # O(1)
        return self.p[r] - (self.p[l - 1] if l > 0 else 0)

    def set(self, i, value):  #@pf-begin
        delta = value - self.a[i]
        self.a[i] = value  #@pf-set
        for k in range(i, len(self.p)):
            self.p[k] += delta  # O(n)  #@pf-fix,pf-done,pf-end

ID = 0  # ελάχιστο: float("inf")
def combine(x, y):
    return x + y  # ελάχιστο: min(x, y)

class SegmentTree:
    def __init__(self, a):
        self.n = len(a)  #@ar-begin
        # ο κόμβος i: παιδιά 2i και 2i + 1, γονιός i // 2  #@ar-slot
        self.tree = [ID] * (4 * self.n)  # tree[1] είναι η ρίζα  #@ar-end
        self.build(a, 1, 0, self.n - 1)

    def build(self, a, i, lo, hi):  #@bd-begin
        if lo == hi:
            self.tree[i] = a[lo]; return  #@bd-leaf
        mid = (lo + hi) // 2
        self.build(a, 2 * i, lo, mid)
        self.build(a, 2 * i + 1, mid + 1, hi)
        self.tree[i] = combine(self.tree[2 * i], self.tree[2 * i + 1])  #@bd-sum,bd-end

    def query(self, l, r, i=1, lo=0, hi=None):  #@qr-begin
        if hi is None:
            return self.query(l, r, 1, 0, self.n - 1)  #@qr-done
        if r < lo or hi < l: return ID  # έξω  #@qr-out
        if l <= lo and hi <= r: return self.tree[i]  # ολόκληρος μέσα  #@qr-in
        mid = (lo + hi) // 2  # μισός  #@qr-split
        return combine(self.query(l, r, 2 * i, lo, mid),
                       self.query(l, r, 2 * i + 1, mid + 1, hi))  #@qr-end

    def update(self, pos, value, i=1, lo=0, hi=None):  #@up-begin
        if hi is None: hi = self.n - 1
        if lo == hi:
            self.tree[i] = value; return  #@up-leaf
        mid = (lo + hi) // 2  #@up-down
        if pos <= mid: self.update(pos, value, 2 * i, lo, mid)
        else: self.update(pos, value, 2 * i + 1, mid + 1, hi)
        self.tree[i] = combine(self.tree[2 * i], self.tree[2 * i + 1])  #@up-fix,up-end

class LazySumTree:
    def __init__(self, a):
        self.n = len(a)
        self.tree = [0] * (4 * self.n)
        self.lazy = [0] * (4 * self.n)  # lazy[i]: χρωστά στα παιδιά του
        def build(i, lo, hi):
            if lo == hi: self.tree[i] = a[lo]; return
            mid = (lo + hi) // 2
            build(2 * i, lo, mid); build(2 * i + 1, mid + 1, hi)
            self.tree[i] = self.tree[2 * i] + self.tree[2 * i + 1]
        build(1, 0, self.n - 1)

    def add(self, l, r, v, i=1, lo=0, hi=None):  #@lz-begin
        if hi is None:
            return self.add(l, r, v, 1, 0, self.n - 1)  #@lz-done
        if r < lo or hi < l: return  #@lz-out
        if l <= lo and hi <= r:
            self.apply(i, lo, hi, v); return  #@lz-tag
        self.push(i, lo, hi)
        mid = (lo + hi) // 2  #@lz-split
        self.add(l, r, v, 2 * i, lo, mid)
        self.add(l, r, v, 2 * i + 1, mid + 1, hi)
        self.tree[i] = self.tree[2 * i] + self.tree[2 * i + 1]  #@lz-fix

    # όλα τα κελιά lo..hi του i παίρνουν +v, τα παιδιά του αργότερα
    def apply(self, i, lo, hi, v):
        self.tree[i] += v * (hi - lo + 1)
        if lo < hi: self.lazy[i] += v

    def push(self, i, lo, hi):
        if self.lazy[i] == 0: return
        mid = (lo + hi) // 2
        self.apply(2 * i, lo, mid, self.lazy[i])
        self.apply(2 * i + 1, mid + 1, hi, self.lazy[i])
        self.lazy[i] = 0  #@lz-end

    def sum(self, l, r, i=1, lo=0, hi=None):  #@lq-begin
        if hi is None:
            return self.sum(l, r, 1, 0, self.n - 1)  #@lq-done
        if r < lo or hi < l: return 0  #@lq-out
        if l <= lo and hi <= r: return self.tree[i]  #@lq-in
        self.push(i, lo, hi)  # πρώτα το σημάδι στα παιδιά  #@lq-push
        mid = (lo + hi) // 2  #@lq-split
        return (self.sum(l, r, 2 * i, lo, mid)
                + self.sum(l, r, 2 * i + 1, mid + 1, hi))  #@lq-end`,
  typescript: `
class PrefixSums {
  readonly p: number[] = [];               // p[k] = a[0] + … + a[k]
  constructor(readonly a: number[]) {
    a.forEach((x, k) => (this.p[k] = (k > 0 ? this.p[k - 1] : 0) + x));
  }
  sum(l: number, r: number) { return this.p[r] - (l > 0 ? this.p[l - 1] : 0); } // O(1)
  set(i: number, value: number) { //@pf-begin
    const delta = value - this.a[i];
    this.a[i] = value; //@pf-set
    for (let k = i; k < this.p.length; k++)
      this.p[k] += delta;                  // O(n) //@pf-fix
  } //@pf-done,pf-end
}

const ID = 0;                              // ελάχιστο: Infinity
const combine = (x: number, y: number) => x + y; // ελάχιστο: Math.min

class SegmentTree {
  readonly n: number;
  readonly tree: number[]; //@ar-begin
  // ο κόμβος i: παιδιά 2i και 2i + 1, γονιός i >> 1 //@ar-slot
  constructor(a: number[]) {
    this.n = a.length;
    this.tree = new Array(4 * this.n).fill(ID); // tree[1] είναι η ρίζα //@ar-end
    this.build(a, 1, 0, this.n - 1);
  }

  build(a: number[], i: number, lo: number, hi: number): void { //@bd-begin
    if (lo === hi) { this.tree[i] = a[lo]; return; } //@bd-leaf
    const mid = (lo + hi) >> 1;
    this.build(a, 2 * i, lo, mid);
    this.build(a, 2 * i + 1, mid + 1, hi);
    this.tree[i] = combine(this.tree[2 * i], this.tree[2 * i + 1]); //@bd-sum
  } //@bd-end

  query(l: number, r: number, i = 1, lo = 0, hi = this.n - 1): number { //@qr-begin,qr-done
    if (r < lo || hi < l) return ID;                 // έξω //@qr-out
    if (l <= lo && hi <= r) return this.tree[i];     // ολόκληρος μέσα //@qr-in
    const mid = (lo + hi) >> 1;                      // μισός //@qr-split
    return combine(this.query(l, r, 2 * i, lo, mid),
                   this.query(l, r, 2 * i + 1, mid + 1, hi));
  } //@qr-end

  update(pos: number, value: number, i = 1, lo = 0, hi = this.n - 1): void { //@up-begin
    if (lo === hi) { this.tree[i] = value; return; } //@up-leaf
    const mid = (lo + hi) >> 1; //@up-down
    if (pos <= mid) this.update(pos, value, 2 * i, lo, mid);
    else this.update(pos, value, 2 * i + 1, mid + 1, hi);
    this.tree[i] = combine(this.tree[2 * i], this.tree[2 * i + 1]); //@up-fix
  } //@up-end
}

class LazySumTree {
  readonly tree: number[];
  readonly lazy: number[];                 // lazy[i]: χρωστά στα παιδιά του
  constructor(a: number[], readonly n = a.length) {
    this.tree = new Array(4 * n).fill(0);
    this.lazy = new Array(4 * n).fill(0);
    const build = (i: number, lo: number, hi: number): number => {
      if (lo === hi) return (this.tree[i] = a[lo]);
      const mid = (lo + hi) >> 1;
      return (this.tree[i] = build(2 * i, lo, mid) + build(2 * i + 1, mid + 1, hi));
    };
    build(1, 0, n - 1);
  }

  add(l: number, r: number, v: number, i = 1, lo = 0, hi = this.n - 1): void { //@lz-begin,lz-done
    if (r < lo || hi < l) return; //@lz-out
    if (l <= lo && hi <= r) { this.apply(i, lo, hi, v); return; } //@lz-tag
    this.push(i, lo, hi);
    const mid = (lo + hi) >> 1; //@lz-split
    this.add(l, r, v, 2 * i, lo, mid);
    this.add(l, r, v, 2 * i + 1, mid + 1, hi);
    this.tree[i] = this.tree[2 * i] + this.tree[2 * i + 1]; //@lz-fix
  }
  // όλα τα κελιά lo..hi του i παίρνουν +v, τα παιδιά του αργότερα
  apply(i: number, lo: number, hi: number, v: number) {
    this.tree[i] += v * (hi - lo + 1);
    if (lo < hi) this.lazy[i] += v;
  }
  push(i: number, lo: number, hi: number) {
    if (this.lazy[i] === 0) return;
    const mid = (lo + hi) >> 1;
    this.apply(2 * i, lo, mid, this.lazy[i]);
    this.apply(2 * i + 1, mid + 1, hi, this.lazy[i]);
    this.lazy[i] = 0;
  } //@lz-end

  sum(l: number, r: number, i = 1, lo = 0, hi = this.n - 1): number { //@lq-begin,lq-done
    if (r < lo || hi < l) return 0; //@lq-out
    if (l <= lo && hi <= r) return this.tree[i]; //@lq-in
    this.push(i, lo, hi);                  // πρώτα το σημάδι στα παιδιά //@lq-push
    const mid = (lo + hi) >> 1; //@lq-split
    return this.sum(l, r, 2 * i, lo, mid) + this.sum(l, r, 2 * i + 1, mid + 1, hi);
  } //@lq-end
}`,
  pseudocode: `
set(i, value):                   // πίνακας προθεμάτων //@pf-begin
    delta ← value − a[i]
    a[i] ← value //@pf-set
    για k από i ως n − 1:
        P[k] ← P[k] + delta      // O(n) //@pf-fix,pf-done,pf-end

tree[1..4n]                      // tree[1] η ρίζα //@ar-begin
ο κόμβος i: παιδιά 2i, 2i + 1, γονιός ⌊i / 2⌋ //@ar-slot,ar-end

build(i, lo, hi): //@bd-begin
    αν lo = hi: tree[i] ← a[lo]; τέλος //@bd-leaf
    mid ← ⌊(lo + hi) / 2⌋
    build(2i, lo, mid); build(2i + 1, mid + 1, hi)
    tree[i] ← combine(tree[2i], tree[2i + 1]) //@bd-sum,bd-end

query(i, lo, hi, l, r): //@qr-begin
    αν [lo, hi] έξω από [l, r]: επίστρεψε ID //@qr-out
    αν [lo, hi] μέσα στο [l, r]: επίστρεψε tree[i] //@qr-in
    mid ← ⌊(lo + hi) / 2⌋ //@qr-split
    επίστρεψε combine(query(2i, lo, mid, l, r),
                      query(2i + 1, mid + 1, hi, l, r)) //@qr-done,qr-end

update(i, lo, hi, pos, value): //@up-begin
    αν lo = hi: tree[i] ← value; τέλος //@up-leaf
    mid ← ⌊(lo + hi) / 2⌋; κατέβα στο μισό που έχει το pos //@up-down
    tree[i] ← combine(tree[2i], tree[2i + 1]) //@up-fix,up-end

add(i, lo, hi, l, r, v):         // +v σε όλα τα l..r //@lz-begin
    αν έξω: τέλος //@lz-out
    αν μέσα: tree[i] += v · (hi − lo + 1); lazy[i] += v; τέλος //@lz-tag
    push(i); mid ← ⌊(lo + hi) / 2⌋ //@lz-split
    add(2i, …); add(2i + 1, …)
    tree[i] ← tree[2i] + tree[2i + 1] //@lz-fix,lz-done,lz-end

sum(i, lo, hi, l, r): //@lq-begin
    αν έξω: επίστρεψε 0 //@lq-out
    αν μέσα: επίστρεψε tree[i] //@lq-in
    push(i): δώσε το lazy[i] στα δύο παιδιά //@lq-push
    mid ← ⌊(lo + hi) / 2⌋ //@lq-split
    επίστρεψε sum(2i, …) + sum(2i + 1, …) //@lq-done,lq-end`,
};

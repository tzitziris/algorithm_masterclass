import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: md-* (two heaps: add a value, rebalance, read the median), wr-*
 * (the trap: the lower half in a min-heap), nb-* (the trap: no rebalancing),
 * pc-* (the p-th percentile with parts of unequal size).
 */
export const medianCode: CodeSample = {
  java: `
class MedianFinder { //@md-begin
    // κάτω μισό: max-heap, στην κορυφή το μεγαλύτερο από τα μικρά
    PriorityQueue<Integer> low = new PriorityQueue<>(Comparator.reverseOrder());
    // πάνω μισό: min-heap, στην κορυφή το μικρότερο από τα μεγάλα
    PriorityQueue<Integer> high = new PriorityQueue<>();

    void add(int x) {
        if (low.isEmpty() || x <= low.peek()) //@md-cmp
            low.add(x);                                     // sift up //@md-low
        else high.add(x); //@md-high
        PriorityQueue<Integer> big = low.size() > high.size() ? low : high; //@md-check
        PriorityQueue<Integer> small = big == low ? high : low;
        if (big.size() - small.size() == 2) small.add(big.poll()); // περνά απέναντι //@md-move
    }

    double median() {                                       // O(1): μόνο οι κορυφές
        if (low.size() == high.size()) return (low.peek() + (double) high.peek()) / 2; //@md-even
        return low.size() > high.size() ? low.peek() : high.peek(); //@md-odd
    }
} //@md-end

// ΛΑΘΟΣ: το κάτω μισό με την προεπιλογή, που είναι min-heap
static int wrongLowTop(int[] lower) { //@wr-begin
    PriorityQueue<Integer> low = new PriorityQueue<>();     // λείπει το reverseOrder()
    for (int x : lower) low.add(x);                          // ανεβαίνει το ΜΙΚΡΟΤΕΡΟ //@wr-push
    return low.peek();                                       // το πιο μακρινό από τη μέση //@wr-read
} //@wr-end

class NoBalance extends MedianFinder { //@nb-begin
    @Override void add(int x) {                              // ΛΑΘΟΣ: χωρίς εξισορρόπηση
        if (low.isEmpty() || x <= low.peek()) low.add(x);
        else high.add(x); //@nb-push
        // λείπει η μεταφορά: σε αύξουσα ροή όλα πάνε δεξιά //@nb-miss
    }
} //@nb-end

class Percentile extends MedianFinder { //@pc-begin
    final int pct;                                           // π.χ. 75 για το p75
    Percentile(int pct) { this.pct = pct; }
    @Override void add(int x) {
        if (low.isEmpty() || x <= low.peek()) low.add(x); else high.add(x); //@pc-push
        int want = (pct * (low.size() + high.size()) + 99) / 100; // ⌈p · n / 100⌉ //@pc-want
        while (low.size() != want) if (low.size() > want) high.add(low.poll()); else low.add(high.poll()); //@pc-move
    }
    int value() { return low.peek(); }                      // η κορυφή του κάτω μέρους //@pc-read
} //@pc-end`,
  python: `
import heapq

class MedianFinder:  #@md-begin
    def __init__(self):
        self.low = []   # κάτω μισό: max-heap, με τις τιμές αρνητικές
        self.high = []  # πάνω μισό: min-heap

    def add(self, x):
        if not self.low or x <= -self.low[0]:  #@md-cmp
            heapq.heappush(self.low, -x)  #@md-low
        else:
            heapq.heappush(self.high, x)  #@md-high
        big, small = (self.low, self.high) if len(self.low) > len(self.high) else (self.high, self.low)  #@md-check
        if len(big) - len(small) == 2:
            heapq.heappush(small, -heapq.heappop(big))  # περνά απέναντι, με αλλαγή προσήμου  #@md-move

    def median(self):
        if len(self.low) == len(self.high):
            return (-self.low[0] + self.high[0]) / 2  #@md-even
        return -self.low[0] if len(self.low) > len(self.high) else self.high[0]  #@md-odd,md-end

# ΛΑΘΟΣ: το κάτω μισό χωρίς αρνητικό πρόσημο, δηλαδή min-heap
def wrong_low_top(lower):  #@wr-begin
    low = []
    for x in lower:
        heapq.heappush(low, x)  # ανεβαίνει το ΜΙΚΡΟΤΕΡΟ  #@wr-push
    return low[0]  # το πιο μακρινό από τη μέση  #@wr-read,wr-end

class NoBalance(MedianFinder):  #@nb-begin
    def add(self, x):  # ΛΑΘΟΣ: χωρίς εξισορρόπηση
        if not self.low or x <= -self.low[0]:
            heapq.heappush(self.low, -x)
        else:
            heapq.heappush(self.high, x)  #@nb-push
        # λείπει η μεταφορά: σε αύξουσα ροή όλα πάνε δεξιά  #@nb-miss,nb-end

class Percentile(MedianFinder):  #@pc-begin
    def __init__(self, pct):  # π.χ. 75 για το p75
        super().__init__()
        self.pct = pct

    def add(self, x):
        if not self.low or x <= -self.low[0]: heapq.heappush(self.low, -x)
        else: heapq.heappush(self.high, x)  #@pc-push
        want = -(-self.pct * (len(self.low) + len(self.high)) // 100)  # ⌈p · n / 100⌉  #@pc-want
        while len(self.low) != want:
            big, small = (self.low, self.high) if len(self.low) > want else (self.high, self.low)
            heapq.heappush(small, -heapq.heappop(big))  #@pc-move

    def value(self):
        return -self.low[0]  #@pc-read,pc-end`,
  typescript: `
// heap πάνω σε πίνακα· before(x, y): το x πρέπει να είναι πάνω από το y
class Heap {
  private a: number[] = [];
  constructor(private before: (x: number, y: number) => boolean) {}
  get size() { return this.a.length; }
  peek() { return this.a[0]; }
  push(x: number) {
    const a = this.a;
    a.push(x);
    for (let i = a.length - 1; i > 0 && this.before(a[i], a[(i - 1) >> 1]); i = (i - 1) >> 1)
      [a[i], a[(i - 1) >> 1]] = [a[(i - 1) >> 1], a[i]];
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop()!;
    if (!a.length) return top;
    a[0] = last;
    for (let i = 0; ; ) {
      let c = 2 * i + 1;
      if (c >= a.length) break;
      if (c + 1 < a.length && this.before(a[c + 1], a[c])) c++;
      if (!this.before(a[c], a[i])) break;
      [a[i], a[c]] = [a[c], a[i]];
      i = c;
    }
    return top;
  }
}

class MedianFinder { //@md-begin
  low = new Heap((x, y) => x > y);   // κάτω μισό: max-heap
  high = new Heap((x, y) => x < y);  // πάνω μισό: min-heap
  add(x: number) {
    if (!this.low.size || x <= this.low.peek()) //@md-cmp
      this.low.push(x); //@md-low
    else this.high.push(x); //@md-high
    const [big, small] = this.low.size > this.high.size ? [this.low, this.high] : [this.high, this.low]; //@md-check
    if (big.size - small.size === 2) small.push(big.pop()); // περνά απέναντι //@md-move
  }
  median(): number {                 // O(1): μόνο οι κορυφές
    if (this.low.size === this.high.size) return (this.low.peek() + this.high.peek()) / 2; //@md-even
    return this.low.size > this.high.size ? this.low.peek() : this.high.peek(); //@md-odd
  }
} //@md-end

// ΛΑΘΟΣ: το κάτω μισό με x < y, δηλαδή min-heap
function wrongLowTop(lower: number[]): number { //@wr-begin
  const low = new Heap((x, y) => x < y);
  for (const x of lower) low.push(x); // ανεβαίνει το ΜΙΚΡΟΤΕΡΟ //@wr-push
  return low.peek();                  // το πιο μακρινό από τη μέση //@wr-read
} //@wr-end

class NoBalance extends MedianFinder { //@nb-begin
  add(x: number) {                    // ΛΑΘΟΣ: χωρίς εξισορρόπηση
    if (!this.low.size || x <= this.low.peek()) this.low.push(x);
    else this.high.push(x); //@nb-push
    // λείπει η μεταφορά: σε αύξουσα ροή όλα πάνε δεξιά //@nb-miss
  }
} //@nb-end

class Percentile extends MedianFinder { //@pc-begin
  constructor(readonly pct: number) { super(); } // π.χ. 75 για το p75
  add(x: number) {
    if (!this.low.size || x <= this.low.peek()) this.low.push(x); else this.high.push(x); //@pc-push
    const want = Math.ceil((this.pct * (this.low.size + this.high.size)) / 100); //@pc-want
    while (this.low.size !== want)
      if (this.low.size > want) this.high.push(this.low.pop()); else this.low.push(this.high.pop()); //@pc-move
  }
  value() { return this.low.peek(); } // η κορυφή του κάτω μέρους //@pc-read
} //@pc-end`,
  pseudocode: `
add(x):                                  // κάτω: max-heap, πάνω: min-heap //@md-begin
    αν το κάτω είναι άδειο ή x ≤ κορυφή(κάτω): //@md-cmp
        push(κάτω, x) //@md-low
    αλλιώς: push(πάνω, x) //@md-high
    αν ένα μισό έχει δύο παραπάνω: //@md-check
        η κορυφή του περνά απέναντι: push(άλλο, pop(αυτό)) //@md-move

median():
    αν τα μισά είναι ίσα: επίστρεψε (κορυφή(κάτω) + κορυφή(πάνω)) / 2 //@md-even
    αλλιώς: επίστρεψε την κορυφή του μεγαλύτερου μισού //@md-odd,md-end

ΛΑΘΟΣ: το κάτω μισό σε min-heap //@wr-begin
    push κάθε τιμή του κάτω μισού: ανεβαίνει η μικρότερη //@wr-push
    κορυφή(κάτω) = η πιο μακρινή από τη μέση //@wr-read,wr-end

ΛΑΘΟΣ: add χωρίς εξισορρόπηση //@nb-begin
    push στη σωστή μεριά, όπως πριν //@nb-push
    λείπει η μεταφορά: τα μεγέθη ξεφεύγουν //@nb-miss,nb-end

addP(x), για το p-οστό εκατοστημόριο: //@pc-begin
    push στη σωστή μεριά, όπως πριν //@pc-push
    want ← ⌈p · n / 100⌉ //@pc-want
    όσο |κάτω| ≠ want: μια κορυφή περνά απέναντι //@pc-move
    απάντηση: κορυφή(κάτω) //@pc-read,pc-end`,
};

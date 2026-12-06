import type { CodeSample } from "@/lib/code/types";

/**
 * A fixed-capacity int array with explicit size: get, indexOf, insert, remove, append.
 * Markers per operation: rd-* (get), sr-* (indexOf), in-* (insert), rm-* (remove), ap-* (append).
 */
export const arraysCode: CodeSample = {
  java: `
class IntArray {
    private final int[] a = new int[7];  // ένα συνεχόμενο μπλοκ 7 κελιών
    private int size = 0;                // πόσα κελιά χρησιμοποιούνται

    int get(int i) { //@rd-begin
        if (i < 0 || i >= size) throw new IndexOutOfBoundsException(); //@rd-bounds
        // η JVM υπολογίζει: διεύθυνση = αρχή + i * 4 //@rd-addr
        return a[i];  // O(1) //@rd-read
    } //@rd-end

    int indexOf(int x) { //@sr-begin
        for (int k = 0; k < size; k++) {
            if (a[k] == x) return k;  // O(n) στη χειρότερη //@sr-compare,sr-found
        }
        return -1; //@sr-missing
    } //@sr-end

    void insert(int i, int x) { //@in-begin
        if (size == a.length) throw new IllegalStateException("full"); //@in-full
        if (i < 0 || i > size) throw new IndexOutOfBoundsException(); //@in-bounds
        for (int k = size - 1; k >= i; k--) {
            a[k + 1] = a[k];  // μετακίνηση δεξιά, από το τέλος //@in-shift
        }
        a[i] = x; size++; //@in-write
    } //@in-end

    int remove(int i) { //@rm-begin
        if (i < 0 || i >= size) throw new IndexOutOfBoundsException(); //@rm-bounds
        int removed = a[i]; //@rm-take
        for (int k = i + 1; k < size; k++) {
            a[k - 1] = a[k];  // μετακίνηση αριστερά //@rm-shift
        }
        size--; //@rm-size
        return removed;
    } //@rm-end

    void append(int x) { //@ap-begin
        if (size == a.length) throw new IllegalStateException("full"); //@ap-full
        a[size++] = x;  // O(1): τίποτα δεν μετακινείται //@ap-write
    } //@ap-end
}`,
  python: `
class IntArray:
    def __init__(self, capacity=7):
        self.a = [None] * capacity  # σταθερός αριθμός κελιών
        self.size = 0

    def get(self, i):  #@rd-begin
        if not 0 <= i < self.size:  #@rd-bounds
            raise IndexError(i)
        # διεύθυνση = αρχή + i * μέγεθος κελιού  #@rd-addr
        return self.a[i]  #@rd-read,rd-end

    def index_of(self, x):  #@sr-begin
        for k in range(self.size):
            if self.a[k] == x:  #@sr-compare
                return k  #@sr-found
        return -1  #@sr-missing,sr-end

    def insert(self, i, x):  #@in-begin
        if self.size == len(self.a):  #@in-full
            raise OverflowError("full")
        if not 0 <= i <= self.size:  #@in-bounds
            raise IndexError(i)
        for k in range(self.size - 1, i - 1, -1):
            self.a[k + 1] = self.a[k]  #@in-shift
        self.a[i] = x  #@in-write
        self.size += 1  #@in-end

    def remove(self, i):  #@rm-begin
        if not 0 <= i < self.size:  #@rm-bounds
            raise IndexError(i)
        removed = self.a[i]  #@rm-take
        for k in range(i + 1, self.size):
            self.a[k - 1] = self.a[k]  #@rm-shift
        self.size -= 1  #@rm-size
        self.a[self.size] = None
        return removed  #@rm-end

    def append(self, x):  #@ap-begin
        if self.size == len(self.a):  #@ap-full
            raise OverflowError("full")
        self.a[self.size] = x  #@ap-write
        self.size += 1  #@ap-end`,
  typescript: `
class IntArray {
  private a = new Int32Array(7); // συνεχόμενο μπλοκ, σταθερό μέγεθος
  private size = 0;

  get(i: number): number { //@rd-begin
    if (i < 0 || i >= this.size) throw new RangeError("index"); //@rd-bounds
    // διεύθυνση = αρχή + i * 4 //@rd-addr
    return this.a[i]; //@rd-read
  } //@rd-end

  indexOf(x: number): number { //@sr-begin
    for (let k = 0; k < this.size; k++) {
      if (this.a[k] === x) return k; //@sr-compare,sr-found
    }
    return -1; //@sr-missing
  } //@sr-end

  insert(i: number, x: number): void { //@in-begin
    if (this.size === this.a.length) throw new Error("full"); //@in-full
    if (i < 0 || i > this.size) throw new RangeError("index"); //@in-bounds
    for (let k = this.size - 1; k >= i; k--) {
      this.a[k + 1] = this.a[k]; //@in-shift
    }
    this.a[i] = x; this.size++; //@in-write
  } //@in-end

  remove(i: number): number { //@rm-begin
    if (i < 0 || i >= this.size) throw new RangeError("index"); //@rm-bounds
    const removed = this.a[i]; //@rm-take
    for (let k = i + 1; k < this.size; k++) {
      this.a[k - 1] = this.a[k]; //@rm-shift
    }
    this.size--; //@rm-size
    return removed;
  } //@rm-end

  append(x: number): void { //@ap-begin
    if (this.size === this.a.length) throw new Error("full"); //@ap-full
    this.a[this.size++] = x; //@ap-write
  } //@ap-end
}`,
  pseudocode: `
get(i): //@rd-begin
    αν i < 0 ή i ≥ size: σφάλμα ορίων //@rd-bounds
    διεύθυνση ← αρχή + i × μέγεθος κελιού //@rd-addr
    επίστρεψε A[i] //@rd-read,rd-end

indexOf(x): //@sr-begin
    για k από 0 έως size − 1:
        αν A[k] = x: επίστρεψε k //@sr-compare,sr-found
    επίστρεψε −1 //@sr-missing,sr-end

insert(i, x): //@in-begin
    αν size = χωρητικότητα: σφάλμα «γεμάτος» //@in-full
    αν i < 0 ή i > size: σφάλμα ορίων //@in-bounds
    για k από size − 1 κάτω έως i:
        A[k + 1] ← A[k] //@in-shift
    A[i] ← x;  size ← size + 1 //@in-write,in-end

remove(i): //@rm-begin
    αν i < 0 ή i ≥ size: σφάλμα ορίων //@rm-bounds
    removed ← A[i] //@rm-take
    για k από i + 1 έως size − 1:
        A[k − 1] ← A[k] //@rm-shift
    size ← size − 1;  επίστρεψε removed //@rm-size,rm-end

append(x): //@ap-begin
    αν size = χωρητικότητα: σφάλμα «γεμάτος» //@ap-full
    A[size] ← x;  size ← size + 1 //@ap-write,ap-end`,
};

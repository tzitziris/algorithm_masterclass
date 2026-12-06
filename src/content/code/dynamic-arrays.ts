import type { CodeSample } from "@/lib/code/types";

/**
 * A growable list on top of a fixed array (like ArrayList), with doubling.
 * Markers: dy-* (append + grow trace lines).
 */
export const dynamicCode: CodeSample = {
  java: `
class IntList {
    private int[] a = new int[3];  // το τρέχον μπλοκ
    private int size = 0;

    void append(int x) { //@dy-begin
        if (size == a.length) grow();  // γεμάτος: πρώτα μεγαλώνουμε //@dy-full
        a[size++] = x;                 // O(1) //@dy-write
    }

    private void grow() {
        int[] bigger = new int[a.length * 2];  // νέο μπλοκ, διπλάσιο //@dy-alloc
        for (int k = 0; k < size; k++) {
            bigger[k] = a[k];                  // ίδιο index //@dy-copy
        }
        a = bigger;  // το παλιό μπλοκ το μαζεύει ο GC //@dy-swap
    } //@dy-end

    int get(int i) { return a[i]; }  // ακόμη O(1)
}`,
  python: `
class IntList:
    def __init__(self):
        self.a = [None] * 3  # το τρέχον μπλοκ
        self.size = 0

    def append(self, x):  #@dy-begin
        if self.size == len(self.a):  #@dy-full
            self._grow()
        self.a[self.size] = x  #@dy-write
        self.size += 1

    def _grow(self):
        bigger = [None] * (len(self.a) * 2)  #@dy-alloc
        for k in range(self.size):
            bigger[k] = self.a[k]  #@dy-copy
        self.a = bigger  #@dy-swap,dy-end`,
  typescript: `
class IntList {
  private a = new Int32Array(3); // το τρέχον μπλοκ
  private size = 0;

  append(x: number): void { //@dy-begin
    if (this.size === this.a.length) this.grow(); //@dy-full
    this.a[this.size++] = x; //@dy-write
  }

  private grow(): void {
    const bigger = new Int32Array(this.a.length * 2); //@dy-alloc
    bigger.set(this.a.subarray(0, this.size)); // αντιγραφή όλου του μπλοκ //@dy-copy
    this.a = bigger; //@dy-swap
  } //@dy-end
}`,
  pseudocode: `
append(x): //@dy-begin
    αν size = capacity: //@dy-full
        grow()
    A[size] ← x;  size ← size + 1 //@dy-write

grow():
    B ← νέος πίνακας με 2 × capacity κελιά //@dy-alloc
    για k από 0 έως size − 1:
        B[k] ← A[k] //@dy-copy
    A ← B   (το παλιό μπλοκ αφήνεται) //@dy-swap,dy-end`,
};

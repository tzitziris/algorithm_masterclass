import type { CodeSample } from "@/lib/code/types";

/**
 * Fixed-capacity queue on a circular array.
 * Markers: rb-* (fields), en-* (enqueue), dq-* (dequeue), pt-* (put: overwrite the oldest).
 */
export const ringCode: CodeSample = {
  java: `
class RingBuffer { //@rb-begin
    private final int[] data;
    private int head = 0;                   // από εδώ φεύγει το παλιότερο
    private int tail = 0;                   // εδώ γράφεται το επόμενο
    private int size = 0;

    RingBuffer(int capacity) { data = new int[capacity]; } //@rb-end

    void enqueue(int x) { //@en-begin
        if (size == data.length) throw new IllegalStateException("γεμάτος"); //@en-full
        data[tail] = x; //@en-write
        tail = (tail + 1) % data.length;    // μετά το τέλος, η αρχή //@en-tail
        size++;
    } //@en-end

    int dequeue() { //@dq-begin
        if (size == 0) throw new NoSuchElementException("άδειος"); //@dq-empty
        int x = data[head]; //@dq-read
        head = (head + 1) % data.length; //@dq-head
        size--;
        return x;
    } //@dq-end

    // Κρατά τα πιο πρόσφατα: αν είναι γεμάτος, σβήνει το παλιότερο
    void put(int x) { //@pt-begin
        boolean full = size == data.length;
        data[tail] = x; //@pt-write
        tail = (tail + 1) % data.length; //@pt-tail
        if (full) head = tail;              // το παλιότερο χάθηκε //@pt-head
        else size++;
    } //@pt-end
}`,
  python: `
class RingBuffer:  #@rb-begin
    def __init__(self, capacity):
        self.data = [None] * capacity
        self.head = 0  # από εδώ φεύγει το παλιότερο
        self.tail = 0  # εδώ γράφεται το επόμενο
        self.size = 0  #@rb-end

    def enqueue(self, x):  #@en-begin
        if self.size == len(self.data):
            raise OverflowError("γεμάτος")  #@en-full
        self.data[self.tail] = x  #@en-write
        self.tail = (self.tail + 1) % len(self.data)  # μετά το τέλος, η αρχή  #@en-tail
        self.size += 1  #@en-end

    def dequeue(self):  #@dq-begin
        if self.size == 0:
            raise IndexError("άδειος")  #@dq-empty
        x = self.data[self.head]  #@dq-read
        self.head = (self.head + 1) % len(self.data)  #@dq-head
        self.size -= 1
        return x  #@dq-end

    # Κρατά τα πιο πρόσφατα: αν είναι γεμάτος, σβήνει το παλιότερο
    def put(self, x):  #@pt-begin
        full = self.size == len(self.data)
        self.data[self.tail] = x  #@pt-write
        self.tail = (self.tail + 1) % len(self.data)  #@pt-tail
        if full:
            self.head = self.tail  # το παλιότερο χάθηκε  #@pt-head
        else:
            self.size += 1  #@pt-end`,
  typescript: `
class RingBuffer { //@rb-begin
  private data: number[];
  private head = 0;                       // από εδώ φεύγει το παλιότερο
  private tail = 0;                       // εδώ γράφεται το επόμενο
  private size = 0;

  constructor(capacity: number) { this.data = new Array(capacity); } //@rb-end

  enqueue(x: number): void { //@en-begin
    if (this.size === this.data.length) throw new Error("γεμάτος"); //@en-full
    this.data[this.tail] = x; //@en-write
    this.tail = (this.tail + 1) % this.data.length; // μετά το τέλος, η αρχή //@en-tail
    this.size++;
  } //@en-end

  dequeue(): number { //@dq-begin
    if (this.size === 0) throw new Error("άδειος"); //@dq-empty
    const x = this.data[this.head]; //@dq-read
    this.head = (this.head + 1) % this.data.length; //@dq-head
    this.size--;
    return x;
  } //@dq-end

  // Κρατά τα πιο πρόσφατα: αν είναι γεμάτος, σβήνει το παλιότερο
  put(x: number): void { //@pt-begin
    const full = this.size === this.data.length;
    this.data[this.tail] = x; //@pt-write
    this.tail = (this.tail + 1) % this.data.length; //@pt-tail
    if (full) this.head = this.tail;      // το παλιότερο χάθηκε //@pt-head
    else this.size++;
  } //@pt-end
}`,
  pseudocode: `
πίνακας data σταθερού μήκους cap //@rb-begin
head ← 0 (φεύγει), tail ← 0 (γράφεται), size ← 0 //@rb-end

enqueue(x): //@en-begin
    αν size = cap: σφάλμα «γεμάτος» //@en-full
    data[tail] ← x //@en-write
    tail ← (tail + 1) mod cap //@en-tail
    size ← size + 1 //@en-end

dequeue(): //@dq-begin
    αν size = 0: σφάλμα «άδειος» //@dq-empty
    x ← data[head] //@dq-read
    head ← (head + 1) mod cap //@dq-head
    size ← size − 1;  επίστρεψε x //@dq-end

put(x), κρατά τα πιο πρόσφατα: //@pt-begin
    γεμάτος ← (size = cap)
    data[tail] ← x //@pt-write
    tail ← (tail + 1) mod cap //@pt-tail
    αν γεμάτος: head ← tail //@pt-head
    αλλιώς: size ← size + 1 //@pt-end`,
};

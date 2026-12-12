import type { CodeSample } from "@/lib/code/types";

/**
 * Deque on a growing circular array, and the palindrome check that uses one.
 * Markers: dk-* (fields), af/al (addFirst/addLast), rf/rl (removeFirst/removeLast),
 * kf/kl (peeks), pl-* (palindrome).
 */
export const dequeCode: CodeSample = {
  java: `
class IntDeque { //@dk-begin
    private int[] data = new int[8];
    private int head = 0;                   // το πρώτο στοιχείο
    private int size = 0;                   // το τελευταίο: (head + size - 1) % length //@dk-end

    void addFirst(int x) { //@af-begin
        if (size == data.length) grow(); //@af-grow
        head = (head - 1 + data.length) % data.length; // ένα βήμα πίσω //@af-head
        data[head] = x; //@af-write
        size++;
    } //@af-end

    void addLast(int x) { //@al-begin
        if (size == data.length) grow(); //@al-grow
        int cell = (head + size) % data.length; //@al-cell
        data[cell] = x; //@al-write
        size++;
    } //@al-end

    int removeFirst() { //@rf-begin
        if (size == 0) throw new NoSuchElementException(); //@rf-empty
        int x = data[head]; //@rf-read
        head = (head + 1) % data.length; //@rf-head
        size--;
        return x;
    } //@rf-end

    int removeLast() { //@rl-begin
        if (size == 0) throw new NoSuchElementException(); //@rl-empty
        int x = data[(head + size - 1) % data.length]; //@rl-read
        size--; //@rl-size
        return x;
    } //@rl-end

    int peekFirst() { return data[head]; } //@kf-begin,kf-peek,kf-end
    int peekLast()  { return data[(head + size - 1) % data.length]; } //@kl-begin,kl-peek,kl-end

    private void grow() {                   // αντιγραφή με τη σειρά του deque
        int[] bigger = new int[data.length * 2];
        for (int i = 0; i < size; i++) bigger[i] = data[(head + i) % data.length];
        data = bigger;
        head = 0;
    }
}

boolean isPalindrome(String word) { //@pl-begin
    Deque<Character> d = new ArrayDeque<>();
    for (char c : word.toCharArray()) d.addLast(c); //@pl-fill
    while (d.size() > 1) {
        char a = d.removeFirst(); //@pl-front
        char b = d.removeLast(); //@pl-back
        if (a != b) return false; //@pl-cmp
    }
    return true;                            // έμεινε το πολύ ένα //@pl-yes
} //@pl-end`,
  python: `
class IntDeque:  #@dk-begin
    def __init__(self):
        self.data = [None] * 8
        self.head = 0  # το πρώτο στοιχείο
        self.size = 0  #@dk-end

    def add_first(self, x):  #@af-begin
        if self.size == len(self.data):
            self.grow()  #@af-grow
        self.head = (self.head - 1) % len(self.data)  # ένα βήμα πίσω  #@af-head
        self.data[self.head] = x  #@af-write
        self.size += 1  #@af-end

    def add_last(self, x):  #@al-begin
        if self.size == len(self.data):
            self.grow()  #@al-grow
        cell = (self.head + self.size) % len(self.data)  #@al-cell
        self.data[cell] = x  #@al-write
        self.size += 1  #@al-end

    def remove_first(self):  #@rf-begin
        if self.size == 0:
            raise IndexError("άδειο deque")  #@rf-empty
        x = self.data[self.head]  #@rf-read
        self.head = (self.head + 1) % len(self.data)  #@rf-head
        self.size -= 1
        return x  #@rf-end

    def remove_last(self):  #@rl-begin
        if self.size == 0:
            raise IndexError("άδειο deque")  #@rl-empty
        x = self.data[(self.head + self.size - 1) % len(self.data)]  #@rl-read
        self.size -= 1  #@rl-size
        return x  #@rl-end

    def peek_first(self):  #@kf-begin
        return self.data[self.head]  #@kf-peek,kf-end

    def peek_last(self):  #@kl-begin
        return self.data[(self.head + self.size - 1) % len(self.data)]  #@kl-peek,kl-end

    def grow(self):  # αντιγραφή με τη σειρά του deque
        n = len(self.data)
        live = [self.data[(self.head + i) % n] for i in range(self.size)]
        self.data = live + [None] * (2 * n - self.size)
        self.head = 0

def is_palindrome(word):  #@pl-begin
    d = deque(word)  # collections.deque  #@pl-fill
    while len(d) > 1:
        a = d.popleft()  #@pl-front
        b = d.pop()  #@pl-back
        if a != b:
            return False  #@pl-cmp
    return True  # έμεινε το πολύ ένα  #@pl-yes,pl-end`,
  typescript: `
class IntDeque { //@dk-begin
  private data: number[] = new Array(8);
  private head = 0;                       // το πρώτο στοιχείο
  private size = 0; //@dk-end

  addFirst(x: number): void { //@af-begin
    if (this.size === this.data.length) this.grow(); //@af-grow
    this.head = (this.head - 1 + this.data.length) % this.data.length; //@af-head
    this.data[this.head] = x; //@af-write
    this.size++;
  } //@af-end

  addLast(x: number): void { //@al-begin
    if (this.size === this.data.length) this.grow(); //@al-grow
    const cell = (this.head + this.size) % this.data.length; //@al-cell
    this.data[cell] = x; //@al-write
    this.size++;
  } //@al-end

  removeFirst(): number { //@rf-begin
    if (this.size === 0) throw new Error("άδειο deque"); //@rf-empty
    const x = this.data[this.head]; //@rf-read
    this.head = (this.head + 1) % this.data.length; //@rf-head
    this.size--;
    return x;
  } //@rf-end

  removeLast(): number { //@rl-begin
    if (this.size === 0) throw new Error("άδειο deque"); //@rl-empty
    const x = this.data[(this.head + this.size - 1) % this.data.length]; //@rl-read
    this.size--; //@rl-size
    return x;
  } //@rl-end

  peekFirst(): number { return this.data[this.head]; } //@kf-begin,kf-peek,kf-end
  peekLast(): number { return this.data[(this.head + this.size - 1) % this.data.length]; } //@kl-begin,kl-peek,kl-end

  private grow(): void {                  // αντιγραφή με τη σειρά του deque
    const n = this.data.length;
    const bigger: number[] = new Array(n * 2);
    for (let i = 0; i < this.size; i++) bigger[i] = this.data[(this.head + i) % n];
    this.data = bigger;
    this.head = 0;
  }
}

function isPalindrome(word: string): boolean { //@pl-begin
  const d = [...word];                    // πίνακας στη θέση του deque, για συντομία //@pl-fill
  let first = 0, last = d.length - 1;
  while (first < last) {
    const a = d[first++]; //@pl-front
    const b = d[last--]; //@pl-back
    if (a !== b) return false; //@pl-cmp
  }
  return true;                            // έμεινε το πολύ ένα //@pl-yes
} //@pl-end`,
  pseudocode: `
κυκλικός πίνακας data, head, size //@dk-begin
πρώτο: data[head], τελευταίο: data[(head + size − 1) mod cap] //@dk-end

addFirst(x): //@af-begin
    αν size = cap: μεγάλωσε τον πίνακα //@af-grow
    head ← (head − 1 + cap) mod cap //@af-head
    data[head] ← x;  size ← size + 1 //@af-write,af-end

addLast(x): //@al-begin
    αν size = cap: μεγάλωσε τον πίνακα //@al-grow
    κελί ← (head + size) mod cap //@al-cell
    data[κελί] ← x;  size ← size + 1 //@al-write,al-end

removeFirst(): //@rf-begin
    αν size = 0: σφάλμα //@rf-empty
    x ← data[head] //@rf-read
    head ← (head + 1) mod cap;  size ← size − 1 //@rf-head
    επίστρεψε x //@rf-end

removeLast(): //@rl-begin
    αν size = 0: σφάλμα //@rl-empty
    x ← data[(head + size − 1) mod cap] //@rl-read
    size ← size − 1 //@rl-size
    επίστρεψε x //@rl-end

peekFirst(): επίστρεψε data[head] //@kf-begin,kf-peek,kf-end
peekLast(): επίστρεψε data[(head + size − 1) mod cap] //@kl-begin,kl-peek,kl-end

παλίνδρομο(λέξη): //@pl-begin
    βάλε κάθε γράμμα με addLast //@pl-fill
    όσο μένουν πάνω από ένα:
        a ← removeFirst() //@pl-front
        b ← removeLast() //@pl-back
        αν a ≠ b: επίστρεψε όχι //@pl-cmp
    επίστρεψε ναι //@pl-yes,pl-end`,
};

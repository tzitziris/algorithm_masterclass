import type { CodeSample } from "@/lib/code/types";

/** Stack on top of an array. Markers: st-* (fields), ps-* (push), pp-* (pop), pk-* (peek). */
export const stackCode: CodeSample = {
  java: `
class ArrayStack { //@st-begin
    private int[] data = new int[4];
    private int size = 0;                  // πόσα στοιχεία· η κορυφή είναι data[size - 1]

    boolean isEmpty() { return size == 0; } //@st-end

    void push(int x) { //@ps-begin
        if (size == data.length)           // γεμάτος: διπλασιασμός
            data = Arrays.copyOf(data, size * 2); //@ps-grow
        data[size++] = x;                  // πάνω-πάνω //@ps-push
    } //@ps-end

    int pop() { //@pp-begin
        if (size == 0)
            throw new NoSuchElementException("άδεια στοίβα"); //@pp-underflow
        return data[--size];               // βγαίνει η κορυφή //@pp-pop
    } //@pp-end

    int peek() { //@pk-begin
        if (size == 0) throw new NoSuchElementException();
        return data[size - 1];             // κοιτάς, δεν βγάζεις //@pk-peek
    } //@pk-end
}`,
  python: `
class ArrayStack:  #@st-begin
    def __init__(self):
        self.data = [None] * 4
        self.size = 0  # η κορυφή είναι data[size - 1]

    def is_empty(self):
        return self.size == 0  #@st-end

    def push(self, x):  #@ps-begin
        if self.size == len(self.data):  # γεμάτος: διπλασιασμός
            self.data = self.data + [None] * self.size  #@ps-grow
        self.data[self.size] = x
        self.size += 1  # πάνω-πάνω  #@ps-push,ps-end

    def pop(self):  #@pp-begin
        if self.size == 0:
            raise IndexError("άδεια στοίβα")  #@pp-underflow
        self.size -= 1
        return self.data[self.size]  # βγαίνει η κορυφή  #@pp-pop,pp-end

    def peek(self):  #@pk-begin
        if self.size == 0:
            raise IndexError("άδεια στοίβα")
        return self.data[self.size - 1]  # κοιτάς, δεν βγάζεις  #@pk-peek,pk-end`,
  typescript: `
class ArrayStack { //@st-begin
  private data: number[] = new Array(4);
  private size = 0;                      // η κορυφή είναι data[size - 1]

  isEmpty(): boolean { return this.size === 0; } //@st-end

  push(x: number): void { //@ps-begin
    if (this.size === this.data.length)  // γεμάτος: διπλασιασμός
      this.data = [...this.data, ...new Array(this.size)]; //@ps-grow
    this.data[this.size++] = x;          // πάνω-πάνω //@ps-push
  } //@ps-end

  pop(): number { //@pp-begin
    if (this.size === 0) throw new Error("άδεια στοίβα"); //@pp-underflow
    return this.data[--this.size];       // βγαίνει η κορυφή //@pp-pop
  } //@pp-end

  peek(): number { //@pk-begin
    if (this.size === 0) throw new Error("άδεια στοίβα");
    return this.data[this.size - 1];     // κοιτάς, δεν βγάζεις //@pk-peek
  } //@pk-end
}`,
  pseudocode: `
στοίβα: πίνακας data, μετρητής size //@st-begin
κορυφή = data[size − 1];  άδεια όταν size = 0 //@st-end

push(x): //@ps-begin
    αν size = μήκος(data): διπλασίασε τον πίνακα //@ps-grow
    data[size] ← x;  size ← size + 1 //@ps-push,ps-end

pop(): //@pp-begin
    αν size = 0: σφάλμα «άδεια στοίβα» //@pp-underflow
    size ← size − 1;  επίστρεψε data[size] //@pp-pop,pp-end

peek(): //@pk-begin
    αν size = 0: σφάλμα
    επίστρεψε data[size − 1] //@pk-peek,pk-end`,
};

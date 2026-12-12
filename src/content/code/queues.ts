import type { CodeSample } from "@/lib/code/types";

/**
 * Linked queue with front and rear, plus the naive array dequeue.
 * Markers: qu-* (fields), en-* (enqueue), dq-* (dequeue), pk-* (peek), ar-* (array version).
 */
export const queueCode: CodeSample = {
  java: `
class LinkedQueue { //@qu-begin
    private static class Node { int value; Node next; Node(int v) { value = v; } }
    private Node front;                     // φεύγει πρώτος
    private Node rear;                      // ήρθε τελευταίος

    boolean isEmpty() { return front == null; } //@qu-end

    void enqueue(int x) { //@en-begin
        Node node = new Node(x);
        if (rear == null) front = node;     // η ουρά ήταν άδεια //@en-first
        else rear.next = node;              // πίσω από τον τελευταίο //@en-link
        rear = node; //@en-rear
    } //@en-end

    int dequeue() { //@dq-begin
        if (front == null) throw new NoSuchElementException(); //@dq-empty
        int x = front.value; //@dq-take
        front = front.next;                 // ο επόμενος στη σειρά //@dq-front
        if (front == null) rear = null;     // άδειασε //@dq-clear
        return x;
    } //@dq-end

    int peek() { //@pk-begin
        if (front == null) throw new NoSuchElementException(); //@pk-empty
        return front.value;                 // κοιτάς, δεν βγάζεις //@pk-peek
    } //@pk-end
}

// Με απλό πίνακα: ο πρώτος πάντα στη θέση 0
int dequeueFromArray() { //@ar-begin
    if (size == 0) throw new NoSuchElementException(); //@ar-empty
    int x = data[0]; //@ar-take
    for (int i = 1; i < size; i++)
        data[i - 1] = data[i];              // όλοι ένα βήμα μπροστά //@ar-shift
    size--; //@ar-size
    return x;
} //@ar-end`,
  python: `
class Node:
    def __init__(self, value):
        self.value, self.next = value, None

class LinkedQueue:  #@qu-begin
    def __init__(self):
        self.front = None  # φεύγει πρώτος
        self.rear = None  # ήρθε τελευταίος  #@qu-end

    def enqueue(self, x):  #@en-begin
        node = Node(x)
        if self.rear is None:
            self.front = node  # η ουρά ήταν άδεια  #@en-first
        else:
            self.rear.next = node  # πίσω από τον τελευταίο  #@en-link
        self.rear = node  #@en-rear,en-end

    def dequeue(self):  #@dq-begin
        if self.front is None:
            raise IndexError("άδεια ουρά")  #@dq-empty
        x = self.front.value  #@dq-take
        self.front = self.front.next  # ο επόμενος στη σειρά  #@dq-front
        if self.front is None:
            self.rear = None  # άδειασε  #@dq-clear
        return x  #@dq-end

    def peek(self):  #@pk-begin
        if self.front is None:
            raise IndexError("άδεια ουρά")  #@pk-empty
        return self.front.value  # κοιτάς, δεν βγάζεις  #@pk-peek,pk-end

# Με απλή λίστα: ο πρώτος πάντα στη θέση 0
def dequeue_from_array(data):  #@ar-begin
    if not data:
        raise IndexError("άδεια ουρά")  #@ar-empty
    x = data[0]  #@ar-take
    for i in range(1, len(data)):
        data[i - 1] = data[i]  # όλοι ένα βήμα μπροστά  #@ar-shift
    data.pop()  #@ar-size
    return x  #@ar-end`,
  typescript: `
class QNode {
  next: QNode | null = null;
  constructor(public value: number) {}
}

class LinkedQueue { //@qu-begin
  private front: QNode | null = null;     // φεύγει πρώτος
  private rear: QNode | null = null;      // ήρθε τελευταίος

  isEmpty(): boolean { return this.front === null; } //@qu-end

  enqueue(x: number): void { //@en-begin
    const node = new QNode(x);
    if (this.rear === null) this.front = node; // η ουρά ήταν άδεια //@en-first
    else this.rear.next = node;           // πίσω από τον τελευταίο //@en-link
    this.rear = node; //@en-rear
  } //@en-end

  dequeue(): number { //@dq-begin
    if (this.front === null) throw new Error("άδεια ουρά"); //@dq-empty
    const x = this.front.value; //@dq-take
    this.front = this.front.next;         // ο επόμενος στη σειρά //@dq-front
    if (this.front === null) this.rear = null; // άδειασε //@dq-clear
    return x;
  } //@dq-end

  peek(): number { //@pk-begin
    if (this.front === null) throw new Error("άδεια ουρά"); //@pk-empty
    return this.front.value;              // κοιτάς, δεν βγάζεις //@pk-peek
  } //@pk-end
}

// Με απλό πίνακα: ο πρώτος πάντα στη θέση 0
function dequeueFromArray(data: number[]): number { //@ar-begin
  if (data.length === 0) throw new Error("άδεια ουρά"); //@ar-empty
  const x = data[0]; //@ar-take
  for (let i = 1; i < data.length; i++)
    data[i - 1] = data[i];                // όλοι ένα βήμα μπροστά //@ar-shift
  data.length--; //@ar-size
  return x;
} //@ar-end`,
  pseudocode: `
ουρά: δείκτες front (φεύγει πρώτος), rear (ήρθε τελευταίος) //@qu-begin
άδεια όταν front = null //@qu-end

enqueue(x): //@en-begin
    κόμβος ← νέος κόμβος με τιμή x
    αν rear = null: front ← κόμβος //@en-first
    αλλιώς: rear.next ← κόμβος //@en-link
    rear ← κόμβος //@en-rear,en-end

dequeue(): //@dq-begin
    αν front = null: σφάλμα «άδεια ουρά» //@dq-empty
    x ← front.value //@dq-take
    front ← front.next //@dq-front
    αν front = null: rear ← null //@dq-clear
    επίστρεψε x //@dq-end

peek(): //@pk-begin
    αν front = null: σφάλμα //@pk-empty
    επίστρεψε front.value //@pk-peek,pk-end

dequeue από πίνακα: //@ar-begin
    αν size = 0: σφάλμα //@ar-empty
    x ← data[0] //@ar-take
    για i = 1 … size − 1: data[i − 1] ← data[i] //@ar-shift
    size ← size − 1 //@ar-size
    επίστρεψε x //@ar-end`,
};

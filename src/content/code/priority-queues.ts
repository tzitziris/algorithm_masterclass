import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: pu-* (push), po-* (pop), up-* and dn-* (sift up and down), ch-*
 * (change of priority through the map of places), lz-* (the lazy way: a new
 * entry, the old one skipped), ev-* (events in order of time).
 */
export const pqCode: CodeSample = {
  java: `
record Patient(String name, int priority, long seq) {}

class Triage {
    // πρώτα η προτεραιότητα, σε ισοπαλία ποιος ήρθε πρώτος
    static final Comparator<Patient> ORDER =
        Comparator.comparingInt(Patient::priority).thenComparingLong(Patient::seq);
    final List<Patient> a = new ArrayList<>();
    final Map<String, Integer> where = new HashMap<>();   // όνομα → θέση
    long arrivals = 0;

    boolean first(int i, int j) { return ORDER.compare(a.get(i), a.get(j)) < 0; }
    void swap(int i, int j) {
        Collections.swap(a, i, j);
        where.put(a.get(i).name(), i);
        where.put(a.get(j).name(), j);
    }
    Patient peek() { return a.isEmpty() ? null : a.get(0); }   // O(1)

    void push(String name, int priority) { //@pu-begin
        a.add(new Patient(name, priority, ++arrivals)); //@pu-add
        where.put(name, a.size() - 1);
        siftUp(a.size() - 1);
    } //@pu-done,pu-end

    Patient pop() { //@po-begin
        Patient top = a.get(0);                // ο πρώτος της ουράς //@po-take
        Patient last = a.remove(a.size() - 1);
        where.remove(top.name());
        if (!a.isEmpty()) {
            a.set(0, last);                    // ο τελευταίος στην κορυφή //@po-last
            where.put(last.name(), 0);
            siftDown(0);
        }
        return top; //@po-done
    } //@po-end

    void change(String name, int priority) { //@ch-begin
        int i = where.get(name);               // O(1), χωρίς αναζήτηση //@ch-find
        Patient old = a.get(i);
        a.set(i, new Patient(name, priority, old.seq())); //@ch-set
        if (priority < old.priority()) siftUp(i); else siftDown(i);
    } //@ch-end

    void siftUp(int i) { //@up-begin
        while (i > 0 && first(i, (i - 1) / 2)) { //@up-cmp
            swap(i, (i - 1) / 2); //@up-swap
            i = (i - 1) / 2;
        }
    } //@up-stop,up-end
    void siftDown(int i) { //@dn-begin
        while (2 * i + 1 < a.size()) { //@dn-leaf
            int c = 2 * i + 1;
            if (c + 1 < a.size() && first(c + 1, c)) c++; //@dn-pick
            if (!first(c, i)) break; //@dn-stop
            swap(i, c); //@dn-swap
            i = c;
        }
    } //@dn-end
}

// Με την PriorityQueue της Java, που δεν ξέρει θέσεις: νέα εγγραφή αντί για αλλαγή
class LazyTriage { //@lz-begin
    final PriorityQueue<Patient> pq = new PriorityQueue<>(Triage.ORDER);
    final Map<String, Patient> live = new HashMap<>();    // η ισχύουσα εγγραφή κάθε ονόματος
    long arrivals = 0;

    void push(String name, int priority) { add(new Patient(name, priority, ++arrivals)); }
    void change(String name, int priority) {
        Patient old = live.get(name);
        add(new Patient(name, priority, old.seq()));       // η παλιά μένει μέσα //@lz-push
    }
    void add(Patient p) { live.put(p.name(), p); pq.add(p); }
    Patient pop() {
        while (!pq.isEmpty()) {
            Patient p = pq.poll();
            if (live.get(p.name()) == p) { live.remove(p.name()); return p; }
            // παλιά εγγραφή: την πετάμε και συνεχίζουμε //@lz-skip
        }
        return null;
    }
} //@lz-end

record Event(String name, int time) {}
// τα γεγονότα με σειρά χρόνου· ένα γεγονός μπορεί να προκαλέσει άλλα, αργότερα
static void simulate(PriorityQueue<Event> events, Function<Event, List<Event>> causes) { //@ev-begin
    while (!events.isEmpty()) {
        Event e = events.poll();               // το νωρίτερο: το ρολόι πηγαίνει εκεί //@ev-next
        for (Event next : causes.apply(e))
            events.add(next);                  // θα έρθει στη σειρά του //@ev-new
    }
} //@ev-end`,
  python: `
class Triage:
    def __init__(self):
        self.a = []          # (προτεραιότητα, σειρά άφιξης, όνομα)
        self.where = {}      # όνομα → θέση
        self.arrivals = 0

    def first(self, i, j):   # πρώτα η προτεραιότητα, μετά ποιος ήρθε πρώτος
        return self.a[i][:2] < self.a[j][:2]

    def swap(self, i, j):
        self.a[i], self.a[j] = self.a[j], self.a[i]
        self.where[self.a[i][2]] = i
        self.where[self.a[j][2]] = j

    def push(self, name, priority):  #@pu-begin
        self.arrivals += 1
        self.a.append((priority, self.arrivals, name))  #@pu-add
        self.where[name] = len(self.a) - 1
        self.sift_up(len(self.a) - 1)  #@pu-done,pu-end

    def pop(self):  #@po-begin
        top = self.a[0]  # ο πρώτος της ουράς  #@po-take
        last = self.a.pop()
        del self.where[top[2]]
        if self.a:
            self.a[0] = last  # ο τελευταίος στην κορυφή  #@po-last
            self.where[last[2]] = 0
            self.sift_down(0)
        return top  #@po-done,po-end

    def change(self, name, priority):  #@ch-begin
        i = self.where[name]  # O(1), χωρίς αναζήτηση  #@ch-find
        old = self.a[i]
        self.a[i] = (priority, old[1], name)  #@ch-set
        if priority < old[0]: self.sift_up(i)
        else: self.sift_down(i)  #@ch-end

    def sift_up(self, i):  #@up-begin
        while i > 0 and self.first(i, (i - 1) // 2):  #@up-cmp
            self.swap(i, (i - 1) // 2)  #@up-swap
            i = (i - 1) // 2  #@up-stop,up-end

    def sift_down(self, i):  #@dn-begin
        while 2 * i + 1 < len(self.a):  #@dn-leaf
            c = 2 * i + 1
            if c + 1 < len(self.a) and self.first(c + 1, c): c += 1  #@dn-pick
            if not self.first(c, i): break  #@dn-stop
            self.swap(i, c)  #@dn-swap
            i = c  #@dn-end

import heapq

# Με το heapq, που δεν ξέρει θέσεις: νέα εγγραφή αντί για αλλαγή
class LazyTriage:  #@lz-begin
    def __init__(self):
        self.pq, self.live, self.arrivals = [], {}, 0

    def push(self, name, priority):
        self.arrivals += 1
        self.add((priority, self.arrivals, name))

    def change(self, name, priority):
        old = self.live[name]
        self.add((priority, old[1], name))  # η παλιά μένει μέσα  #@lz-push

    def add(self, entry):
        self.live[entry[2]] = entry
        heapq.heappush(self.pq, entry)

    def pop(self):
        while self.pq:
            entry = heapq.heappop(self.pq)
            if self.live.get(entry[2]) is entry:
                del self.live[entry[2]]
                return entry
            # παλιά εγγραφή: την πετάμε και συνεχίζουμε  #@lz-skip
        return None  #@lz-end

# τα γεγονότα με σειρά χρόνου· ένα γεγονός μπορεί να προκαλέσει άλλα, αργότερα
def simulate(events, causes):  #@ev-begin
    heapq.heapify(events)  # (χρόνος, όνομα)
    while events:
        e = heapq.heappop(events)  # το νωρίτερο  #@ev-next
        for nxt in causes(e):
            heapq.heappush(events, nxt)  # θα έρθει στη σειρά του  #@ev-new,ev-end`,
  typescript: `
interface Patient { name: string; priority: number; seq: number }
// πρώτα η προτεραιότητα, σε ισοπαλία ποιος ήρθε πρώτος
const before = (x: Patient, y: Patient) =>
  x.priority < y.priority || (x.priority === y.priority && x.seq < y.seq);

class Triage {
  readonly a: Patient[] = [];
  readonly where = new Map<string, number>();   // όνομα → θέση
  private arrivals = 0;

  first(i: number, j: number) { return before(this.a[i], this.a[j]); }
  swap(i: number, j: number) {
    [this.a[i], this.a[j]] = [this.a[j], this.a[i]];
    this.where.set(this.a[i].name, i);
    this.where.set(this.a[j].name, j);
  }
  peek() { return this.a[0]; }                  // O(1)

  push(name: string, priority: number) { //@pu-begin
    this.a.push({ name, priority, seq: ++this.arrivals }); //@pu-add
    this.where.set(name, this.a.length - 1);
    this.siftUp(this.a.length - 1);
  } //@pu-done,pu-end

  pop(): Patient | undefined { //@po-begin
    const top = this.a[0];                      // ο πρώτος της ουράς //@po-take
    const last = this.a.pop();
    if (top) this.where.delete(top.name);
    if (this.a.length && last) {
      this.a[0] = last;                         // ο τελευταίος στην κορυφή //@po-last
      this.where.set(last.name, 0);
      this.siftDown(0);
    }
    return top; //@po-done
  } //@po-end

  change(name: string, priority: number) { //@ch-begin
    const i = this.where.get(name)!;            // O(1), χωρίς αναζήτηση //@ch-find
    const old = this.a[i];
    this.a[i] = { ...old, priority }; //@ch-set
    if (priority < old.priority) this.siftUp(i);
    else this.siftDown(i);
  } //@ch-end

  siftUp(i: number) { //@up-begin
    while (i > 0 && this.first(i, (i - 1) >> 1)) { //@up-cmp
      this.swap(i, (i - 1) >> 1); //@up-swap
      i = (i - 1) >> 1;
    }
  } //@up-stop,up-end
  siftDown(i: number) { //@dn-begin
    while (2 * i + 1 < this.a.length) { //@dn-leaf
      let c = 2 * i + 1;
      if (c + 1 < this.a.length && this.first(c + 1, c)) c++; //@dn-pick
      if (!this.first(c, i)) break; //@dn-stop
      this.swap(i, c); //@dn-swap
      i = c;
    }
  } //@dn-end
}

// Χωρίς χάρτη θέσεων: νέα εγγραφή αντί για αλλαγή, και η παλιά αγνοείται
class LazyTriage { //@lz-begin
  private readonly heap = new Triage();         // μόνο push και pop
  private readonly live = new Map<string, number>();
  change(name: string, priority: number) {
    this.live.set(name, priority);
    this.heap.push(name + "#" + priority, priority); // η παλιά μένει μέσα //@lz-push
  }
  pop(): string | undefined {
    for (let p = this.heap.pop(); p; p = this.heap.pop()) {
      const [name, pri] = p.name.split("#");
      if (this.live.get(name) === Number(pri)) { this.live.delete(name); return name; }
      // παλιά εγγραφή: την πετάμε και συνεχίζουμε //@lz-skip
    }
    return undefined;
  }
} //@lz-end

// τα γεγονότα με σειρά χρόνου· ένα γεγονός μπορεί να προκαλέσει άλλα, αργότερα
function simulate(events: Triage, causes: (e: Patient) => [string, number][]) { //@ev-begin
  for (let e = events.pop(); e; e = events.pop()) { // το νωρίτερο //@ev-next
    for (const [name, time] of causes(e))
      events.push(name, time);                  // θα έρθει στη σειρά του //@ev-new
  }
} //@ev-end`,
  pseudocode: `
σύγκριση: πρώτα η προτεραιότητα, σε ισοπαλία η σειρά άφιξης

push(όνομα, p): //@pu-begin
    βάλε (p, άφιξη, όνομα) στο τέλος· θέση[όνομα] ← n − 1 //@pu-add
    siftUp(n − 1) //@pu-done,pu-end

pop(): //@po-begin
    top ← a[0] //@po-take
    a[0] ← a[n − 1]; n ← n − 1 //@po-last
    siftDown(0); επίστρεψε top //@po-done,po-end

change(όνομα, p): //@ch-begin
    i ← θέση[όνομα]            // O(1) //@ch-find
    a[i].p ← p //@ch-set
    αν μίκρυνε: siftUp(i), αλλιώς siftDown(i) //@ch-end

siftUp(i): //@up-begin
    όσο i > 0 και a[i] προηγείται του γονιού: //@up-cmp
        swap με τον γονιό, ενημέρωσε θέση[]; i ← γονιός //@up-swap
    τέλος //@up-stop,up-end

siftDown(i): //@dn-begin
    όσο το i έχει παιδιά: //@dn-leaf
        c ← το παιδί που προηγείται //@dn-pick
        αν το a[c] δεν προηγείται του a[i]: τέλος //@dn-stop
        swap(i, c), ενημέρωσε θέση[]; i ← c //@dn-swap,dn-end

lazy change(όνομα, p): //@lz-begin
    ισχύει[όνομα] ← νέα εγγραφή; push(νέα εγγραφή) //@lz-push
lazy pop():
    βγάλε εγγραφές ως ότου βρεις μία που ισχύει· τις άλλες πέτα τις //@lz-skip,lz-end

simulate(γεγονότα): //@ev-begin
    όσο υπάρχουν γεγονότα:
        e ← pop(): το νωρίτερο, το ρολόι πηγαίνει εκεί //@ev-next
        push κάθε γεγονός που προκαλεί το e //@ev-new,ev-end`,
};

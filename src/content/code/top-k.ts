import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: tk-* (the k biggest of a stream with a min-heap of size k), wr-*
 * (the trap: a max-heap of size k), fq-* (the k most frequent words), al-*
 * (all values at hand: a heap of everything, then k pops).
 */
export const topkCode: CodeSample = {
  java: `
// τα k μεγαλύτερα· για τα k μικρότερα: max-heap και x < heap.peek()
static List<Integer> topK(Iterable<Integer> stream, int k) { //@tk-begin
    PriorityQueue<Integer> heap = new PriorityQueue<>();   // min-heap: ο πιο αδύναμος πάνω
    for (int x : stream) { //@tk-loop
        if (heap.size() < k) heap.add(x);                    // γεμίζουμε //@tk-fill
        else if (x > heap.peek()) {                          // μία σύγκριση //@tk-cmp
            heap.poll();                                     // φεύγει ο πιο αδύναμος
            heap.add(x); //@tk-replace
        }
        // αλλιώς δεν μπαίνει στα k: το πετάμε //@tk-drop
    }
    List<Integer> out = new ArrayList<>();
    while (!heap.isEmpty()) out.add(0, heap.poll());         // ο πιο αδύναμος στο τέλος //@tk-sort
    return out; //@tk-done
} //@tk-end

// ΛΑΘΟΣ: max-heap με τα k. Η κορυφή είναι το καλύτερο, όχι το πιο αδύναμο
static void offerWrong(PriorityQueue<Integer> maxHeap, int x) { //@wr-begin
    // η κορυφή, maxHeap.peek(), δεν λέει αν το x πρέπει να μπει //@wr-peek
    Integer weakest = Collections.min(maxHeap);             // O(k): όλα ένα ένα //@wr-scan
    if (x > weakest) { maxHeap.remove(weakest); maxHeap.add(x); } //@wr-swap
} //@wr-end

static List<String> topKFrequent(List<String> words, int k) { //@fq-begin
    Map<String, Integer> count = new HashMap<>();
    for (String w : words) count.merge(w, 1, Integer::sum); //@fq-count
    PriorityQueue<String> heap = new PriorityQueue<>(Comparator.comparingInt(count::get));
    for (String w : count.keySet()) {
        heap.add(w); //@fq-add
        if (heap.size() > k) heap.poll();                   // φεύγει η λιγότερο συχνή //@fq-poll
    }
    List<String> out = new ArrayList<>();
    while (!heap.isEmpty()) out.add(0, heap.poll());
    return out; //@fq-done
} //@fq-end

// όλα τα δεδομένα είναι εδώ: max-heap από όλα σε O(n), και k φορές pop
static int[] topKAll(int[] a, int k) { //@al-begin
    for (int i = a.length / 2 - 1; i >= 0; i--) down(a, i, a.length); //@al-build
    int[] out = new int[Math.min(k, a.length)];
    for (int i = 0, n = a.length; i < out.length; i++) {
        out[i] = a[0];                                      // το μεγαλύτερο που έμεινε //@al-pop
        a[0] = a[--n];
        down(a, 0, n);
    }
    return out; //@al-done
} //@al-end
static void down(int[] a, int i, int n) {                   // sift down για max-heap
    while (2 * i + 1 < n) {
        int c = 2 * i + 1;
        if (c + 1 < n && a[c + 1] > a[c]) c++;
        if (a[i] >= a[c]) break;
        int t = a[i]; a[i] = a[c]; a[c] = t;
        i = c;
    }
}`,
  python: `
import heapq
from collections import Counter

# τα k μεγαλύτερα· για τα k μικρότερα: αρνητικές τιμές ή heapq.nsmallest
def top_k(stream, k):  #@tk-begin
    heap = []  # min-heap: ο πιο αδύναμος στη θέση 0
    for x in stream:  #@tk-loop
        if len(heap) < k:
            heapq.heappush(heap, x)  # γεμίζουμε  #@tk-fill
        elif x > heap[0]:  # μία σύγκριση  #@tk-cmp
            heapq.heapreplace(heap, x)  # pop και push μαζί  #@tk-replace
        # αλλιώς δεν μπαίνει στα k: το πετάμε  #@tk-drop
    out = []
    while heap:
        out.insert(0, heapq.heappop(heap))  # ο πιο αδύναμος στο τέλος  #@tk-sort
    return out  #@tk-done,tk-end

# ΛΑΘΟΣ: «max-heap» με τα k. Η κορυφή είναι το καλύτερο, όχι το πιο αδύναμο
def offer_wrong(neg_heap, x):  #@wr-begin
    # η κορυφή, -neg_heap[0], δεν λέει αν το x πρέπει να μπει  #@wr-peek
    weakest = max(neg_heap)  # O(k): όλα ένα ένα  #@wr-scan
    if x > -weakest:
        neg_heap.remove(weakest); heapq.heapify(neg_heap); heapq.heappush(neg_heap, -x)  #@wr-swap,wr-end

def top_k_frequent(words, k):  #@fq-begin
    count = Counter(words)  #@fq-count
    heap = []
    for w, c in count.items():
        heapq.heappush(heap, (c, w))  #@fq-add
        if len(heap) > k:
            heapq.heappop(heap)  # φεύγει η λιγότερο συχνή  #@fq-poll
    return [w for c, w in sorted(heap, reverse=True)]  #@fq-done,fq-end

# όλα τα δεδομένα είναι εδώ: heap από όλα σε O(n), και k φορές pop
def top_k_all(a, k):  #@al-begin
    heap = [-x for x in a]
    heapq.heapify(heap)  # O(n)  #@al-build
    return [-heapq.heappop(heap) for _ in range(min(k, len(heap)))]  #@al-pop,al-done,al-end`,
  typescript: `
// ελάχιστος heap πάνω σε πίνακα, όπως στο μάθημα των binary heaps
class MinHeap {
  readonly a: number[] = [];
  get size() { return this.a.length; }
  peek() { return this.a[0]; }
  push(x: number) {
    this.a.push(x);
    for (let i = this.a.length - 1; i > 0 && this.a[i] < this.a[(i - 1) >> 1]; i = (i - 1) >> 1)
      [this.a[i], this.a[(i - 1) >> 1]] = [this.a[(i - 1) >> 1], this.a[i]];
  }
  replaceTop(x: number) {                  // pop και push μαζί
    this.a[0] = x;
    for (let i = 0; ; ) {
      let c = 2 * i + 1;
      if (c >= this.a.length) break;
      if (c + 1 < this.a.length && this.a[c + 1] < this.a[c]) c++;
      if (this.a[i] <= this.a[c]) break;
      [this.a[i], this.a[c]] = [this.a[c], this.a[i]];
      i = c;
    }
  }
  pop() {
    const top = this.a[0], last = this.a.pop()!;
    if (this.a.length) this.replaceTop(last);
    return top;
  }
}

function topK(stream: Iterable<number>, k: number): number[] { //@tk-begin
  const heap = new MinHeap();              // ο πιο αδύναμος πάνω
  for (const x of stream) { //@tk-loop
    if (heap.size < k) heap.push(x);       // γεμίζουμε //@tk-fill
    else if (x > heap.peek())              // μία σύγκριση //@tk-cmp
      heap.replaceTop(x); //@tk-replace
    // αλλιώς δεν μπαίνει στα k: το πετάμε //@tk-drop
  }
  const out: number[] = [];
  while (heap.size) out.unshift(heap.pop()); //@tk-sort
  return out; //@tk-done
} //@tk-end

// ΛΑΘΟΣ: τα k με το μεγαλύτερο πάνω. Η κορυφή δεν λέει ποιο είναι το πιο αδύναμο
function offerWrong(kept: number[], x: number) { //@wr-begin
  // kept[0] είναι το καλύτερο: δεν βοηθά //@wr-peek
  const weakest = Math.min(...kept);       // O(k): όλα ένα ένα //@wr-scan
  if (x > weakest) kept.splice(kept.indexOf(weakest), 1, x); //@wr-swap
} //@wr-end

function topKFrequent(words: string[], k: number): string[] { //@fq-begin
  const count = new Map<string, number>();
  for (const w of words) count.set(w, (count.get(w) ?? 0) + 1); //@fq-count
  const heap: [number, string][] = [];     // (πλήθος, λέξη), το λιγότερο συχνό πάνω
  for (const [w, c] of count) {
    heap.push([c, w]); heap.sort((p, q) => p[0] - q[0]); // για συντομία· ένας heap θέλει O(log k) //@fq-add
    if (heap.length > k) heap.shift();     // φεύγει η λιγότερο συχνή //@fq-poll
  }
  return heap.reverse().map(([, w]) => w); //@fq-done
} //@fq-end

// όλα τα δεδομένα είναι εδώ: heap από όλα, και k φορές pop
function topKAll(a: number[], k: number): number[] { //@al-begin
  const heap = new MinHeap();
  for (const x of a) heap.push(-x);        // ή κατασκευή σε O(n) //@al-build
  const out: number[] = [];
  while (out.length < Math.min(k, a.length)) out.push(-heap.pop()); //@al-pop
  return out; //@al-done
} //@al-end`,
  pseudocode: `
topK(ροή, k):                          // για τα k μικρότερα: max-heap //@tk-begin
    heap ← άδειος min-heap
    για κάθε x της ροής: //@tk-loop
        αν |heap| < k: push(x) //@tk-fill
        αλλιώς αν x > peek(): //@tk-cmp
            αντικατέστησε την κορυφή με x, sift down //@tk-replace
        αλλιώς: πέτα το x //@tk-drop
    βγάλε όλα με pop, από το τέλος προς την αρχή //@tk-sort
    επίστρεψε την απάντηση //@tk-done,tk-end

ΛΑΘΟΣ: τα k σε max-heap //@wr-begin
    η κορυφή είναι το καλύτερο: δεν λέει τίποτα για το x //@wr-peek
    βρες το πιο αδύναμο κοιτάζοντας και τα k: O(k) //@wr-scan
    αν x το ξεπερνά, αντικατέστησέ το //@wr-swap,wr-end

topKFrequent(λέξεις, k): //@fq-begin
    μέτρησε κάθε λέξη σε HashMap //@fq-count
    για κάθε λέξη: push(πλήθος, λέξη) //@fq-add
        αν |heap| > k: pop() //@fq-poll
    επίστρεψε τις λέξεις του heap, από τη συχνότερη //@fq-done,fq-end

topKAll(πίνακας, k): //@al-begin
    κατασκευή max-heap από όλα, O(n) //@al-build
    k φορές pop //@al-pop
    επίστρεψε όσα βγήκαν //@al-done,al-end`,
};

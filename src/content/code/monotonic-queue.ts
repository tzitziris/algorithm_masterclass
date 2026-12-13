import type { CodeSample } from "@/lib/code/types";

/** Sliding window maximum. Markers: mq-* (deque, max), mn-* (deque, min), bf-* (scan every window). */
export const monotonicQueueCode: CodeSample = {
  java: `
int[] windowMax(int[] a, int k) { //@mq-begin
    int[] out = new int[a.length - k + 1];
    Deque<Integer> d = new ArrayDeque<>();         // θέσεις υποψηφίων, φθίνουσες τιμές //@mq-init
    for (int i = 0; i < a.length; i++) { //@mq-for
        if (!d.isEmpty() && d.peekFirst() <= i - k)
            d.pollFirst();                         // βγήκε από το παράθυρο //@mq-old
        while (!d.isEmpty() && a[d.peekLast()] <= a[i]) //@mq-cmp
            d.pollLast();                          // μικρότερος και παλιότερος //@mq-pop
        d.addLast(i); //@mq-push
        if (i >= k - 1) out[i - k + 1] = a[d.peekFirst()]; //@mq-best
    }
    return out; //@mq-done
} //@mq-end

// Ελάχιστο: γυρίζει μόνο η σύγκριση
int[] windowMin(int[] a, int k) { //@mn-begin
    int[] out = new int[a.length - k + 1];
    Deque<Integer> d = new ArrayDeque<>();         // αύξουσες τιμές //@mn-init
    for (int i = 0; i < a.length; i++) { //@mn-for
        if (!d.isEmpty() && d.peekFirst() <= i - k)
            d.pollFirst(); //@mn-old
        while (!d.isEmpty() && a[d.peekLast()] >= a[i]) //@mn-cmp
            d.pollLast(); //@mn-pop
        d.addLast(i); //@mn-push
        if (i >= k - 1) out[i - k + 1] = a[d.peekFirst()]; //@mn-best
    }
    return out; //@mn-done
} //@mn-end

// Ο απλός τρόπος: O(n · k)
int[] windowMaxScan(int[] a, int k) { //@bf-begin
    int[] out = new int[a.length - k + 1];
    for (int lo = 0; lo + k <= a.length; lo++) {
        int best = a[lo]; //@bf-win
        for (int j = lo + 1; j < lo + k; j++)
            best = Math.max(best, a[j]); //@bf-cmp
        out[lo] = best; //@bf-best
    }
    return out;
} //@bf-end`,
  python: `
from collections import deque

def window_max(a, k):  #@mq-begin
    out = []
    d = deque()  # θέσεις υποψηφίων, φθίνουσες τιμές  #@mq-init
    for i, x in enumerate(a):  #@mq-for
        if d and d[0] <= i - k:
            d.popleft()  # βγήκε από το παράθυρο  #@mq-old
        while d and a[d[-1]] <= x:  #@mq-cmp
            d.pop()  # μικρότερος και παλιότερος  #@mq-pop
        d.append(i)  #@mq-push
        if i >= k - 1:
            out.append(a[d[0]])  #@mq-best
    return out  #@mq-done,mq-end

# Ελάχιστο: γυρίζει μόνο η σύγκριση
def window_min(a, k):  #@mn-begin
    out = []
    d = deque()  # αύξουσες τιμές  #@mn-init
    for i, x in enumerate(a):  #@mn-for
        if d and d[0] <= i - k:
            d.popleft()  #@mn-old
        while d and a[d[-1]] >= x:  #@mn-cmp
            d.pop()  #@mn-pop
        d.append(i)  #@mn-push
        if i >= k - 1:
            out.append(a[d[0]])  #@mn-best
    return out  #@mn-done,mn-end

# Ο απλός τρόπος: O(n * k)
def window_max_scan(a, k):  #@bf-begin
    out = []
    for lo in range(len(a) - k + 1):
        best = a[lo]  #@bf-win
        for j in range(lo + 1, lo + k):
            best = max(best, a[j])  #@bf-cmp
        out.append(best)  #@bf-best
    return out  #@bf-end`,
  typescript: `
function windowMax(a: number[], k: number): number[] { //@mq-begin
  const out: number[] = [];
  const d: number[] = [];                          // θέσεις υποψηφίων, φθίνουσες τιμές
  let front = 0;                                   // αντί για shift(), που είναι O(n) //@mq-init
  for (let i = 0; i < a.length; i++) { //@mq-for
    if (front < d.length && d[front] <= i - k)
      front++;                                     // βγήκε από το παράθυρο //@mq-old
    while (d.length > front && a[d[d.length - 1]] <= a[i]) //@mq-cmp
      d.pop();                                     // μικρότερος και παλιότερος //@mq-pop
    d.push(i); //@mq-push
    if (i >= k - 1) out.push(a[d[front]]); //@mq-best
  }
  return out; //@mq-done
} //@mq-end

// Ελάχιστο: γυρίζει μόνο η σύγκριση
function windowMin(a: number[], k: number): number[] { //@mn-begin
  const out: number[] = [];
  const d: number[] = [];                          // αύξουσες τιμές
  let front = 0; //@mn-init
  for (let i = 0; i < a.length; i++) { //@mn-for
    if (front < d.length && d[front] <= i - k)
      front++; //@mn-old
    while (d.length > front && a[d[d.length - 1]] >= a[i]) //@mn-cmp
      d.pop(); //@mn-pop
    d.push(i); //@mn-push
    if (i >= k - 1) out.push(a[d[front]]); //@mn-best
  }
  return out; //@mn-done
} //@mn-end

// Ο απλός τρόπος: O(n · k)
function windowMaxScan(a: number[], k: number): number[] { //@bf-begin
  const out: number[] = [];
  for (let lo = 0; lo + k <= a.length; lo++) {
    let best = a[lo]; //@bf-win
    for (let j = lo + 1; j < lo + k; j++)
      best = Math.max(best, a[j]); //@bf-cmp
    out.push(best); //@bf-best
  }
  return out;
} //@bf-end`,
  pseudocode: `
μέγιστα_παραθύρων(a, k): //@mq-begin
    d ← άδειο deque (θέσεις υποψηφίων) //@mq-init
    για κάθε θέση i: //@mq-for
        αν ο πρώτος του d ≤ i − k: βγάλ' τον από μπροστά //@mq-old
        όσο a[τελευταίος του d] ≤ a[i]: //@mq-cmp
            βγάλ' τον από πίσω //@mq-pop
        βάλε το i πίσω //@mq-push
        αν το παράθυρο γέμισε: απάντηση a[πρώτος του d] //@mq-best
    επίστρεψε τις απαντήσεις //@mq-done,mq-end

ελάχιστα_παραθύρων(a, k): //@mn-begin
    d ← άδειο deque //@mn-init
    για κάθε θέση i: //@mn-for
        αν ο πρώτος του d ≤ i − k: βγάλ' τον από μπροστά //@mn-old
        όσο a[τελευταίος του d] ≥ a[i]: //@mn-cmp
            βγάλ' τον από πίσω //@mn-pop
        βάλε το i πίσω //@mn-push
        αν το παράθυρο γέμισε: απάντηση a[πρώτος του d] //@mn-best
    επίστρεψε τις απαντήσεις //@mn-done,mn-end

απλή_σάρωση(a, k): //@bf-begin
    για κάθε παράθυρο:
        best ← πρώτη τιμή //@bf-win
        για κάθε άλλη τιμή x: best ← max(best, x) //@bf-cmp
        απάντηση best //@bf-best,bf-end`,
};

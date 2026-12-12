import type { CodeSample } from "@/lib/code/types";

/** Next greater element. Markers: ng-* (one pass with a stack), dt-* (days until warmer), bf-* (plain scan). */
export const monotonicCode: CodeSample = {
  java: `
int[] nextGreater(int[] a) { //@ng-begin
    int[] ans = new int[a.length];
    Arrays.fill(ans, -1);                          // -1: δεν υπάρχει μεγαλύτερο
    Deque<Integer> waiting = new ArrayDeque<>();   // θέσεις που περιμένουν //@ng-init
    for (int i = 0; i < a.length; i++) { //@ng-for
        while (!waiting.isEmpty() && a[waiting.peek()] < a[i]) //@ng-while
            ans[waiting.pop()] = a[i];             // αυτό περίμενε //@ng-pop
        waiting.push(i);                           // τώρα περιμένει αυτό //@ng-push
    }
    return ans; //@ng-done
} //@ng-end

// Σε πόσες μέρες θα έχει περισσότερη ζέστη; (0: ποτέ)
int[] daysUntilWarmer(int[] t) { //@dt-begin
    int[] days = new int[t.length];
    Deque<Integer> waiting = new ArrayDeque<>(); //@dt-init
    for (int i = 0; i < t.length; i++) { //@dt-for
        while (!waiting.isEmpty() && t[waiting.peek()] < t[i]) { //@dt-while
            int j = waiting.pop();
            days[j] = i - j;                       // απόσταση, όχι τιμή //@dt-pop
        }
        waiting.push(i); //@dt-push
    }
    return days; //@dt-done
} //@dt-end

// Ο απλός τρόπος: O(n²)
int[] nextGreaterScan(int[] a) { //@bf-begin
    int[] ans = new int[a.length];
    for (int i = 0; i < a.length; i++) { //@bf-for
        ans[i] = -1; //@bf-none
        for (int j = i + 1; j < a.length; j++)
            if (a[j] > a[i]) { //@bf-cmp
                ans[i] = a[j]; break; //@bf-found
            }
    }
    return ans;
} //@bf-end`,
  python: `
def next_greater(a):  #@ng-begin
    ans = [-1] * len(a)  # -1: δεν υπάρχει μεγαλύτερο
    waiting = []  # θέσεις που περιμένουν  #@ng-init
    for i, x in enumerate(a):  #@ng-for
        while waiting and a[waiting[-1]] < x:  #@ng-while
            ans[waiting.pop()] = x  # αυτό περίμενε  #@ng-pop
        waiting.append(i)  # τώρα περιμένει αυτό  #@ng-push
    return ans  #@ng-done,ng-end

# Σε πόσες μέρες θα έχει περισσότερη ζέστη; (0: ποτέ)
def days_until_warmer(t):  #@dt-begin
    days = [0] * len(t)
    waiting = []  #@dt-init
    for i, x in enumerate(t):  #@dt-for
        while waiting and t[waiting[-1]] < x:  #@dt-while
            j = waiting.pop()
            days[j] = i - j  # απόσταση, όχι τιμή  #@dt-pop
        waiting.append(i)  #@dt-push
    return days  #@dt-done,dt-end

# Ο απλός τρόπος: O(n²)
def next_greater_scan(a):  #@bf-begin
    ans = []
    for i in range(len(a)):  #@bf-for
        best = -1  #@bf-none
        for j in range(i + 1, len(a)):
            if a[j] > a[i]:  #@bf-cmp
                best = a[j]  #@bf-found
                break
        ans.append(best)
    return ans  #@bf-end`,
  typescript: `
function nextGreater(a: number[]): number[] { //@ng-begin
  const ans = new Array<number>(a.length).fill(-1); // -1: δεν υπάρχει μεγαλύτερο
  const waiting: number[] = [];                    // θέσεις που περιμένουν //@ng-init
  for (let i = 0; i < a.length; i++) { //@ng-for
    while (waiting.length && a[waiting[waiting.length - 1]] < a[i]) //@ng-while
      ans[waiting.pop()!] = a[i];                  // αυτό περίμενε //@ng-pop
    waiting.push(i);                               // τώρα περιμένει αυτό //@ng-push
  }
  return ans; //@ng-done
} //@ng-end

// Σε πόσες μέρες θα έχει περισσότερη ζέστη; (0: ποτέ)
function daysUntilWarmer(t: number[]): number[] { //@dt-begin
  const days = new Array<number>(t.length).fill(0);
  const waiting: number[] = []; //@dt-init
  for (let i = 0; i < t.length; i++) { //@dt-for
    while (waiting.length && t[waiting[waiting.length - 1]] < t[i]) { //@dt-while
      const j = waiting.pop()!;
      days[j] = i - j;                             // απόσταση, όχι τιμή //@dt-pop
    }
    waiting.push(i); //@dt-push
  }
  return days; //@dt-done
} //@dt-end

// Ο απλός τρόπος: O(n²)
function nextGreaterScan(a: number[]): number[] { //@bf-begin
  return a.map((x, i) => { //@bf-for
    for (let j = i + 1; j < a.length; j++)
      if (a[j] > x) //@bf-cmp
        return a[j]; //@bf-found
    return -1; //@bf-none
  });
} //@bf-end`,
  pseudocode: `
επόμενο_μεγαλύτερο(a): //@ng-begin
    στοίβα ← άδεια (θέσεις που περιμένουν) //@ng-init
    για κάθε θέση i: //@ng-for
        όσο η στοίβα έχει κορυφή με a[κορυφή] < a[i]: //@ng-while
            j ← pop();  ans[j] ← a[i] //@ng-pop
        push(i) //@ng-push
    όποιος έμεινε στη στοίβα δεν έχει απάντηση //@ng-done,ng-end

μέρες_ως_πιο_ζεστή(t): //@dt-begin
    στοίβα ← άδεια //@dt-init
    για κάθε μέρα i: //@dt-for
        όσο η στοίβα έχει κορυφή με t[κορυφή] < t[i]: //@dt-while
            j ← pop();  days[j] ← i − j //@dt-pop
        push(i) //@dt-push
    όποια έμεινε στη στοίβα: 0 //@dt-done,dt-end

απλή_σάρωση(a): //@bf-begin
    για κάθε θέση i: //@bf-for
        για κάθε j > i:
            αν a[j] > a[i]: //@bf-cmp
                ans[i] ← a[j];  σταμάτα //@bf-found
        αν δεν βρέθηκε: ans[i] ← −1 //@bf-none,bf-end`,
};

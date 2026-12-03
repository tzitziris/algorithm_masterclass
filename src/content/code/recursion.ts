import type { CodeSample } from "@/lib/code/types";

/**
 * The four functions of the Recursion lesson. Prefixes match the traces in
 * lib/algorithms/recursion/calls.ts: f- (fact), x- (no base case),
 * l- (loop), b- (fib). `*-begin` / `*-end` delimit each function.
 */
export const recursionCode: CodeSample = {
  java: `
// Αναδρομικό παραγοντικό: n! = n · (n − 1)!
static long fact(int n) { //@f-begin,f-enter
    if (n <= 1) return 1;                 // base case //@f-base
    return n * fact(n - 1);               // μικρότερο αντίγραφο //@f-call,f-mul,f-end
}

// ΛΑΘΟΣ: χωρίς base case δεν σταματά ποτέ
static long factBroken(int n) { //@x-begin
    return n * factBroken(n - 1);         // StackOverflowError //@x-call,x-overflow,x-end
}

// Το ίδιο με βρόχο: ένα frame, O(1) μνήμη
static long factLoop(int n) { //@l-begin
    long acc = 1; //@l-init
    for (int i = 2; i <= n; i++)
        acc *= i; //@l-mul
    return acc; //@l-ret,l-end
}

// Αναδρομή με δύο κλήσεις: εκθετικό πλήθος κλήσεων
static long fib(int n) { //@b-begin,b-enter
    if (n < 2) return n;                  // base case //@b-base
    return fib(n - 1) + fib(n - 2); //@b-add,b-end
}`,
  python: `
# Αναδρομικό παραγοντικό: n! = n · (n − 1)!
def fact(n: int) -> int:  #@f-begin,f-enter
    if n <= 1:  #@f-base
        return 1
    return n * fact(n - 1)  #@f-call,f-mul,f-end

# ΛΑΘΟΣ: χωρίς base case δεν σταματά ποτέ
def fact_broken(n: int) -> int:  #@x-begin
    return n * fact_broken(n - 1)  # RecursionError #@x-call,x-overflow,x-end

# Το ίδιο με βρόχο: ένα frame, O(1) μνήμη
def fact_loop(n: int) -> int:  #@l-begin
    acc = 1  #@l-init
    for i in range(2, n + 1):
        acc *= i  #@l-mul
    return acc  #@l-ret,l-end

# Αναδρομή με δύο κλήσεις: εκθετικό πλήθος κλήσεων
def fib(n: int) -> int:  #@b-begin,b-enter
    if n < 2:  #@b-base
        return n
    return fib(n - 1) + fib(n - 2)  #@b-add,b-end`,
  typescript: `
// Αναδρομικό παραγοντικό: n! = n · (n − 1)!
function fact(n: number): number { //@f-begin,f-enter
  if (n <= 1) return 1;                   // base case //@f-base
  return n * fact(n - 1);                 // μικρότερο αντίγραφο //@f-call,f-mul,f-end
}

// ΛΑΘΟΣ: χωρίς base case δεν σταματά ποτέ
function factBroken(n: number): number { //@x-begin
  return n * factBroken(n - 1);           // RangeError: Maximum call stack size exceeded //@x-call,x-overflow,x-end
}

// Το ίδιο με βρόχο: ένα frame, O(1) μνήμη
function factLoop(n: number): number { //@l-begin
  let acc = 1; //@l-init
  for (let i = 2; i <= n; i++)
    acc *= i; //@l-mul
  return acc; //@l-ret,l-end
}

// Αναδρομή με δύο κλήσεις: εκθετικό πλήθος κλήσεων
function fib(n: number): number { //@b-begin,b-enter
  if (n < 2) return n;                    // base case //@b-base
  return fib(n - 1) + fib(n - 2); //@b-add,b-end
}`,
  pseudocode: `
// n! = n · (n − 1)!
function FACT(n) //@f-begin,f-enter
    if n ≤ 1 then return 1 //@f-base
    return n × FACT(n − 1) //@f-call,f-mul,f-end

// ΛΑΘΟΣ: χωρίς base case
function FACT-BROKEN(n) //@x-begin
    return n × FACT-BROKEN(n − 1) //@x-call,x-overflow,x-end

// με βρόχο
function FACT-LOOP(n) //@l-begin
    acc ← 1 //@l-init
    for i ← 2 to n do acc ← acc × i //@l-mul
    return acc //@l-ret,l-end

// δύο αναδρομικές κλήσεις
function FIB(n) //@b-begin,b-enter
    if n < 2 then return n //@b-base
    return FIB(n − 1) + FIB(n − 2) //@b-add,b-end`,
};

/** Tail recursion and an explicit stack (theory tab). */
export const sumListCode: CodeSample = {
  java: `
// Άθροισμα στοιχείων a[i..] αναδρομικά: O(n) χρόνος, O(n) στοίβα
static int sum(int[] a, int i) {
    if (i == a.length) return 0;          // base case: τίποτα να προσθέσω
    return a[i] + sum(a, i + 1);          // ένα στοιχείο + το υπόλοιπο
}

// Δυαδική αναζήτηση αναδρομικά: O(log n) χρόνος, O(log n) στοίβα
static int search(int[] a, int x, int lo, int hi) {
    if (lo > hi) return -1;
    int mid = lo + (hi - lo) / 2;
    if (a[mid] == x) return mid;
    return a[mid] < x ? search(a, x, mid + 1, hi) : search(a, x, lo, mid - 1);
}`,
  python: `
def total(a: list[int], i: int = 0) -> int:
    if i == len(a):
        return 0
    return a[i] + total(a, i + 1)

def search(a: list[int], x: int, lo: int, hi: int) -> int:
    if lo > hi:
        return -1
    mid = (lo + hi) // 2
    if a[mid] == x:
        return mid
    return search(a, x, mid + 1, hi) if a[mid] < x else search(a, x, lo, mid - 1)`,
  typescript: `
function sum(a: number[], i = 0): number {
  if (i === a.length) return 0;
  return a[i] + sum(a, i + 1);
}

function search(a: number[], x: number, lo: number, hi: number): number {
  if (lo > hi) return -1;
  const mid = lo + Math.floor((hi - lo) / 2);
  if (a[mid] === x) return mid;
  return a[mid] < x ? search(a, x, mid + 1, hi) : search(a, x, lo, mid - 1);
}`,
};

/** Memoised Fibonacci: a preview of dynamic programming (theory tab). */
export const fibMemoCode: CodeSample = {
  java: `
import java.util.HashMap;
import java.util.Map;

static Map<Integer, Long> memo = new HashMap<>();

static long fib(int n) {
    if (n < 2) return n;
    Long known = memo.get(n);
    if (known != null) return known;      // ήδη υπολογισμένο: O(1)
    long v = fib(n - 1) + fib(n - 2);
    memo.put(n, v);
    return v;                             // κάθε n υπολογίζεται μία φορά: O(n)
}`,
  python: `
from functools import cache

@cache
def fib(n: int) -> int:
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)   # O(n) χάρη στην cache`,
  typescript: `
const memo = new Map<number, number>();

function fib(n: number): number {
  if (n < 2) return n;
  const known = memo.get(n);
  if (known !== undefined) return known;
  const v = fib(n - 1) + fib(n - 2);
  memo.set(n, v);
  return v;
}`,
};

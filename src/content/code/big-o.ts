import type { CodeSample } from "@/lib/code/types";

/**
 * Code for the Big-O lesson. Lines ending in //@label or #@label are
 * synchronised with the execution traces in lib/algorithms/big-o/counting.ts.
 */

export const firstCode: CodeSample = {
  java: `
/** Επιστρέφει το πρώτο στοιχείο ή null αν ο πίνακας είναι κενός. O(1) */
static Integer first(int[] a) { //@start
    if (a.length == 0) return null; //@empty
    return a[0]; //@read
}
// first(new int[]{7, 3, 9}) -> 7
// first(new int[]{})        -> null`,
  python: `
def first(a: list[int]) -> int | None:  #@start
    """Πρώτο στοιχείο ή None αν η λίστα είναι κενή. O(1)"""
    if not a:  #@empty
        return None
    return a[0]  #@read

# first([7, 3, 9]) -> 7
# first([])        -> None`,
  typescript: `
/** Πρώτο στοιχείο ή null αν ο πίνακας είναι κενός. O(1) */
function first(a: number[]): number | null { //@start
  if (a.length === 0) return null; //@empty
  return a[0]; //@read
}
// first([7, 3, 9]) -> 7
// first([])        -> null`,
  pseudocode: `
function FIRST(A) //@start
    if A is empty then return null //@empty
    return A[0] //@read`,
};

export const binarySearchCode: CodeSample = {
  java: `
/** Θέση του target σε ταξινομημένο πίνακα ή -1. O(log n) */
static int binarySearch(int[] a, int target) {
    int lo = 0, hi = a.length - 1; //@init
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;  // αποφεύγει overflow του (lo + hi)
        if (a[mid] == target) return mid; //@found
        if (a[mid] < target) lo = mid + 1; //@right
        else hi = mid - 1; //@left
    }
    return -1; //@missing
}
// binarySearch(new int[]{1, 3, 5, 7, 9}, 7) -> 3`,
  python: `
def binary_search(a: list[int], target: int) -> int:
    """Θέση του target σε ταξινομημένη λίστα ή -1. O(log n)"""
    lo, hi = 0, len(a) - 1  #@init
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:  #@found
            return mid
        if a[mid] < target:  #@right
            lo = mid + 1
        else:  #@left
            hi = mid - 1
    return -1  #@missing

# binary_search([1, 3, 5, 7, 9], 7) -> 3`,
  typescript: `
/** Θέση του target σε ταξινομημένο πίνακα ή -1. O(log n) */
function binarySearch(a: number[], target: number): number {
  let lo = 0, hi = a.length - 1; //@init
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (a[mid] === target) return mid; //@found
    if (a[mid] < target) lo = mid + 1; //@right
    else hi = mid - 1; //@left
  }
  return -1; //@missing
}
// binarySearch([1, 3, 5, 7, 9], 7) -> 3`,
  pseudocode: `
function BINARY-SEARCH(A, target)
    lo ← 0; hi ← length(A) − 1 //@init
    while lo ≤ hi do
        mid ← ⌊(lo + hi) / 2⌋
        if A[mid] = target then return mid //@found
        if A[mid] < target then lo ← mid + 1 //@right
        else hi ← mid − 1 //@left
    return −1 //@missing`,
};

export const sumCode: CodeSample = {
  java: `
/** Άθροισμα όλων των στοιχείων. O(n) χρόνος, O(1) επιπλέον χώρος */
static long sum(int[] a) {
    long total = 0;          // long: αποφεύγει overflow για μεγάλα αθροίσματα //@init
    for (int x : a) {
        total += x; //@add
    }
    return total; //@return
}
// sum(new int[]{3, -1, 4}) -> 6
// sum(new int[]{})         -> 0`,
  python: `
def total(a: list[int]) -> int:
    """Άθροισμα όλων των στοιχείων. O(n)"""
    result = 0  #@init
    for x in a:
        result += x  #@add
    return result  #@return

# total([3, -1, 4]) -> 6`,
  typescript: `
/** Άθροισμα όλων των στοιχείων. O(n) */
function sum(a: number[]): number {
  let total = 0; //@init
  for (const x of a) {
    total += x; //@add
  }
  return total; //@return
}
// sum([3, -1, 4]) -> 6`,
  pseudocode: `
function SUM(A)
    total ← 0 //@init
    for each x in A do
        total ← total + x //@add
    return total //@return`,
};

export const duplicatePairCode: CodeSample = {
  java: `
/** true αν δύο διαφορετικές θέσεις έχουν ίδια τιμή. O(n²) χρόνος, O(1) χώρος */
static boolean hasDuplicatePair(int[] a) { //@start
    for (int i = 0; i < a.length; i++) {
        for (int j = i + 1; j < a.length; j++) {  // κάθε ζεύγος μία φορά
            if (a[i] == a[j]) { //@compare
                return true; //@found
            }
        }
    }
    return false; //@none
}
// hasDuplicatePair(new int[]{3, 1, 3}) -> true`,
  python: `
def has_duplicate_pair(a: list[int]) -> bool:  #@start
    """True αν δύο διαφορετικές θέσεις έχουν ίδια τιμή. O(n²)"""
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] == a[j]:  #@compare
                return True  #@found
    return False  #@none

# has_duplicate_pair([3, 1, 3]) -> True`,
  typescript: `
/** true αν δύο διαφορετικές θέσεις έχουν ίδια τιμή. O(n²) */
function hasDuplicatePair(a: number[]): boolean { //@start
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      if (a[i] === a[j]) { //@compare
        return true; //@found
      }
    }
  }
  return false; //@none
}
// hasDuplicatePair([3, 1, 3]) -> true`,
  pseudocode: `
function HAS-DUPLICATE-PAIR(A) //@start
    for i ← 0 to n − 1 do
        for j ← i + 1 to n − 1 do
            if A[i] = A[j] then //@compare
                return true //@found
    return false //@none`,
};

/** Same problem, O(n) time with a HashSet: trading memory for time. */
export const duplicateSetCode: CodeSample = {
  java: `
import java.util.HashSet;
import java.util.Set;

/** O(n) χρόνος κατά μέσο όρο, O(n) επιπλέον χώρος */
static boolean hasDuplicate(int[] a) {
    Set<Integer> seen = new HashSet<>();
    for (int x : a) {
        if (!seen.add(x)) return true;  // add() επιστρέφει false αν υπήρχε ήδη
    }
    return false;
}`,
  python: `
def has_duplicate(a: list[int]) -> bool:
    """O(n) χρόνος κατά μέσο όρο, O(n) επιπλέον χώρος"""
    seen: set[int] = set()
    for x in a:
        if x in seen:
            return True
        seen.add(x)
    return False`,
  typescript: `
/** O(n) χρόνος κατά μέσο όρο, O(n) επιπλέον χώρος */
function hasDuplicate(a: number[]): boolean {
  const seen = new Set<number>();
  for (const x of a) {
    if (seen.has(x)) return true;
    seen.add(x);
  }
  return false;
}`,
  pseudocode: `
function HAS-DUPLICATE(A)
    seen ← empty hash set
    for each x in A do
        if x ∈ seen then return true
        add x to seen
    return false`,
};

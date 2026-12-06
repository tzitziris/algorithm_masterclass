import type { CodeSample } from "@/lib/code/types";

/**
 * Two-pointer algorithms. Markers: ps-* (pair sum), rv-* (reverse), dd-* (remove duplicates).
 */
export const twoPointersCode: CodeSample = {
  java: `
// Ζεύγος με άθροισμα target σε ταξινομημένο πίνακα: O(n)
static int[] pairSum(int[] a, int target) { //@ps-begin
    int left = 0, right = a.length - 1;
    while (left < right) {
        int sum = a[left] + a[right];
        if (sum == target) return new int[] { left, right }; //@ps-found
        if (sum < target) left++;   // το a[left] είναι πολύ μικρό //@ps-left
        else              right--;  // το a[right] είναι πολύ μεγάλο //@ps-right
    }
    return null;  // συναντήθηκαν: δεν υπάρχει //@ps-missing
} //@ps-end

// Αντιστροφή επί τόπου: από τις δύο άκρες
static void reverse(int[] a) { //@rv-begin
    for (int left = 0, right = a.length - 1; left < right; left++, right--) {
        int t = a[left]; a[left] = a[right]; a[right] = t; //@rv-swap
    }
} //@rv-done,rv-end

// Αφαίρεση διπλοτύπων από ταξινομημένο: αργός write, γρήγορος read
static int dedupe(int[] a) { //@dd-begin
    int write = 0;
    for (int read = 0; read < a.length; read++) {
        if (write == 0 || a[read] != a[write - 1]) {
            a[write++] = a[read];  // νέα τιμή: κράτησέ την //@dd-keep
        }                          // αλλιώς: παράλειψη //@dd-skip
    }
    return write;  // τα a[0..write) είναι μοναδικά //@dd-done,dd-end
}`,
  python: `
# Ζεύγος με άθροισμα target σε ταξινομημένη λίστα: O(n)
def pair_sum(a, target):  #@ps-begin
    left, right = 0, len(a) - 1
    while left < right:
        s = a[left] + a[right]
        if s == target:
            return left, right  #@ps-found
        if s < target:
            left += 1  #@ps-left
        else:
            right -= 1  #@ps-right
    return None  #@ps-missing,ps-end

# Αντιστροφή επί τόπου
def reverse(a):  #@rv-begin
    left, right = 0, len(a) - 1
    while left < right:
        a[left], a[right] = a[right], a[left]  #@rv-swap
        left, right = left + 1, right - 1
    return a  # η ίδια λίστα, αντεστραμμένη  #@rv-done,rv-end

# Αφαίρεση διπλοτύπων: αργός write, γρήγορος read
def dedupe(a):  #@dd-begin
    write = 0
    for read in range(len(a)):
        if write == 0 or a[read] != a[write - 1]:
            a[write] = a[read]  #@dd-keep
            write += 1
        # αλλιώς παράλειψη  #@dd-skip
    return write  #@dd-done,dd-end`,
  typescript: `
// Ζεύγος με άθροισμα target σε ταξινομημένο πίνακα: O(n)
function pairSum(a: number[], target: number): [number, number] | null { //@ps-begin
  let left = 0, right = a.length - 1;
  while (left < right) {
    const sum = a[left] + a[right];
    if (sum === target) return [left, right]; //@ps-found
    if (sum < target) left++; //@ps-left
    else right--; //@ps-right
  }
  return null; //@ps-missing
} //@ps-end

// Αντιστροφή επί τόπου
function reverse(a: number[]): void { //@rv-begin
  for (let left = 0, right = a.length - 1; left < right; left++, right--) {
    [a[left], a[right]] = [a[right], a[left]]; //@rv-swap
  }
} //@rv-done,rv-end

// Αφαίρεση διπλοτύπων: αργός write, γρήγορος read
function dedupe(a: number[]): number { //@dd-begin
  let write = 0;
  for (let read = 0; read < a.length; read++) {
    if (write === 0 || a[read] !== a[write - 1]) {
      a[write++] = a[read]; //@dd-keep
    } // αλλιώς παράλειψη //@dd-skip
  }
  return write; //@dd-done,dd-end
}`,
  pseudocode: `
pairSum(A, target): //@ps-begin
    left ← 0;  right ← n − 1
    όσο left < right:
        sum ← A[left] + A[right]
        αν sum = target: επίστρεψε (left, right) //@ps-found
        αν sum < target: left ← left + 1 //@ps-left
        αλλιώς: right ← right − 1 //@ps-right
    επίστρεψε «δεν υπάρχει» //@ps-missing,ps-end

reverse(A): //@rv-begin
    left ← 0;  right ← n − 1
    όσο left < right:
        αντάλλαξε A[left], A[right];  left++;  right−− //@rv-swap
    τέλος: ο A είναι αντεστραμμένος //@rv-done,rv-end

dedupe(A): //@dd-begin
    write ← 0
    για read από 0 έως n − 1:
        αν write = 0 ή A[read] ≠ A[write − 1]:
            A[write] ← A[read];  write++ //@dd-keep
        αλλιώς: παράλειψη //@dd-skip
    επίστρεψε write //@dd-done,dd-end`,
};

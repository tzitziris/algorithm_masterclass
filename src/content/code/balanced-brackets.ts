import type { CodeSample } from "@/lib/code/types";

/** Balanced brackets with a stack of open indices. Markers: bb-*. */
export const bracketsCode: CodeSample = {
  java: `
boolean balanced(String s) { //@bb-begin
    Deque<Integer> open = new ArrayDeque<>();  // θέσεις των ανοιχτών //@bb-init
    for (int i = 0; i < s.length(); i++) {
        char c = s.charAt(i); //@bb-read
        if ("([{".indexOf(c) >= 0) {
            open.push(i);                      // περιμένει το ταίρι της //@bb-push
        } else if (")]}".indexOf(c) >= 0) {
            if (open.isEmpty()) return false;  // δεν άνοιξε τίποτα //@bb-none
            if (!pair(s.charAt(open.peek()), c)) return false; //@bb-check
            open.pop();                        // το ζευγάρι έκλεισε //@bb-pop
        }
    }
    return open.isEmpty();                     // έμεινε κάτι ανοιχτό; //@bb-done
} //@bb-end

boolean pair(char a, char b) {
    return a == '(' && b == ')'
        || a == '[' && b == ']'
        || a == '{' && b == '}';
}`,
  python: `
PAIR = {")": "(", "]": "[", "}": "{"}

def balanced(s):  #@bb-begin
    open_ = []  # θέσεις των ανοιχτών  #@bb-init
    for i, c in enumerate(s):  #@bb-read
        if c in "([{":
            open_.append(i)  # περιμένει το ταίρι της  #@bb-push
        elif c in PAIR:
            if not open_:
                return False  # δεν άνοιξε τίποτα  #@bb-none
            if s[open_[-1]] != PAIR[c]:
                return False  # άλλο είδος  #@bb-check
            open_.pop()  # το ζευγάρι έκλεισε  #@bb-pop
    return not open_  # έμεινε κάτι ανοιχτό;  #@bb-done,bb-end`,
  typescript: `
const PAIR: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

function balanced(s: string): boolean { //@bb-begin
  const open: number[] = [];                  // θέσεις των ανοιχτών //@bb-init
  for (let i = 0; i < s.length; i++) {
    const c = s[i]; //@bb-read
    if ("([{".includes(c)) {
      open.push(i);                           // περιμένει το ταίρι της //@bb-push
    } else if (c in PAIR) {
      if (open.length === 0) return false;    // δεν άνοιξε τίποτα //@bb-none
      if (s[open[open.length - 1]] !== PAIR[c]) return false; //@bb-check
      open.pop();                             // το ζευγάρι έκλεισε //@bb-pop
    }
  }
  return open.length === 0;                   // έμεινε κάτι ανοιχτό; //@bb-done
} //@bb-end`,
  pseudocode: `
ισορροπημένο(κείμενο): //@bb-begin
    στοίβα ← άδεια //@bb-init
    για κάθε χαρακτήρα c: //@bb-read
        αν ο c ανοίγει: push(c) //@bb-push
        αν ο c κλείνει:
            αν η στοίβα είναι άδεια: επίστρεψε όχι //@bb-none
            αν η κορυφή δεν ταιριάζει με τον c: επίστρεψε όχι //@bb-check
            pop() //@bb-pop
    επίστρεψε (η στοίβα είναι άδεια) //@bb-done,bb-end`,
};

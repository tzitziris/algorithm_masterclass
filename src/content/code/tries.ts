import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: in-* (insert), fd-* (find, contains, startsWith), ac-* (words with a
 * prefix), lp-* (longest stored prefix), dl-* (delete), sl-* (children in an
 * array).
 */
export const trieCode: CodeSample = {
  java: `
class Node {
    Map<Character, Node> children = new TreeMap<>();
    boolean end;                    // εδώ τελειώνει λέξη
}
Node root = new Node();

void insert(String word) { //@in-begin
    Node n = root; //@in-root
    for (char c : word.toCharArray()) {
        if (!n.children.containsKey(c))
            n.children.put(c, new Node()); //@in-new
        n = n.children.get(c); //@in-step
    }
    n.end = true; //@in-mark
} //@in-end

Node find(String s) { //@fd-begin
    Node n = root;
    for (char c : s.toCharArray()) {
        n = n.children.get(c); //@fd-step
        if (n == null) return null; // ο δρόμος κόβεται //@fd-miss
    }
    return n;
}
boolean contains(String word) {
    Node n = find(word);
    return n != null && n.end; //@fd-word
}
boolean startsWith(String prefix) {
    return find(prefix) != null;    // αρκεί ο δρόμος
} //@fd-end

List<String> withPrefix(String prefix) { //@ac-begin
    List<String> out = new ArrayList<>();
    Node n = find(prefix); //@ac-find
    if (n == null) return out; //@ac-none
    collect(n, new StringBuilder(prefix), out);
    return out; //@ac-done
}
void collect(Node n, StringBuilder path, List<String> out) {
    if (n.end) out.add(path.toString()); //@ac-word
    for (var e : n.children.entrySet()) { // αλφαβητικά //@ac-child
        path.append(e.getKey());
        collect(e.getValue(), path, out);
        path.setLength(path.length() - 1);
    }
} //@ac-end

String longestPrefix(String text) { //@lp-begin
    Node n = root;
    int best = -1;
    for (int i = 0; i < text.length(); i++) {
        n = n.children.get(text.charAt(i)); //@lp-step
        if (n == null) break; //@lp-stop
        if (n.end) best = i + 1; //@lp-keep
    }
    return best < 0 ? null : text.substring(0, best); //@lp-done
} //@lp-end

// επιστρέφει true αν ο n δεν χρειάζεται πια σε κανέναν
boolean delete(Node n, String word, int i) { //@dl-begin
    if (i < word.length()) {
        char c = word.charAt(i);
        Node child = n.children.get(c); //@dl-step
        if (child == null) return false; //@dl-none
        if (delete(child, word, i + 1))
            n.children.remove(c); //@dl-prune
    } else n.end = false; //@dl-unmark
    return !n.end && n.children.isEmpty(); //@dl-keep
} //@dl-end

class ArrayNode { //@sl-begin
    // μία θέση ανά γράμμα, γεμάτη ή όχι
    ArrayNode[] children = new ArrayNode[24]; //@sl-slots
    boolean end;
} //@sl-end`,
  python: `
class Node:
    def __init__(self):
        self.children = {}
        self.end = False  # εδώ τελειώνει λέξη

def insert(root, word):  #@in-begin
    n = root  #@in-root
    for c in word:
        if c not in n.children:
            n.children[c] = Node()  #@in-new
        n = n.children[c]  #@in-step
    n.end = True  #@in-mark,in-end

def find(root, s):  #@fd-begin
    n = root
    for c in s:
        n = n.children.get(c)  #@fd-step
        if n is None: return None  # ο δρόμος κόβεται  #@fd-miss
    return n

def contains(root, word):
    n = find(root, word)
    return n is not None and n.end  #@fd-word

def starts_with(root, prefix):
    return find(root, prefix) is not None  # αρκεί ο δρόμος  #@fd-end

def with_prefix(root, prefix):  #@ac-begin
    out = []
    n = find(root, prefix)  #@ac-find
    if n is None: return out  #@ac-none
    collect(n, prefix, out)
    return out  #@ac-done

def collect(n, path, out):
    if n.end: out.append(path)  #@ac-word
    for c in sorted(n.children):  # αλφαβητικά  #@ac-child
        collect(n.children[c], path + c, out)  #@ac-end

def longest_prefix(root, text):  #@lp-begin
    n, best = root, -1
    for i, c in enumerate(text):
        n = n.children.get(c)  #@lp-step
        if n is None: break  #@lp-stop
        if n.end: best = i + 1  #@lp-keep
    return None if best < 0 else text[:best]  #@lp-done,lp-end

# επιστρέφει True αν ο n δεν χρειάζεται πια σε κανέναν
def delete(n, word, i=0):  #@dl-begin
    if i < len(word):
        child = n.children.get(word[i])  #@dl-step
        if child is None: return False  #@dl-none
        if delete(child, word, i + 1):
            del n.children[word[i]]  #@dl-prune
    else: n.end = False  #@dl-unmark
    return not n.end and not n.children  #@dl-keep,dl-end

class ArrayNode:  #@sl-begin
    def __init__(self):
        # μία θέση ανά γράμμα, γεμάτη ή όχι
        self.children = [None] * 24  #@sl-slots
        self.end = False  #@sl-end`,
  typescript: `
class Node {
  children = new Map<string, Node>();
  end = false;                    // εδώ τελειώνει λέξη
}
const root = new Node();

function insert(word: string): void { //@in-begin
  let n = root; //@in-root
  for (const c of word) {
    if (!n.children.has(c))
      n.children.set(c, new Node()); //@in-new
    n = n.children.get(c)!; //@in-step
  }
  n.end = true; //@in-mark
} //@in-end

function find(s: string): Node | null { //@fd-begin
  let n: Node | undefined = root;
  for (const c of s) {
    n = n.children.get(c); //@fd-step
    if (!n) return null;          // ο δρόμος κόβεται //@fd-miss
  }
  return n;
}
function contains(word: string): boolean {
  return find(word)?.end ?? false; //@fd-word
}
function startsWith(prefix: string): boolean {
  return find(prefix) !== null;   // αρκεί ο δρόμος
} //@fd-end

function withPrefix(prefix: string): string[] { //@ac-begin
  const out: string[] = [];
  const n = find(prefix); //@ac-find
  if (!n) return out; //@ac-none
  collect(n, prefix, out);
  return out; //@ac-done
}
function collect(n: Node, path: string, out: string[]): void {
  if (n.end) out.push(path); //@ac-word
  for (const c of [...n.children.keys()].sort()) // αλφαβητικά //@ac-child
    collect(n.children.get(c)!, path + c, out);
} //@ac-end

function longestPrefix(text: string): string | null { //@lp-begin
  let n: Node | undefined = root;
  let best = -1;
  for (let i = 0; i < text.length; i++) {
    n = n.children.get(text[i]); //@lp-step
    if (!n) break; //@lp-stop
    if (n.end) best = i + 1; //@lp-keep
  }
  return best < 0 ? null : text.slice(0, best); //@lp-done
} //@lp-end

// επιστρέφει true αν ο n δεν χρειάζεται πια σε κανέναν
function remove(n: Node, word: string, i = 0): boolean { //@dl-begin
  if (i < word.length) {
    const child = n.children.get(word[i]); //@dl-step
    if (!child) return false; //@dl-none
    if (remove(child, word, i + 1))
      n.children.delete(word[i]); //@dl-prune
  } else n.end = false; //@dl-unmark
  return !n.end && n.children.size === 0; //@dl-keep
} //@dl-end

class ArrayNode { //@sl-begin
  // μία θέση ανά γράμμα, γεμάτη ή όχι
  children = new Array<ArrayNode | null>(24).fill(null); //@sl-slots
  end = false;
} //@sl-end`,
  pseudocode: `
εισαγωγή(λέξη): //@in-begin
    κόμβος ← ρίζα //@in-root
    για κάθε γράμμα:
        αν δεν υπάρχει παιδί γι' αυτό: φτιάξε ένα //@in-new
        κόμβος ← εκείνο το παιδί //@in-step
    σημείωσε τον κόμβο: εδώ τελειώνει λέξη //@in-mark,in-end

υπάρχει(λέξη): //@fd-begin
    για κάθε γράμμα: πήγαινε στο παιδί του //@fd-step
    αν λείπει το παιδί: όχι //@fd-miss
    στο τέλος: ναι, μόνο αν ο κόμβος είναι σημειωμένος //@fd-word,fd-end

λέξεις με πρόθεμα(πρόθεμα): //@ac-begin
    ακολούθησε τα γράμματα του προθέματος //@ac-find
    αν ο δρόμος κόβεται: καμία λέξη //@ac-none
    σε κάθε κόμβο από εκεί και κάτω:
        σημειωμένος: γράψε τη λέξη //@ac-word
        συνέχισε στα παιδιά, αλφαβητικά //@ac-child
    επίστρεψε όσες γράφτηκαν //@ac-done,ac-end

μακρύτερο πρόθεμα(κείμενο): //@lp-begin
    για κάθε γράμμα: πήγαινε στο παιδί του //@lp-step
        αν λείπει: σταμάτα //@lp-stop
        αν ο κόμβος είναι σημειωμένος: κράτα τον //@lp-keep
    επίστρεψε τον τελευταίο που κράτησες //@lp-done,lp-end

διαγραφή(λέξη): //@dl-begin
    ακολούθησε τα γράμματα //@dl-step
    αν ο δρόμος κόβεται: δεν υπάρχει //@dl-none
    σβήσε το σημάδι //@dl-unmark
    προς τα πάνω: κόμβος χωρίς παιδιά και σημάδι φεύγει //@dl-prune
    ο πρώτος που χρειάζεται ακόμη: σταμάτα //@dl-keep,dl-end

κόμβος με πίνακα: //@sl-begin
    24 θέσεις, μία για κάθε γράμμα, οι περισσότερες κενές //@sl-slots,sl-end`,
};

/**
 * Tries: a node is named after the letters that lead to it, so a set of nodes
 * and a set of marks describe the whole tree. Insert, search, words with a
 * prefix, longest stored prefix, deletion, and what a node keeps in memory.
 */
import type { Layout } from "@/lib/algorithms/trees/tree";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export const ROOT = "•";
export const ALPHABET = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ";

export interface Trie {
  /** every node except the root, as the letters that lead to it */
  nodes: readonly string[];
  /** nodes where a word ends */
  ends: readonly string[];
}
export interface TrieState extends Trie {
  /** nodes that get a place on the stage, also those that are not there yet */
  plan: string[];
  /** the word, prefix or text of the question */
  word?: string;
  /** letters of it that were followed */
  at: number;
  current?: string;
  path: string[];
  added: string[];
  /** node that was asked for and does not exist */
  missing?: string;
  /** nodes that left the tree */
  gone: string[];
  /** words that came out */
  out: string[];
  /** longest word found so far on the way */
  best?: string;
  /** undefined: not known yet */
  answer?: boolean | string | null;
  /** the node whose children are shown in front */
  slots?: string;
  say?: string;
}
export interface TrieRun {
  trace: Trace<TrieState>;
  after: TrieState;
}

/* ---------- plain functions ---------- */

/** one form for every way to write a word: capitals, no accents, no final sigma */
export const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();

export const EMPTY_TRIE: Trie = { nodes: [], ends: [] };
export const letterOf = (id: string) => (id === ROOT ? ROOT : id[id.length - 1]);
export const depthOf = (id: string) => (id === ROOT ? 0 : id.length);
export const parentOf = (id: string) => (id.length === 1 ? ROOT : id.slice(0, -1));
export const childId = (id: string, letter: string) => (id === ROOT ? letter : id + letter);
const prefixes = (word: string) => Array.from(word, (_, i) => word.slice(0, i + 1));

export function trieOf(words: readonly string[]): Trie {
  const ends = [...new Set(words)].filter(Boolean).sort();
  return { nodes: [...new Set(ends.flatMap(prefixes))].sort(), ends };
}
export const childrenOf = (t: Trie, id: string) => t.nodes.filter((x) => parentOf(x) === id).sort();
export const has = (t: Trie, id: string) => id === ROOT || t.nodes.includes(id);
export const isWord = (t: Trie, id: string) => t.ends.includes(id);
/** ids of a subtree, children in alphabetical order */
export const below = (t: Trie, id: string): string[] => [
  id,
  ...childrenOf(t, id).flatMap((c) => below(t, c)),
];
/** letters written out if every word were stored on its own */
export const writtenOut = (t: Trie) => t.ends.reduce((n, w) => n + w.length, 0);

/** Leaves side by side, every parent over the middle of its children. */
export function trieLayout(nodes: readonly string[]): Layout {
  const t: Trie = { nodes, ends: [] };
  const at: Layout["at"] = {};
  let leaves = 0;
  const walk = (id: string): number => {
    const cols = childrenOf(t, id).map(walk);
    const col = cols.length ? (cols[0] + cols[cols.length - 1]) / 2 : 2 * leaves++;
    at[id] = { col, depth: depthOf(id) };
    return col;
  };
  walk(ROOT);
  return { cols: 2 * leaves - 1, rows: 1 + Math.max(0, ...nodes.map(depthOf)), at };
}

/* ---------- how much a prefix question reads ---------- */

/** Made-up words of two to four syllables, the same ones every time. */
export function makeWords(n: number): string[] {
  const [consonants, vowels] = ["ΒΓΔΖΘΚΛΜΝΠΡΣΤΦΧ", "ΑΕΗΙΟΥΩ"];
  let s = 20261214;
  const next = (k: number) => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return (s >> 12) % k;
  };
  const out = new Set<string>();
  while (out.size < n) {
    let word = "";
    for (let k = 2 + next(3); k > 0; k--) word += consonants[next(15)] + vowels[next(7)];
    out.add(word);
  }
  return [...out];
}
/**
 * Words with a prefix: entries a hash set looks at (all of them) and nodes a
 * trie looks at, for step, 2·step, … words.
 */
export function prefixCosts(points: number, step: number, prefix: string) {
  const words = makeWords(points * step);
  const nodes = new Set<string>();
  return Array.from({ length: points }, (_, k) => {
    for (const w of words.slice(k * step, (k + 1) * step))
      for (const p of prefixes(w)) if (p.startsWith(prefix)) nodes.add(p);
    const found = words.slice(0, (k + 1) * step).filter((w) => w.startsWith(prefix)).length;
    // the nodes on the way to the prefix, then everything from there down
    return {
      words: (k + 1) * step,
      set: (k + 1) * step,
      trie: prefix.length - 1 + nodes.size,
      found,
    };
  });
}

/* ---------- traces ---------- */

function recorder(t: Trie, more: Partial<TrieState> = {}, plan: string[] = []) {
  const rec = new TraceRecorder<TrieState>(["looked"]);
  let s: TrieState = {
    nodes: t.nodes,
    ends: t.ends,
    plan: [...new Set([...t.nodes, ...plan])].sort(),
    at: 0,
    path: [],
    added: [],
    gone: [],
    out: [],
    ...more,
  };
  return {
    get s() {
      return s;
    },
    count: () => rec.count("looked"),
    push(line: string, message: string, next: Partial<TrieState>) {
      s = { ...s, say: undefined, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): TrieRun => ({ trace: rec.steps, after: s }),
  };
}
type Rec = ReturnType<typeof recorder>;
export const still = (t: Trie, more: Partial<TrieState> = {}): TrieState => recorder(t, more).s;

const name = (id: string) => (id === ROOT ? "τη ρίζα" : `το «${id}»`);
const list = (xs: readonly string[]) => xs.join(", ");

/** Lines: in-root, in-new, in-step, in-mark. Counter: looked. */
export function traceInsert(t: Trie, word: string): TrieRun {
  const r = recorder(t, { word }, prefixes(word));
  r.push("in-root", "Ξεκινάμε από τη ρίζα. Δεν έχει γράμμα: είναι η αρχή κάθε λέξης.", {
    current: ROOT,
    path: [ROOT],
  });
  let at = ROOT;
  Array.from(word).forEach((letter, i) => {
    const id = childId(at, letter);
    r.count();
    const next = { current: id, path: [...r.s.path, id], at: i + 1 };
    if (has(r.s, id))
      r.push("in-step", `Το ${letter} υπάρχει ήδη κάτω από ${name(at)}. Το ξαναχρησιμοποιούμε.`, {
        ...next,
        say: "υπάρχει",
      });
    else
      r.push("in-new", `Κάτω από ${name(at)} δεν υπάρχει ${letter}. Φτιάχνουμε νέο κόμβο.`, {
        ...next,
        nodes: [...r.s.nodes, id].sort(),
        added: [...r.s.added, id],
        say: "νέος",
      });
    at = id;
  });
  r.push(
    "in-mark",
    isWord(t, word)
      ? `Η λέξη ${word} υπήρχε ήδη. Δεν άλλαξε τίποτα.`
      : `Σημειώνουμε τον τελευταίο κόμβο: εδώ τελειώνει η λέξη ${word}.`,
    { current: undefined, ends: [...new Set([...r.s.ends, word])].sort(), answer: word },
  );
  return r.end();
}

/** Follow the letters. Lines: fd-step, fd-miss (or others with the same endings). */
function follow(r: Rec, text: string, lines = { step: "fd-step", miss: "fd-miss" }): boolean {
  let at = ROOT;
  for (const [i, letter] of Array.from(text).entries()) {
    const id = childId(at, letter);
    if (!has(r.s, id)) {
      r.push(lines.miss, `Κάτω από ${name(at)} δεν υπάρχει ${letter}. Ο δρόμος κόβεται εδώ.`, {
        current: undefined,
        missing: id,
      });
      return false;
    }
    r.count();
    r.push(lines.step, `${i + 1}ο γράμμα, ${letter}: υπάρχει κάτω από ${name(at)}.`, {
      current: id,
      path: [...r.s.path, id],
      at: i + 1,
    });
    at = id;
  }
  return true;
}
/** Lines: fd-step, fd-miss, fd-word. Counter: looked. */
export function traceContains(t: Trie, word: string): TrieRun {
  const r = recorder(t, { word, path: [ROOT] }, missingOn(t, word));
  if (!follow(r, word)) {
    r.push(
      "fd-word",
      `Η λέξη ${word} δεν υπάρχει. Τα υπόλοιπα γράμματα δεν χρειάστηκε να διαβαστούν.`,
      {
        answer: false,
      },
    );
    return r.end();
  }
  const ok = isWord(t, word);
  r.push(
    "fd-word",
    ok
      ? `Ο δρόμος τελειώνει σε σημειωμένο κόμβο. Η λέξη ${word} υπάρχει.`
      : `Ο δρόμος υπάρχει, αλλά ο τελευταίος κόμβος δεν είναι σημειωμένος. Το ${word} είναι μόνο αρχή άλλων λέξεων.`,
    { answer: ok },
  );
  return r.end();
}
/** the first node that is not there on the way to `text` */
const missingOn = (t: Trie, text: string) =>
  prefixes(text)
    .filter((p) => !has(t, p))
    .slice(0, 1);

/** Every word with a prefix. Lines: ac-find, ac-none, ac-word, ac-child, ac-done. Counter: looked. */
export function traceComplete(t: Trie, prefix: string): TrieRun {
  const r = recorder(t, { word: prefix, path: [ROOT] }, missingOn(t, prefix));
  if (!follow(r, prefix, { step: "ac-find", miss: "ac-none" })) return r.end();
  const start = prefix === "" ? ROOT : prefix;
  const walk = (id: string) => {
    const word = isWord(t, id);
    if (id !== start) r.count();
    const next = { current: id, path: [...new Set([...r.s.path, id])] };
    if (word)
      r.push("ac-word", `Στο «${id}» τελειώνει λέξη. Βγαίνει στο ράφι.`, {
        ...next,
        out: [...r.s.out, id],
        say: "λέξη",
      });
    else
      r.push(
        "ac-child",
        id === start
          ? `Από εδώ και κάτω, όλες οι λέξεις αρχίζουν από ${prefix === "" ? "οτιδήποτε" : prefix}. Κοιτάμε τα παιδιά με αλφαβητική σειρά.`
          : `Στο «${id}» δεν τελειώνει λέξη. Συνεχίζουμε στα παιδιά του.`,
        next,
      );
    for (const c of childrenOf(t, id)) walk(c);
  };
  walk(start);
  r.push("ac-done", `Βρέθηκαν: ${list(r.s.out)}. Σε αλφαβητική σειρά, χωρίς ταξινόμηση.`, {
    current: undefined,
  });
  return r.end();
}

/** The longest stored word that `text` starts with. Lines: lp-step, lp-keep, lp-stop, lp-done. */
export function traceLongest(t: Trie, text: string): TrieRun {
  const r = recorder(t, { word: text, path: [ROOT] }, missingOn(t, text));
  let at = ROOT;
  for (const [i, letter] of Array.from(text).entries()) {
    const id = childId(at, letter);
    if (!has(t, id)) {
      r.push("lp-stop", `Κάτω από ${name(at)} δεν υπάρχει ${letter}. Πιο μακριά δεν γίνεται.`, {
        current: undefined,
        missing: id,
      });
      break;
    }
    r.count();
    const next = { current: id, path: [...r.s.path, id], at: i + 1 };
    if (isWord(t, id))
      r.push(
        "lp-keep",
        `Στο «${id}» τελειώνει λέξη. Είναι ${r.s.best ? "μακρύτερη από την προηγούμενη" : "η πρώτη υποψήφια"}: την κρατάμε.`,
        {
          ...next,
          best: id,
          say: "υποψήφια",
        },
      );
    else r.push("lp-step", `Φτάσαμε στο «${id}». Δεν τελειώνει λέξη εδώ, συνεχίζουμε.`, next);
    at = id;
  }
  const { best } = r.s;
  r.push(
    "lp-done",
    best
      ? `Η μακρύτερη αποθηκευμένη λέξη στην αρχή του ${text} είναι η ${best}.`
      : `Καμία αποθηκευμένη λέξη δεν βρίσκεται στην αρχή του ${text}.`,
    { current: undefined, answer: best ?? null },
  );
  return r.end();
}

/** Lines: dl-step, dl-none, dl-unmark, dl-prune, dl-keep. Counter: looked. */
export function traceDelete(t: Trie, word: string): TrieRun {
  const r = recorder(t, { word, path: [ROOT] }, missingOn(t, word));
  if (!follow(r, word, { step: "dl-step", miss: "dl-none" })) return r.end();
  if (!isWord(t, word)) {
    r.push("dl-unmark", `Το ${word} δεν ήταν λέξη. Δεν αλλάζει τίποτα.`, { current: undefined });
    return r.end();
  }
  r.push(
    "dl-unmark",
    `Σβήνουμε το σημάδι. Η λέξη ${word} δεν υπάρχει πια, αλλά οι κόμβοι της έμειναν.`,
    {
      ends: r.s.ends.filter((w) => w !== word),
      say: "χωρίς σημάδι",
    },
  );
  for (const id of prefixes(word).reverse()) {
    const kids = childrenOf(r.s, id);
    if (isWord(r.s, id) || kids.length) {
      r.push(
        "dl-keep",
        isWord(r.s, id)
          ? `Στο «${id}» τελειώνει άλλη λέξη. Μένει, και μαζί του όλοι οι από πάνω.`
          : `Το «${id}» έχει ακόμη παιδιά: ${list(kids.map(letterOf))}. Μένει, και μαζί του όλοι οι από πάνω.`,
        { current: id, say: "μένει" },
      );
      return r.end();
    }
    r.push(
      "dl-prune",
      `Το «${id}» δεν έχει παιδιά ούτε σημάδι. Δεν το χρειάζεται καμία λέξη, άρα φεύγει.`,
      {
        nodes: r.s.nodes.filter((x) => x !== id),
        gone: [...r.s.gone, id],
        path: r.s.path.filter((x) => x !== id),
        current: undefined,
      },
    );
  }
  return r.end();
}

/** What every node keeps when its children are an array, the root last. Line: sl-slots. Counter: looked. */
export function traceSlots(t: Trie): TrieRun {
  const r = recorder(t);
  let used = 0;
  for (const id of below(t, ROOT).reverse()) {
    const kids = childrenOf(t, id);
    used += kids.length;
    r.count();
    const seen = ALPHABET.length * (r.s.path.length + 1);
    r.push(
      "sl-slots",
      `${id === ROOT ? "Η ρίζα" : `Το «${id}»`}: ${kids.length ? `γεμάτες οι θέσεις ${list(kids.map(letterOf))}` : "καμία γεμάτη θέση"}. Ως τώρα ${used} γεμάτες από ${seen}.`,
      { current: id, slots: id, path: [...r.s.path, id] },
    );
  }
  return r.end();
}

import { describe, expect, it } from "vitest";
import { DICTIONARY } from "@/components/viz/tries/TrieLab";
import { trieCode } from "@/content/code/tries";
import {
  BIG,
  COSTS,
  LETTERS,
  LONG_TEXT,
  prefixOf,
  RUNS,
  total,
  TRIE,
  TRIE_STEPS,
  trieCtx,
  WORDS,
} from "@/content/visual/tries";
import {
  ALPHABET,
  below,
  childrenOf,
  EMPTY_TRIE,
  fold,
  has,
  makeWords,
  parentOf,
  prefixCosts,
  ROOT,
  traceComplete,
  traceContains,
  traceDelete,
  traceInsert,
  traceLongest,
  traceSlots,
  trieLayout,
  trieOf,
  writtenOut,
} from "@/lib/algorithms/tries/trie";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** short words over three letters, so that they share beginnings often */
const word = (seed: number) => {
  let out = "";
  for (let k = 1 + (seed % 5), s = seed * 7919 + 13; k > 0; k--, s = (s * 31 + 7) % 9973)
    out += "ΑΒΓ"[s % 3];
  return out;
};
const sets = Array.from({ length: 60 }, (_, i) =>
  [...new Set(Array.from({ length: 1 + (i % 10) }, (_, k) => word(i * 11 + k)))].sort(),
);
const questions = Array.from({ length: 40 }, (_, k) => word(k * 3 + 1));

describe("tries", () => {
  it("insertion in any order builds the trie of the definition", () => {
    for (const words of sets) {
      let t = EMPTY_TRIE;
      for (const w of [...words].reverse()) {
        const { after } = traceInsert(t, w);
        expect(after.added.length).toBe(after.nodes.length - t.nodes.length);
        t = { nodes: after.nodes, ends: after.ends };
      }
      expect(t).toEqual(trieOf(words));
      expect(t.nodes.length).toBeLessThanOrEqual(writtenOut(t));
    }
  });

  it("every question agrees with the plain list of words", () => {
    for (const words of sets) {
      const t = trieOf(words);
      for (const q of questions) {
        const search = traceContains(t, q);
        expect(search.after.answer).toBe(words.includes(q));
        expect(search.after.missing === undefined).toBe(words.some((w) => w.startsWith(q)));
        // one node per letter that was found, never more
        expect(total(search)).toBe(search.after.at);
        const hits = words.filter((w) => w.startsWith(q));
        const complete = traceComplete(t, q);
        expect(complete.after.out).toEqual(hits);
        if (has(t, q)) expect(total(complete)).toBe(q.length - 1 + below(t, q).length);
        const best = words.filter((w) => q.startsWith(w)).sort((a, b) => b.length - a.length)[0];
        expect(traceLongest(t, q).after.answer).toBe(best ?? null);
      }
    }
  });

  it("deletion leaves the trie of the other words", () => {
    for (const words of sets)
      for (const w of [...words, ...questions]) {
        const { after } = traceDelete(trieOf(words), w);
        const rest = trieOf(words.filter((x) => x !== w));
        expect({ nodes: after.nodes, ends: after.ends }).toEqual(rest);
      }
  });

  it("layout: parents over their children, no two nodes on one place", () => {
    for (const words of sets) {
      const t = trieOf(words);
      const { at, rows } = trieLayout(t.nodes);
      expect(Object.keys(at).sort()).toEqual([...t.nodes, ROOT].sort());
      for (const id of t.nodes) {
        expect(at[id].depth).toBe(at[parentOf(id)].depth + 1);
        expect(at[id].depth).toBeLessThan(rows);
      }
      for (const id of [ROOT, ...t.nodes]) {
        const cols = childrenOf(t, id).map((c) => at[c].col);
        if (cols.length) expect(at[id].col).toBe((cols[0] + cols.at(-1)!) / 2);
        for (let k = 1; k < cols.length; k++) expect(cols[k] - cols[k - 1]).toBeGreaterThan(1.99);
      }
    }
  });

  it("array children: one full place per node, except the root", () => {
    for (const words of sets) {
      const t = trieOf(words);
      const last = traceSlots(t).trace.at(-1)!;
      expect(last.message).toContain(
        `${t.nodes.length} γεμάτες από ${ALPHABET.length * (t.nodes.length + 1)}`,
      );
    }
  });

  it("the costs of the chart are those of a real trie", () => {
    const [c] = prefixCosts(1, 200, "ΚΑ");
    const t = trieOf(makeWords(200));
    expect(c.trie).toBe(total(traceComplete(t, "ΚΑ")));
    expect(c.found).toBe(traceComplete(t, "ΚΑ").after.out.length);
    expect([c.words, c.set]).toEqual([200, 200]);
    expect(new Set(makeWords(3000)).size).toBe(3000);
  });

  it("one form for every way to write a word", () => {
    expect(["Νερό", "νερό", "ΝΕΡΟ"].map(fold)).toEqual(["ΝΕΡΟ", "ΝΕΡΟ", "ΝΕΡΟ"]);
    expect(fold("νέος")).toBe("ΝΕΟΣ");
    expect(fold("ΐ")).toBe("Ι");
    const folded = DICTIONARY.map(fold);
    for (const [i, w] of folded.entries()) {
      expect(w.length).toBe(DICTIONARY[i].length);
      expect(
        Array.from(w).every((c) => ALPHABET.includes(c)),
        w,
      ).toBe(true);
    }
    expect(new Set(folded).size).toBe(folded.length);
  });
});

describe("Tries story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect([TRIE.nodes.length, LETTERS]).toEqual([11, 19]);
    expect(RUNS.shared.after.added).toEqual(["ΝΕΡ", "ΝΕΡΟ"]);
    expect(RUNS.inside.after.added).toEqual(["ΝΕΟΣ"]);
    expect(RUNS.inside.after.ends).toEqual(["ΝΕΟ", "ΝΕΟΣ", "ΝΕΡΟ"]);
    expect([RUNS.search.after.answer, total(RUNS.search)]).toEqual([true, 4]);
    expect(RUNS.prefix.after).toMatchObject({ answer: false, at: 3 });
    expect(RUNS.prefix.after.missing).toBeUndefined();
    expect(RUNS.miss.after).toMatchObject({ answer: false, missing: "ΝΟ" });
    expect(total(RUNS.miss)).toBe(1);
    expect(RUNS.complete.after.out).toEqual(["ΝΕΟ", "ΝΕΟΣ", "ΝΕΡΟ"]);
    const bests = RUNS.longest.trace.map((t) => t.state.best).filter(Boolean);
    expect([...new Set(bests)]).toEqual(["ΝΕΟ", "ΝΕΟΣ"]);
    expect(LONG_TEXT.startsWith(RUNS.longest.after.answer as string)).toBe(true);
    expect(RUNS.delete.after.gone).toEqual(["ΝΕΡΟ", "ΝΕΡ"]);
    expect(BIG).toMatchObject({ words: 3000, set: 3000 });
    expect(COSTS).toHaveLength(30);
    expect(BIG.trie).toBeLessThan(BIG.set / 10);
  });

  it("the answers of the labs' challenges", () => {
    expect(traceInsert(TRIE, "ΠΟΤΑΜΙ").after.added).toHaveLength(3);
    expect(traceDelete(TRIE, "ΝΕΟ").after.gone).toEqual([]);
    const rest = trieOf(WORDS.filter((w) => w !== "ΝΕΟ"));
    expect(traceDelete(rest, "ΝΕΟΣ").after.gone).toEqual(["ΝΕΟΣ", "ΝΕΟ"]);
  });

  it("text is complete for every step", () => {
    TRIE_STEPS.forEach((step, k) => {
      const ctx = trieCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(TRIE_STEPS.map((_, k) => trieCtx(k).line));
    const extra = [traceComplete(TRIE, "Α"), traceDelete(TRIE, "Α"), traceLongest(TRIE, "Α")];
    for (const r of [...Object.values(RUNS), ...extra]) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(4 + 3 + 5 + 4 + 5 + 1);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(trieCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

import { describe, expect, it } from "vitest";
import { lcaCode } from "@/content/code/lowest-common-ancestor";
import {
  COSTS,
  LCA_STEPS,
  lcaCtx,
  MISSING,
  prefixOf,
  RUNS,
  SEARCH,
  SIZE,
  total,
  TREE,
} from "@/content/visual/lowest-common-ancestor";
import {
  ancestorsOf,
  costs,
  lcaOf,
  searchTree,
  traceClimb,
  traceDown,
  traceFirstCommon,
  traceReport,
  traceSearchTree,
} from "@/lib/algorithms/lowest-common-ancestor/lca";
import { orderOf } from "@/lib/algorithms/tree-traversals/walks";
import { chain, fromSlots, heightOf, levels, under, type Tree } from "@/lib/algorithms/trees/tree";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const LETTERS = "ABCDEFGHIJKLMNO".split("");
const trees: Tree[] = Array.from({ length: 60 }, (_, i) => {
  const bits = ((i * 7919 + 5) % 32768) | 1;
  return fromSlots(LETTERS.map((x, k) => ((bits >> k) & 1 ? x : null)));
});
const pairs = (t: Tree) => {
  const ids = Object.keys(t.nodes);
  return ids.flatMap((p) => ids.filter((q) => q !== p).map((q) => [p, q] as const));
};

describe("lowest common ancestor", () => {
  it("the definition: under it lie both, under its children never both", () => {
    for (const t of trees)
      for (const [p, q] of pairs(t)) {
        const a = lcaOf(t, p, q)!;
        const both = (id: string | null) => under(t, id).includes(p) && under(t, id).includes(q);
        expect(both(a)).toBe(true);
        expect(both(t.nodes[a].left) || both(t.nodes[a].right)).toBe(false);
      }
  });

  it("every way gives the answer of the definition, for every pair", () => {
    for (const t of trees)
      for (const [p, q] of pairs(t)) {
        const a = lcaOf(t, p, q);
        const runs = [
          traceFirstCommon(t, p, q),
          traceClimb(t, p, q),
          traceDown(t, p, q),
          traceReport(t, p, q),
          traceReport(t, p, q, true),
        ];
        for (const r of runs) {
          expect(r.after.answer).toBe(a);
          expect(r.trace.at(-1)!.state.answer).toBe(a);
        }
      }
  });

  it("counts: climbing is the two distances, one walk reads a node at most once", () => {
    for (const t of trees) {
      const n = Object.keys(t.nodes).length;
      const depth = (x: string) => ancestorsOf(t, x).length - 1;
      for (const [p, q] of pairs(t)) {
        const a = lcaOf(t, p, q)!;
        expect(total(traceClimb(t, p, q), "moves")).toBe(depth(p) + depth(q) - 2 * depth(a));
        const plain = traceReport(t, p, q);
        expect(total(plain)).toBe(n - new Set(plain.after.skipped).size);
        expect(total(traceReport(t, p, q, true))).toBe(n);
      }
    }
  });

  it("a missing node: the plain version answers wrongly, the safe one says null", () => {
    for (const t of trees)
      for (const p of Object.keys(t.nodes)) {
        expect(traceReport(t, p, "?").after.answer).toBe(p);
        const safe = traceReport(t, p, "?", true).after;
        expect([safe.answer, safe.found]).toEqual([null, 1]);
        expect(traceReport(t, "!", "?", true).after).toMatchObject({ answer: null, found: 0 });
      }
  });

  it("a search tree reads one node per level, down to the answer", () => {
    for (const h of [1, 2, 3]) {
      const t = searchTree(h);
      const sorted = orderOf(t, "in").map(Number);
      expect(sorted).toEqual(sorted.map((_, k) => k + 1));
      for (const [p, q] of pairs(t)) {
        const r = traceSearchTree(t, p, q);
        const a = lcaOf(t, p, q)!;
        expect(r.after.answer).toBe(a);
        expect(total(r)).toBe(ancestorsOf(t, a).length);
        // the answer is the only value between the two on the way down
        expect(Number(a)).toBeGreaterThanOrEqual(Math.min(+p, +q));
        expect(Number(a)).toBeLessThanOrEqual(Math.max(+p, +q));
      }
    }
  });

  it("the costs of the chart are those of the traces", () => {
    for (const h of [1, 2, 3, 4]) {
      const t = searchTree(h);
      const [p, q] = levels(t).at(-1)!.slice(-2);
      const c = costs(h);
      expect(c.walk).toBe(total(traceReport(t, p, q)));
      expect(c.search).toBe(total(traceSearchTree(t, p, q)));
    }
    expect(COSTS.at(-1)).toEqual({ height: 7, nodes: 255, walk: 255, search: 7 });
  });

  it("from the root down costs O(n²) on a chain, as the texts say", () => {
    const looked = (n: number) => {
      const ids = Array.from({ length: n }, (_, i) => `n${i}`);
      return total(traceDown(chain(ids), ids[n - 1], ids[n - 2]));
    };
    expect(looked(80) / looked(40)).toBeGreaterThan(3.7);
  });
});

describe("Lowest Common Ancestor story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect([SIZE, heightOf(TREE)]).toEqual([9, 3]);
    expect(ancestorsOf(TREE, "Ι").join("")).toBe("ΙΕΒΑ");
    expect(ancestorsOf(TREE, "Δ").join("")).toBe("ΔΒΑ");
    const answers = Object.entries(RUNS).map(([k, r]) => [k, r.after.answer]);
    expect(Object.fromEntries(answers)).toEqual({
      ancestors: undefined,
      first: "Β",
      climb: "Α",
      down: "Ε",
      report: "Β",
      above: "Β",
      missing: "Β",
      safe: null,
      search: "40",
    });
    expect(TREE.nodes[MISSING]).toBeUndefined();
    expect(total(RUNS.climb, "moves")).toBe(5);
    expect([total(RUNS.above), total(RUNS.missing), total(RUNS.safe)]).toEqual([5, 5, 9]);
    expect(RUNS.above.after.skipped.join("")).toBe("ΔΕΘΙ");
    // steps 7 and 8 make exactly the same calls
    const calls = (r: typeof RUNS.above) => r.trace.map((t) => [t.line, t.state.current]);
    expect(calls(RUNS.above)).toEqual(calls(RUNS.missing));
    const sorted = orderOf(SEARCH, "in").map(Number);
    expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
    expect(RUNS.search.after.path).toEqual(["60", "20", "40"]);
  });

  it("text is complete for every step", () => {
    LCA_STEPS.forEach((step, k) => {
      const ctx = lcaCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(LCA_STEPS.map((_, k) => lcaCtx(k).line));
    const extra = [
      traceClimb(TREE, "Η", "Ι"),
      traceDown(TREE, "Ζ", "Η"),
      traceReport(TREE, "Δ", "Ι", true),
      traceSearchTree(SEARCH, "70", "90"),
    ];
    for (const r of [...Object.values(RUNS), ...extra]) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(1 + 3 + 5 + 3 + 4 + 5 + 3);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(lcaCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

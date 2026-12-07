import { describe, expect, it } from "vitest";
import { parseMatchInput } from "@/components/viz/pattern-matching/PatternLab";
import { idleLine } from "@/components/viz/pattern-matching/PatternWorkspace";
import { matchingCode } from "@/content/code/pattern-matching";
import { CODE_PREFIX, pmCtx, PM_STEPS, RUNS, STORY_TRACE } from "@/content/visual/pattern-matching";
import {
  naiveWorst,
  prefixTable,
  rkHash,
  traceKmp,
  traceNaive,
  traceRabinKarp,
} from "@/lib/algorithms/pattern-matching/matching";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
const word = (rand: () => number, len: number, alphabet = "ABC") =>
  Array.from({ length: len }, () => alphabet[Math.floor(rand() * alphabet.length)]).join("");

describe("pattern matching", () => {
  it("all three methods agree with indexOf on random inputs", () => {
    const rand = rng(7);
    for (let t = 0; t < 600; t++) {
      const text = word(rand, 1 + Math.floor(rand() * 14), t % 3 ? "AB" : "ABCK");
      const pat = word(rand, 1 + Math.floor(rand() * 4), t % 3 ? "AB" : "ABCK");
      const want = text.indexOf(pat);
      expect(traceNaive(text, pat).index, `${text}/${pat}`).toBe(want);
      expect(traceRabinKarp(text, pat).index, `${text}/${pat}`).toBe(want);
      expect(traceKmp(text, pat).index, `${text}/${pat}`).toBe(want);
    }
  });

  it("counters respect the bounds: naive ≤ (n−m+1)·m, KMP ≤ 2n", () => {
    const rand = rng(21);
    for (let t = 0; t < 300; t++) {
      const text = word(rand, 2 + Math.floor(rand() * 14), "AB");
      const pat = word(rand, 1 + Math.floor(rand() * 4), "AB");
      if (pat.length > text.length) continue;
      const nv = traceNaive(text, pat).trace.at(-1)!.counters!.comparisons;
      const kmp = traceKmp(text, pat).trace.at(-1)!.counters!.comparisons;
      expect(nv).toBeLessThanOrEqual(naiveWorst(text.length, pat.length));
      expect(kmp).toBeLessThanOrEqual(2 * text.length);
    }
  });

  it("story numbers: naive 11, worst case 20, Rabin–Karp 3 hash + 5 letters, KMP 8", () => {
    expect(RUNS.story.index).toBe(2);
    expect(RUNS.story.trace.at(-1)!.counters!.comparisons).toBe(11);
    expect(RUNS.worst.trace.at(-1)!.counters!.comparisons).toBe(20);
    expect(naiveWorst(8, 4)).toBe(20);
    expect(RUNS.rk.trace.at(-1)!.counters).toEqual({ hashes: 3, comparisons: 5 });
    expect(RUNS.kmp.trace.at(-1)!.counters!.comparisons).toBe(8);
    expect(prefixTable("ABABC")).toEqual([0, 0, 1, 2, 0]);
    expect(rkHash("ABABC")).toBe(12123);
  });

  it("the rolling hash equals the hash recomputed from scratch", () => {
    const r = traceRabinKarp("ABABABC", "ABABC");
    for (const s of r.trace)
      expect(s.state.hash!.window).toBe(rkHash(s.state.text.slice(s.state.at, s.state.at + 5)));
  });

  it("Rabin–Karp reports a false alarm and still finds the right place", () => {
    // B=2, A=1 → "BA" = 21 = "AK" (A=1, K=11)
    const r = traceRabinKarp("BABAK", "AK");
    expect(r.index).toBe(3);
    const misses = r.trace.filter((s) => s.line === "verify" && s.state.verdict === "miss");
    expect(misses.length).toBe(2);
  });

  it("the KMP jump keeps the known prefix and never moves the text pointer back", () => {
    const jump = RUNS.kmp.trace.find((s) => s.line === "jump")!;
    expect(jump.state.from).toBe(0);
    expect(jump.state.at).toBe(2);
    expect(jump.state.attempts.at(-1)!.known).toBe(2);
    // text index i + j of consecutive comparisons never decreases
    const idx = RUNS.kmp.trace
      .filter((s) => s.line === "match" || s.line === "miss")
      .map((s) => s.state.at + s.state.j!);
    idx.forEach((v, k) => k && expect(v).toBeGreaterThanOrEqual(idx[k - 1]));
  });

  it("lab parser accepts letters and rejects bad input", () => {
    expect(parseMatchInput("abab", "ab")).toEqual({ ok: true, text: "ABAB", pattern: "AB" });
    expect(parseMatchInput("AB C", "A").ok).toBe(false);
    expect(parseMatchInput("AB", "ABC").ok).toBe(false);
    expect(parseMatchInput("A".repeat(17), "A").ok).toBe(false);
  });
});

describe("Pattern Matching story", () => {
  it("steps 1–5 cover the naive story trace exactly", () => {
    const covered = PM_STEPS.filter((s) => s.span).flatMap((s) =>
      Array.from({ length: s.span![1] - s.span![0] + 1 }, (_, i) => s.span![0] + i),
    );
    expect(covered).toEqual(STORY_TRACE.map((_, i) => i));
  });

  it("text is complete for every step", () => {
    PM_STEPS.forEach((step, k) => {
      const v = step.view(pmCtx(k));
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
    });
  });

  it("every trace line (and idle line) exists in all four languages of the code panel", () => {
    const runs: [string, string[]][] = [
      ["bf", [...RUNS.story.trace, ...RUNS.worst.trace].map((s) => s.line!)],
      ["bf", ["none"]],
      ["rk", RUNS.rk.trace.map((s) => s.line!)],
      ["rk", ["none"]],
      ["kmp", [...RUNS.kmp.trace.map((s) => s.line!), "shift", "none"]],
    ];
    PM_STEPS.forEach((s, k) => runs.push([CODE_PREFIX[s.kind], [idleLine(s.kind, pmCtx(k).idle)]]));
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(matchingCode[lang]!);
      for (const p of new Set(Object.values(CODE_PREFIX))) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const [p, lines] of runs)
        for (const l of new Set(lines))
          expect(labels[`${p}-${l}`], `${lang} ${p}-${l}`).toBeDefined();
    }
  });
});

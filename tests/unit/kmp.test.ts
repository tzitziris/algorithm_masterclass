import { describe, expect, it } from "vitest";
import { kmpIdleLine } from "@/components/viz/kmp/KmpWorkspace";
import { kmpCode } from "@/content/code/kmp";
import { CODE_PREFIX, kmpCtx, KMP_STEPS, RUNS, STORY_TRACE } from "@/content/visual/kmp";
import { lpsBrute, prefixTable, traceKmp, traceLps } from "@/lib/algorithms/kmp/kmp";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
const word = (rand: () => number, len: number, alphabet = "AB") =>
  Array.from({ length: len }, () => alphabet[Math.floor(rand() * alphabet.length)]).join("");

describe("KMP", () => {
  it("the traced table equals the brute-force table on random patterns", () => {
    const rand = rng(5);
    for (let t = 0; t < 500; t++) {
      const p = word(rand, 1 + Math.floor(rand() * 10), t % 2 ? "AB" : "ABC");
      expect(traceLps(p).table, p).toEqual(lpsBrute(p));
      expect(prefixTable(p), p).toEqual(lpsBrute(p));
    }
  });

  it("building the table takes at most 2m comparisons", () => {
    const rand = rng(9);
    for (let t = 0; t < 300; t++) {
      const p = word(rand, 1 + Math.floor(rand() * 12));
      const c = traceLps(p).trace.at(-1)!.counters?.comparisons ?? 0;
      expect(c).toBeLessThanOrEqual(2 * p.length);
    }
  });

  it("every table value written by the trace is final", () => {
    const run = traceLps("AABAAAB");
    expect(run.table).toEqual([0, 1, 0, 1, 2, 2, 3]);
    for (const s of run.trace)
      s.state.table!.forEach((v, k) => v !== null && expect(v).toBe(run.table[k]));
  });

  it("story: found at 5 with 13 comparisons (naive 18), a chain of two fallbacks", () => {
    expect(RUNS.story.index).toBe(5);
    expect(RUNS.story.trace.at(-1)!.counters!.comparisons).toBe(13);
    expect(RUNS.naive.trace.at(-1)!.counters!.comparisons).toBe(18);
    const jumps = STORY_TRACE.filter((s) => s.line === "jump").map((s) => [
      s.state.at,
      s.state.tableAt,
    ]);
    expect(jumps).toEqual([
      [2, 3],
      [4, 2],
      [5, 0],
    ]);
    expect(RUNS.build.trace.map((s) => s.line)).toEqual([
      "init",
      "zero",
      "match",
      "match",
      "miss",
      "fall",
      "zero",
      "done",
    ]);
    expect(RUNS.worst.trace.at(-1)!.counters!.comparisons).toBe(12);
    expect(RUNS.worstNaive.trace.at(-1)!.counters!.comparisons).toBe(20);
  });

  it("search comparisons stay within 2n", () => {
    const rand = rng(17);
    for (let t = 0; t < 300; t++) {
      const text = word(rand, 2 + Math.floor(rand() * 14));
      const pat = word(rand, 1 + Math.floor(rand() * 5));
      if (pat.length > text.length) continue;
      const r = traceKmp(text, pat);
      expect(r.index).toBe(text.indexOf(pat));
      expect(r.trace.at(-1)!.counters!.comparisons).toBeLessThanOrEqual(2 * text.length);
    }
  });
});

describe("KMP story", () => {
  it("steps 1–6 cover the search trace exactly", () => {
    const covered = KMP_STEPS.filter((s) => s.span).flatMap((s) =>
      Array.from({ length: s.span![1] - s.span![0] + 1 }, (_, i) => s.span![0] + i),
    );
    expect(covered).toEqual(STORY_TRACE.map((_, i) => i));
  });

  it("text is complete for every step", () => {
    KMP_STEPS.forEach((step, k) => {
      const v = step.view(kmpCtx(k));
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
    });
  });

  it("every trace line (and idle line) exists in all four languages", () => {
    const runs: [string, string[]][] = [
      [
        "ks",
        [...RUNS.story.trace, ...RUNS.worst.trace].map((s) => s.line!).concat("shift", "none"),
      ],
      ["lp", traceLps("AABAAAB").trace.map((s) => s.line!)],
    ];
    KMP_STEPS.forEach((s, k) =>
      runs.push([CODE_PREFIX[s.kind], [kmpIdleLine(s.kind, kmpCtx(k).idle)]]),
    );
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(kmpCode[lang]!);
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

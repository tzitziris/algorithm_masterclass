import { describe, expect, it } from "vitest";
import { LAB_CAP, MAX_ADDS, parseDequeOps } from "@/components/viz/deques/DequeLab";
import { dequeCode } from "@/content/code/deques";
import { DEQUE_STEPS, dequeCtx, prefixOf, RUNS, WORD_NO, WORD_YES } from "@/content/visual/deques";
import { liveValues } from "@/lib/algorithms/circular-buffer/ring";
import {
  makeDeque,
  modelDeque,
  traceDeque,
  tracePalindrome,
  type DOp,
} from "@/lib/algorithms/deques/deque";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
function randomOps(rand: () => number, n: number): DOp[] {
  return Array.from({ length: n }, (_, i) => {
    const side = rand() < 0.5 ? "first" : "last";
    const r = rand();
    if (r < 0.55) return { kind: "add", side, label: String(i) };
    return { kind: r < 0.9 ? "remove" : "peek", side };
  });
}
const END = ["af-write", "al-write", "rf-head", "rl-size"];

describe("deque on a growing ring", () => {
  it("matches a reference model on random scripts, and the rail and the ring always agree", () => {
    const rand = rng(25);
    for (let t = 0; t < 400; t++) {
      const cap = 1 + Math.floor(rand() * 5);
      const ops = randomOps(rand, 1 + Math.floor(rand() * 30));
      const run = traceDeque(makeDeque([], cap), ops);
      const ref = modelDeque([], ops);
      expect(run.after.items.map((x) => x.label)).toEqual(ref.deque);
      const results = run.trace
        .filter((s) => /rf-head|rl-size|peek$|empty$/.test(s.line!))
        .map((s) => s.state.result ?? null);
      expect(results).toEqual(ref.results);
      for (const { state: s, line } of run.trace) {
        if (!END.includes(line!)) continue;
        expect(liveValues(s.ring)).toEqual(s.items.map((x) => x.label));
        expect(s.ring.tail).toBe((s.ring.head + s.ring.size) % s.ring.cap);
        expect(((s.ring.headTurns % s.ring.cap) + s.ring.cap) % s.ring.cap).toBe(s.ring.head);
        expect(((s.ring.tailTurns % s.ring.cap) + s.ring.cap) % s.ring.cap).toBe(s.ring.tail);
      }
    }
  });

  it("nobody on the rail ever moves, positions are consecutive and inside the rail", () => {
    const rand = rng(3);
    for (let t = 0; t < 200; t++) {
      const run = traceDeque(makeDeque([], 4), randomOps(rand, 20));
      const pos = new Map<string, number>();
      for (const { state: s } of run.trace) {
        s.items.forEach((x, i) => {
          expect(pos.get(x.id) ?? x.pos).toBe(x.pos);
          pos.set(x.id, x.pos);
          expect(x.pos).toBe(s.items[0].pos + i);
          expect(x.pos).toBeGreaterThanOrEqual(s.view.lo);
          expect(x.pos).toBeLessThanOrEqual(s.view.hi);
        });
      }
    }
  });

  it("palindrome check agrees with reversing, in at most n/2 comparisons", () => {
    const words = ["", "Α", "ΑΑ", "ΑΒ", "ΑΒΑ", "ΑΒΒΑ", "ΑΒΓΑ", WORD_YES, WORD_NO, "ΣΑΒΒΑΣ"];
    for (const w of words) {
      const run = tracePalindrome(w);
      expect(run.verdict, w).toBe([...w].reverse().join("") === w);
      expect(run.trace.at(-1)!.counters!.pairs).toBeLessThanOrEqual(Math.floor(w.length / 2));
    }
    expect(RUNS.no.trace.at(-1)!.counters!.pairs).toBe(2);
    expect(RUNS.no.after.items.map((x) => x.label)).toEqual(["Λ"]);
  });

  it("story: both ends, stack and queue from one structure, head steps back from cell 0 to 5", () => {
    expect(RUNS.addFirst.after.items.map((x) => x.label)).toEqual(["10", "20", "30", "40", "50"]);
    expect(RUNS.removeLast.after.items.map((x) => x.label)).toEqual(["20", "30", "40"]);
    expect(RUNS.both.after.outLast.map((x) => x.label)).toEqual(["3"]);
    expect(RUNS.both.after.outFirst.map((x) => x.label)).toEqual(["1"]);
    const back = RUNS.ring.trace[0].state.ring;
    expect(back.head).toBe(5);
    expect(back.headTurns).toBe(-1);
    expect(back.wrapped).toBe("back");
    expect(RUNS.ring.after.ring.data).toEqual(["20", "30", "40", "50", null, "10"]);
  });

  it("lab input and growth", () => {
    expect(parseDequeOps("af 1; addLast(2); rf; peekLast()")).toEqual({
      ok: true,
      value: [
        { kind: "add", side: "first", label: "1" },
        { kind: "add", side: "last", label: "2" },
        { kind: "remove", side: "first" },
        { kind: "peek", side: "last" },
      ],
    });
    for (const bad of ["", "af", "rf 2", "push 3", "al 123"])
      expect(parseDequeOps(bad).ok, bad).toBe(false);
    expect(
      parseDequeOps(
        Array(MAX_ADDS + 1)
          .fill("al 1")
          .join(";"),
      ).ok,
    ).toBe(false);
    const p = parseDequeOps("af 1; af 2; af 3; af 4; af 5") as { ok: true; value: DOp[] };
    const run = traceDeque(makeDeque([], LAB_CAP), p.value);
    expect(run.after.ring.cap).toBe(8);
    expect(run.trace.at(-1)!.counters!.copies).toBe(4);
    expect(liveValues(run.after.ring)).toEqual(["5", "4", "3", "2", "1"]);
  });
});

describe("Deques story", () => {
  it("text is complete for every step", () => {
    DEQUE_STEPS.forEach((step, k) => {
      const ctx = dequeCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set<string>([
      "af-grow",
      "al-grow",
      "rf-empty",
      "rl-empty",
      "kf-peek",
      "kl-peek",
    ]);
    DEQUE_STEPS.forEach((_, k) => {
      const ctx = dequeCtx(k);
      lines.add(ctx.line);
      for (const m of ctx.micro) lines.add(m.line!);
    });
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(dequeCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

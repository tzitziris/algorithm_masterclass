import { describe, expect, it } from "vitest";
import { MAX_DEPTH, parseBracketText } from "@/components/viz/balanced-brackets/BBLab";
import { bracketsCode } from "@/content/code/balanced-brackets";
import { BB_STEPS, bbCtx, countsOf, RUNS, TEXT } from "@/content/visual/balanced-brackets";
import {
  balancedByErasing,
  CLOSER,
  traceBrackets,
} from "@/lib/algorithms/balanced-brackets/brackets";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** every text over the alphabet, up to the given length */
function* texts(alphabet: string, max: number, prefix = ""): Generator<string> {
  if (prefix) yield prefix;
  if (prefix.length < max) for (const c of alphabet) yield* texts(alphabet, max, prefix + c);
}

describe("bracket matching with a stack", () => {
  it("agrees with the erasing reference on every text of up to 6 brackets", () => {
    let n = 0;
    for (const t of texts("()[]{}", 6)) {
      expect(traceBrackets(t).verdict === "ok", t).toBe(balancedByErasing(t));
      n++;
    }
    expect(n).toBe(55986);
  });

  it("keeps exactly the unclosed brackets on the stack, and pairs never cross", () => {
    for (const t of texts("([)]a", 6)) {
      const run = traceBrackets(t);
      for (const { state: s, counters: c } of run.trace) {
        expect(s.stack).toEqual([...s.stack].sort((a, b) => a - b));
        expect(c!.push - c!.pop).toBe(s.stack.length);
        expect(s.pairs.length).toBe(c!.pop);
        expect(c!.read).toBe(s.read);
      }
      for (const [a, b] of run.after.pairs) {
        expect(CLOSER[t[a]]).toBe(t[b]);
        for (const [x, y] of run.after.pairs) expect(a < x && x < b && b < y).toBe(false);
      }
      expect(run.trace.at(-1)!.counters!.push).toBeLessThanOrEqual(t.length);
    }
  });

  it("names each failure, where it happens, and stops there", () => {
    expect(RUNS.wrong.verdict).toBe("wrong");
    expect(RUNS.wrong.after.read).toBe(3);
    expect(countsOf("([)]").every((r) => r.opens === r.closes)).toBe(true);
    expect(RUNS.none.verdict).toBe("none");
    expect(RUNS.none.after.i).toBe(2);
    expect(RUNS.left.verdict).toBe("left");
    expect(RUNS.left.after.stack).toEqual([0]);
    expect(traceBrackets(")").trace.at(-1)!.line).toBe("bb-none");
    expect(traceBrackets("").verdict).toBe("ok");
  });

  it("letters are read but never touch the stack", () => {
    expect(RUNS.real.verdict).toBe("ok");
    expect(RUNS.real.after.pairs).toEqual([
      [3, 5],
      [1, 6],
    ]);
    expect(RUNS.real.trace.at(-1)!.counters).toEqual({ read: 7, push: 2, pop: 2 });
  });

  it("lab input", () => {
    expect(parseBracketText(" ( [ ] ) ")).toEqual({ ok: true, value: "([])" });
    expect(parseBracketText("").ok).toBe(false);
    expect(parseBracketText("abc").ok).toBe(false);
    expect(parseBracketText("()".repeat(7)).ok).toBe(false);
    expect(parseBracketText("(".repeat(MAX_DEPTH)).ok).toBe(true);
    expect(parseBracketText("(".repeat(MAX_DEPTH + 1)).ok).toBe(false);
  });
});

describe("Balanced Brackets story", () => {
  it("steps 2–6 cover the one run of the main text, each starting where the last ended", () => {
    const slices = BB_STEPS.filter((s) => s.run === "main" && s.from !== undefined);
    expect(slices[0].from).toBe(0);
    slices.slice(1).forEach((s, k) => expect(s.from).toBe(slices[k].to));
    expect(slices.at(-1)!.to).toBe(RUNS.main.trace.length - 1);
    const stacks = BB_STEPS.slice(1, 6).map((_, k) =>
      bbCtx(k + 1)
        .idle.stack.map((i) => TEXT[i])
        .join(""),
    );
    expect(stacks).toEqual(["{", "{[(", "{[", "{", ""]);
  });

  it("text is complete for every step", () => {
    BB_STEPS.forEach((step, k) => {
      const ctx = bbCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line exists in all four languages", () => {
    const lines = new Set(["bb-begin", "bb-end"]);
    for (const r of Object.values(RUNS)) for (const s of r.trace) lines.add(s.line!);
    expect(lines.size).toBe(9);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(bracketsCode[lang]!);
      for (const l of lines) expect(labels[l], `${lang} ${l}`).toBeDefined();
    }
  });
});

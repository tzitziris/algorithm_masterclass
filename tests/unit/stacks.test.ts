import { describe, expect, it } from "vitest";
import { parseStackOps, runStackLab } from "@/components/viz/stacks/StackLab";
import { stackCode } from "@/content/code/stacks";
import { prefixOf, RUNS, stackCtx, STACK_STEPS, START } from "@/content/visual/stacks";
import { makeStack, modelStack, traceStack, type StackOp } from "@/lib/algorithms/stacks/stack";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("stack on an array", () => {
  it("matches a reference model on random scripts (contents, popped order, results)", () => {
    const rand = rng(9);
    for (let t = 0; t < 300; t++) {
      const ops: StackOp[] = Array.from({ length: 1 + Math.floor(rand() * 12) }, () => {
        const r = rand();
        return r < 0.5
          ? { kind: "push", label: String(Math.floor(rand() * 100)) }
          : r < 0.8
            ? { kind: "pop" }
            : { kind: "peek" };
      });
      const cap = 1 + Math.floor(rand() * 4);
      const run = traceStack(makeStack([], cap), ops);
      const ref = modelStack([], ops);
      expect(run.after.items.map((i) => i.label)).toEqual(ref.stack);
      const results = run.trace
        .filter((s) => s.line === "pp-pop" || s.line === "pk-peek" || s.line === "pp-underflow")
        .map((s) => (s.line === "pp-underflow" ? null : s.state.result));
      expect(results).toEqual(ref.results);
      // the array always has room for what it holds, and only grows by doubling
      for (const s of run.trace) expect(s.state.items.length).toBeLessThanOrEqual(s.state.cap);
      expect(Math.log2(run.after.cap / cap) % 1).toBe(0);
    }
  });

  it("growth copies every item once per doubling; amortised copies stay under 2n", () => {
    for (let n = 1; n <= 40; n++) {
      const ops: StackOp[] = Array.from({ length: n }, (_, i) => ({
        kind: "push",
        label: String(i),
      }));
      const run = traceStack(makeStack([], 1), ops);
      expect(run.trace.at(-1)!.counters!.copies).toBeLessThan(2 * n);
      expect(run.after.cap).toBeGreaterThanOrEqual(n);
      expect(run.after.cap).toBeLessThan(2 * n + 1);
    }
  });

  it("story: push 31 fills 4 slots, peek leaves it, pops come out 31, 22, 15, 7, then an error; 40 doubles the array", () => {
    expect(START.items.map((i) => i.label)).toEqual(["7", "15", "22"]);
    expect(RUNS.push.after.items.length).toBe(4);
    expect(RUNS.peek.after.items.length).toBe(4);
    expect(RUNS.peek.after.result).toBe("31");
    expect(RUNS.empty.after.output.map((i) => i.label)).toEqual(["31", "22", "15", "7"]);
    expect(RUNS.empty.trace.at(-1)!.line).toBe("pp-underflow");
    expect(RUNS.grow.trace.map((s) => s.line)).toEqual(["ps-grow", "ps-push"]);
    expect(RUNS.grow.after.cap).toBe(8);
    expect(RUNS.grow.trace.at(-1)!.counters!.copies).toBe(4);
    expect(RUNS.calls.after.output.map((i) => i.label)).toEqual(["draw()"]);
    expect(RUNS.calls.after.items.map((i) => i.label)).toEqual(["main()", "render()"]);
  });

  it("each played step starts where it is shown to start (pushed cubes come from the tray, so they slide)", () => {
    STACK_STEPS.forEach((_, k) => {
      const ctx = stackCtx(k);
      if (ctx.micro.length < 2) return;
      const a = ctx.micro[0].state;
      const b = ctx.micro[1].state;
      // every cube in the stack after the first move was already on stage before it
      const before = new Set([...a.items, ...(a.input ? [a.input] : [])].map((i) => i.id));
      const fromNowhere = b.items.filter((i) => !before.has(i.id)).map((i) => i.id);
      expect(fromNowhere, STACK_STEPS[k].id).toEqual([]);
    });
  });

  it("lab helpers", () => {
    expect(parseStackOps("push 5; pop; peek")).toEqual({
      ok: true,
      value: [{ kind: "push", label: "5" }, { kind: "pop" }, { kind: "peek" }],
    });
    expect(parseStackOps("push(7)")).toEqual({ ok: true, value: [{ kind: "push", label: "7" }] });
    expect(parseStackOps("push").ok).toBe(false);
    expect(parseStackOps("pop 3").ok).toBe(false);
    expect(parseStackOps("shift").ok).toBe(false);
    const lab = runStackLab(
      1,
      (
        parseStackOps("push 1; push 2; push 3; pop; pop; pop; pop") as {
          ok: true;
          value: StackOp[];
        }
      ).value,
    );
    expect(lab.grows).toBe(2);
    expect(lab.errors).toBe(1);
  });
});

describe("Stacks story", () => {
  it("text is complete for every step", () => {
    STACK_STEPS.forEach((step, k) => {
      const ctx = stackCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line (story and lab) and its function range exist in all four languages", () => {
    const lines = new Set<string>();
    STACK_STEPS.forEach((_, k) => {
      const ctx = stackCtx(k);
      lines.add(ctx.line);
      for (const m of ctx.micro) lines.add(m.line!);
    });
    for (const s of runStackLab(1, [
      { kind: "peek" },
      { kind: "push", label: "1" },
      { kind: "push", label: "2" },
    ]).run.trace)
      lines.add(s.line!);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(stackCode[lang]!);
      for (const l of lines) {
        expect(labels[l], `${lang} ${l}`).toBeDefined();
        expect(labels[`${prefixOf(l)}-begin`], `${lang} ${prefixOf(l)}-begin`).toBeDefined();
        expect(labels[`${prefixOf(l)}-end`], `${lang} ${prefixOf(l)}-end`).toBeDefined();
      }
    }
  });
});

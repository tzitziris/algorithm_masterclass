import { describe, expect, it } from "vitest";
import { parseFSValues, runFSOp, type FSOp } from "@/components/viz/fast-slow/FSLab";
import { layoutOf } from "@/components/viz/fast-slow/FSScene";
import { fastSlowCode } from "@/content/code/fast-slow";
import { CODE_PREFIX, fsCtx, FS_STEPS, LOOP, RUNS } from "@/content/visual/fast-slow";
import {
  bruteForce,
  gapOf,
  makeList,
  shape,
  traceCycle,
  traceEntry,
  traceMiddle,
  valueOf,
} from "@/lib/algorithms/fast-slow/floyd";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const lists = function* () {
  for (let n = 1; n <= 8; n++) {
    const vals = Array.from({ length: n }, (_, i) => i * 7 + 3);
    yield { n, loop: null as number | null, list: makeList(vals) };
    for (let k = 0; k < n; k++) yield { n, loop: k as number | null, list: makeList(vals, k) };
  }
};

describe("fast & slow pointers", () => {
  it("shape: mu and lambda of every list", () => {
    for (const { n, loop, list } of lists()) {
      const sh = shape(list);
      expect(sh.mu + sh.lambda).toBe(n);
      expect(sh.lambda).toBe(loop === null ? 0 : n - loop);
      expect(sh.mu).toBe(loop === null ? n : loop);
    }
  });

  it("middle matches the brute force (second middle for even length)", () => {
    for (const { n, loop, list } of lists()) {
      if (loop !== null) continue;
      const run = traceMiddle(list);
      expect(run.after.slow).toBe(bruteForce(list).middle);
      expect(run.after.rounds.length).toBe(Math.floor(n / 2));
      expect(run.after.fastHops).toBe(2 * run.after.slowHops);
      expect(run.after.fast === null).toBe(n % 2 === 0);
      expect(run.trace.at(-1)!.line).toBe("done");
    }
  });

  it("cycle check: meets iff there is a loop, within mu + lambda rounds", () => {
    for (const { list } of lists()) {
      const run = traceCycle(list);
      const { mu, lambda } = shape(list);
      expect(Boolean(run.after.met)).toBe(lambda > 0);
      expect(run.after.rounds.length).toBeLessThanOrEqual(mu + lambda);
      expect(run.trace.at(-1)!.line).toBe(lambda ? "meet" : "none");
      for (const s of run.trace) expect(s.state.fastHops).toBe(2 * s.state.slowHops);
    }
  });

  it("inside the loop the gap shrinks by exactly one per round", () => {
    for (const { list } of lists()) {
      const gaps = traceCycle(list).after.rounds.map((r) => r.gap);
      for (let i = 1; i < gaps.length; i++)
        if (gaps[i - 1] !== null && gaps[i] !== null) expect(gaps[i]).toBe(gaps[i - 1]! - 1);
    }
  });

  it("second phase finds the loop start after exactly mu hops", () => {
    for (const { loop, list } of lists()) {
      if (loop === null) continue;
      const ent = traceEntry(traceCycle(list).after);
      expect(ent.after.entry).toBe(bruteForce(list).entry);
      expect(ent.after.rounds.length).toBe(shape(list).mu);
      expect(ent.trace[0].line).toBe("reset");
      expect(ent.trace.at(-1)!.line).toBe("found");
    }
  });

  it("story numbers: middle 15, second middle 22, meet on 30 in 4 rounds, gap 2 → 1, start 15 after 2 hops", () => {
    expect(valueOf(RUNS.middle.after, RUNS.middle.after.slow)).toBe(15);
    expect(valueOf(RUNS.even.after, RUNS.even.after.slow)).toBe(22);
    expect(RUNS.even.after.fast).toBeNull();
    expect(valueOf(RUNS.cycle.after, RUNS.cycle.after.met!)).toBe(30);
    expect(RUNS.cycle.after.rounds.map((r) => r.gap)).toEqual([null, 2, 1, 0]);
    expect(valueOf(RUNS.entry.after, RUNS.entry.after.entry!)).toBe(15);
    expect(RUNS.entry.after.rounds.length).toBe(2);
    expect(gapOf(LOOP, "n30", "n37")).toBe(1);
  });

  it("layout: no two nodes overlap, the loop is a ring after the tail", () => {
    for (const { list } of lists()) {
      const { pos } = layoutOf(list);
      const ps = [...pos.values()];
      for (let i = 0; i < ps.length; i++)
        for (let j = i + 1; j < ps.length; j++) {
          const far = Math.abs(ps[i].t - ps[j].t) >= 1.2 || Math.abs(ps[i].d - ps[j].d) >= 1.1;
          expect(far, `${JSON.stringify(ps[i])} ${JSON.stringify(ps[j])}`).toBe(true);
        }
    }
  });

  it("lab helpers", () => {
    expect(parseFSValues("4, 9, 15")).toEqual({ ok: true, value: [4, 9, 15] });
    expect(parseFSValues("1, 1").ok).toBe(false);
    expect(parseFSValues("1,2,3,4,5,6,7,8,9").ok).toBe(false);
    expect(parseFSValues("").ok).toBe(false);
    const run = runFSOp(makeList([1, 2, 3, 4], 1), "entry");
    expect(valueOf(run.after, run.after.entry!)).toBe(2);
    expect(runFSOp(makeList([1, 2, 3]), "entry").after.entry).toBeUndefined();
  });
});

describe("Fast & Slow Pointers story", () => {
  it("text is complete for every step", () => {
    FS_STEPS.forEach((step, k) => {
      const ctx = fsCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object|null στο null/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("consecutive slices join up", () => {
    FS_STEPS.forEach((step, k) => {
      const next = FS_STEPS[k + 1];
      if (!next || next.from === undefined || next.kind !== step.kind || step.to === undefined)
        return;
      expect(next.from, `${step.id} → ${next.id}`).toBe(step.to);
    });
  });

  it("every trace line and idle line exists in all four languages", () => {
    const runs: [string, string[]][] = [
      ["md", [...RUNS.middle.trace, ...RUNS.even.trace].map((s) => s.line!)],
      ["cy", RUNS.cycle.trace.map((s) => s.line!)],
      ["cy", ["none"]],
      ["en", RUNS.entry.trace.map((s) => s.line!)],
    ];
    FS_STEPS.forEach((s, k) => runs.push([CODE_PREFIX[s.kind], [fsCtx(k).line]]));
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(fastSlowCode[lang]!);
      for (const p of new Set(Object.values(CODE_PREFIX))) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const [p, lines] of runs)
        for (const l of new Set(lines))
          expect(labels[`${p}-${l}`], `${lang} ${p}-${l}`).toBeDefined();
    }
  });

  it("lab runs use only lines that exist in the code", () => {
    const { labels } = parseMarkers(fastSlowCode.java!);
    const prefixOf = {
      start: "",
      hop: "",
      done: "md",
      meet: "cy",
      none: "cy",
      reset: "en",
      found: "en",
    };
    for (const { list } of lists())
      for (const op of ["middle", "cycle", "entry"] as FSOp[]) {
        if (op === "middle" && shape(list).lambda) continue;
        for (const s of runFSOp(list, op).trace) {
          const p = s.state.phase === "middle" ? "md" : s.state.phase === "cycle" ? "cy" : "en";
          expect(
            prefixOf[s.line as keyof typeof prefixOf] === "" ||
              prefixOf[s.line as keyof typeof prefixOf] === p,
          ).toBe(true);
          expect(labels[`${p}-${s.line}`], `${op} ${p}-${s.line}`).toBeDefined();
        }
      }
  });
});

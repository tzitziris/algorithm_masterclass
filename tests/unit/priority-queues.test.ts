import { describe, expect, it } from "vitest";
import { pqCode } from "@/content/code/priority-queues";
import {
  BIG,
  CHANGE,
  count,
  COSTS,
  FIRST,
  PQ_STEPS,
  pqCtx,
  prefixOf,
  roomFor,
  RUNS,
  URGENT,
} from "@/content/visual/priority-queues";
import {
  first,
  isHole,
  label,
  parentOf,
  plainQueue,
  still,
  traceChange,
  traceEvents,
  traceLazyChange,
  tracePop,
  tracePush,
  type Entry,
  type PQState,
} from "@/lib/algorithms/priority-queues/pq";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const NAMES = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠ";
/** arrivals with many ties, the same ones every time */
const arrivals = Array.from({ length: 40 }, (_, i) =>
  Array.from({ length: 1 + (i % 14) }, (_, k): Entry => {
    const name = NAMES[k];
    return { id: name, name, pri: (k * 5 + i * 3) % 4, seq: k + 1 };
  }),
);
const isQueue = (s: PQState) =>
  s.entries.every((e, i) => i === 0 || !first(e, s.entries[parentOf(i)], s.fair));
const byRule = (xs: readonly Entry[], fair: boolean) =>
  [...xs].sort((a, b) => a.pri - b.pri || (fair ? a.seq - b.seq : 0));

describe("priority queues", () => {
  it("push keeps the rule; popping all gives the order of priority, stable when fair", () => {
    for (const xs of arrivals)
      for (const fair of [false, true]) {
        const pushed = tracePush(still({ entries: [], fair }), xs).after;
        expect(isQueue(pushed)).toBe(true);
        expect(pushed.waiting.map((e) => e.name)).toEqual(xs.map((e) => e.name));
        const out = tracePop(pushed, 99).after;
        expect(out.entries).toEqual([]);
        expect(out.served.map((e) => e.pri)).toEqual(byRule(xs, fair).map((e) => e.pri));
        if (fair)
          expect(out.served.map((e) => e.name)).toEqual(byRule(xs, true).map((e) => e.name));
      }
  });

  it("without the order of arrival, some equal priorities come out out of order", () => {
    const unfair = arrivals.filter((xs) => {
      const out = tracePop(tracePush(still({ entries: [], fair: false }), xs).after, 99).after
        .served;
      return out.some((e, i) => out.slice(i + 1).some((x) => x.pri === e.pri && x.seq < e.seq));
    });
    expect(unfair.length).toBeGreaterThan(0);
  });

  it("a change through the map and a lazy change serve everyone in the same order", () => {
    for (const xs of arrivals.filter((a) => a.length > 2)) {
      const base = tracePush(still({ entries: [], fair: true }), xs).after;
      for (const [k, victim] of xs.entries()) {
        const pri = (k * 7) % 5;
        const direct = traceChange(base, victim.name, pri).after;
        expect(isQueue(direct)).toBe(true);
        expect(direct.entries).toHaveLength(xs.length);
        const lazy = traceLazyChange(base, victim.name, pri, `${victim.name}'`).after;
        expect(lazy.entries).toHaveLength(xs.length + 1);
        expect(lazy.entries.filter((e) => e.stale)).toHaveLength(1);
        const a = tracePop(direct, 99).after.served.map(label);
        const b = tracePop(lazy, 99);
        expect(b.after.served.map(label)).toEqual(a);
        expect(b.trace.filter((t) => t.line === "lz-skip")).toHaveLength(1);
      }
    }
  });

  it("events come out in order of time, the ones they cause included", () => {
    const run = traceEvents([
      { name: "Α", time: 4, then: { name: "Ε", delay: 1 } },
      { name: "Β", time: 2, then: { name: "Δ", delay: 5 } },
      { name: "Γ", time: 6 },
    ]);
    const times = run.after.served.map((e) => e.pri);
    expect(times).toEqual([...times].sort((x, y) => x - y));
    expect(run.after.served.map((e) => e.name)).toEqual(["Β", "Α", "Ε", "Γ", "Δ"]);
    const nows = run.trace.filter((t) => t.line === "ev-next").map((t) => t.state.now);
    expect(nows).toEqual(times);
  });

  it("the plain queue agrees, and the chart comes from it", () => {
    const q = plainQueue(true);
    for (const e of arrivals[13]) q.push(e);
    q.change("Β", -1);
    expect(q.pop()?.name).toBe("Β");
    expect(COSTS).toHaveLength(30);
    expect(BIG.n).toBe(3000);
    expect(BIG.heap).toBeLessThan(BIG.sorted / 20);
    expect(BIG.heap).toBeLessThan(BIG.unsorted / 20);
  });
});

describe("Priority queues story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect(RUNS.concept.after.entries[0].name).toBe("Β");
    expect(RUNS.concept.after.waiting.map(label)).toEqual(FIRST.map(label));
    expect(count(RUNS.routine, "compares")).toBe(1);
    expect(RUNS.urgent.after.entries[0].name).toBe(URGENT.name);
    expect(count(RUNS.urgent, "swaps")).toBe(2);
    expect(RUNS.pop.after.served.map((e) => e.name)).toEqual(["Ε"]);
    expect(RUNS.pop.after.entries[0].name).toBe("Β");
    expect(RUNS.unfair.after.served.map((e) => e.name)).toEqual(["Β", "Γ"]);
    expect(RUNS.fair.after.served.map((e) => e.name)).toEqual(["Β", "Α"]);
    expect(RUNS.change.after.entries[0]).toMatchObject({ name: CHANGE.name, pri: CHANGE.pri });
    expect(RUNS.lazy.after.entries).toHaveLength(5);
    expect(RUNS.lazy.after.waiting).toHaveLength(4);
    expect(RUNS.drain.after.served.map((e) => e.name)).toEqual(["Ε", "Δ", "Β", "Γ", "Α"]);
    expect(RUNS.drain.trace.filter((t) => t.line === "lz-skip")).toHaveLength(1);
    expect(RUNS.events.after.served.map((e) => `${e.name}@${e.pri}`)).toEqual([
      "Β@1",
      "Α@3",
      "Δ@4",
      "Γ@5",
    ]);
    expect(roomFor(RUNS.drain, RUNS.lazy.after)).toEqual({ waiting: 4, served: 5 });
    for (const run of Object.values(RUNS))
      for (const t of run.trace)
        expect(t.state.entries.filter(isHole).length).toBeLessThanOrEqual(1);
  });

  it("the answers of the practice questions", () => {
    const e = (name: string, pri: number, seq: number): Entry => ({ id: name, name, pri, seq });
    const five = tracePush(still({ entries: [], fair: true }), [
      e("Α", 5, 1),
      e("Β", 2, 2),
      e("Γ", 8, 3),
      e("Δ", 1, 4),
      e("Ε", 4, 5),
    ]).after;
    expect(
      tracePop(five, 99)
        .after.served.map((x) => x.name)
        .join(""),
    ).toBe("ΔΒΕΑΓ");
    const two = tracePush(still({ entries: [], fair: true }), [e("Α", 5, 1), e("Β", 3, 2)]).after;
    const lazy = traceLazyChange(two, "Α", 1, "Α'");
    expect(lazy.after.entries).toHaveLength(3);
    const out = tracePop(lazy.after, 99);
    expect(out.after.served.map(label)).toEqual(["Α1", "Β3"]);
    expect(out.trace.filter((t) => t.line === "lz-skip")).toHaveLength(1);
  });

  it("text is complete for every step", () => {
    PQ_STEPS.forEach((step, k) => {
      const ctx = pqCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(PQ_STEPS.map((_, k) => pqCtx(k).line));
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(2 + 3 + 3 + 4 + 2 + 2 + 2);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(pqCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

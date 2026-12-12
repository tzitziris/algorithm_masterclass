import { describe, expect, it } from "vitest";
import { MAX_ENQUEUES, parseQueueOps } from "@/components/viz/queues/QueueLab";
import { queueCode } from "@/content/code/queues";
import {
  ARRIVALS,
  dequeueCost,
  prefixOf,
  QUEUE_ORDER,
  QUEUE_STEPS,
  queueCtx,
  RUNS,
  STACK_ORDER,
} from "@/content/visual/queues";
import {
  arrayMoves,
  makeQueue,
  modelQueue,
  traceArrayDequeue,
  traceQueue,
  type QOp,
  type QState,
} from "@/lib/algorithms/queues/queue";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
const labels = (xs: { label: string }[]) => xs.map((x) => x.label);

function randomOps(rand: () => number): QOp[] {
  return Array.from({ length: 1 + Math.floor(rand() * 14) }, () => {
    const r = rand();
    return r < 0.5
      ? { kind: "enqueue", label: String(Math.floor(rand() * 100)) }
      : r < 0.85
        ? { kind: "dequeue" }
        : { kind: "peek" };
  });
}

describe("linked queue", () => {
  it("matches a reference model on random scripts (waiting, order out, results)", () => {
    const rand = rng(23);
    for (let t = 0; t < 400; t++) {
      const ops = randomOps(rand);
      const run = traceQueue(makeQueue([]), ops);
      const ref = modelQueue([], ops);
      expect(labels(run.after.items)).toEqual(ref.queue);
      expect(labels(run.after.output)).toEqual(ref.left);
      const results = run.trace
        .filter((s) => ["dq-front", "dq-empty", "pk-peek", "pk-empty"].includes(s.line!))
        .map((s) => s.state.result ?? null);
      expect(results).toEqual(ref.results);
    }
  });

  it("pointers hold the two ends after every operation, and nobody waiting ever moves", () => {
    const rand = rng(5);
    for (let t = 0; t < 200; t++) {
      const run = traceQueue(makeQueue([]), randomOps(rand));
      const col = new Map<string, number>();
      let prev: QState = run.before;
      for (const { state: s, line } of run.trace) {
        for (const x of [...s.input, ...s.items, ...s.output]) {
          expect(col.get(x.id) ?? x.col).toBe(x.col);
          col.set(x.id, x.col);
        }
        expect(Math.max(0, ...col.values())).toBeLessThan(s.cells);
        if (["en-rear", "dq-clear", "pk-peek"].includes(line!)) {
          expect(s.front).toBe(s.items[0]?.id ?? null);
          expect(s.rear).toBe(s.items.at(-1)?.id ?? null);
        }
        // the same items are always on stage, in arrival order
        const all = (q: QState) => [...q.output, ...q.items, ...q.input].map((x) => x.id);
        expect(all(s)).toEqual(all(prev));
        prev = s;
      }
    }
  });

  it("costs: 1–2 pointer writes per operation, n − 1 moves on the array", () => {
    for (let n = 1; n <= 12; n++) {
      const xs = Array.from({ length: n }, (_, i) => String(i));
      const all = traceArrayDequeue(xs, n);
      expect(all.trace.at(-1)!.counters!.moves).toBe((n * (n - 1)) / 2);
      expect(labels(all.after.output)).toEqual(xs);
      const drain: QOp[] = xs.map(() => ({ kind: "dequeue" }));
      expect(arrayMoves(drain, xs)).toBe((n * (n - 1)) / 2);
      expect(traceQueue(makeQueue(xs), drain).trace.at(-1)!.counters!.writes).toBe(n + 1);
    }
    expect(dequeueCost(1000)).toEqual({ n: 1000, moves: 999, writes: 1 });
  });

  it("story: 10, 20, 30, 40 leave in order, a stack reverses them, the empty queue clears both pointers", () => {
    expect(QUEUE_ORDER).toEqual(ARRIVALS);
    expect(STACK_ORDER).toEqual([...ARRIVALS].reverse());
    expect(RUNS.enqueue.trace.map((s) => s.line)).toEqual(["en-link", "en-rear"]);
    expect(RUNS.empty.trace.map((s) => s.line)).toEqual([
      "dq-take",
      "dq-front",
      "dq-take",
      "dq-front",
      "dq-clear",
      "dq-empty",
    ]);
    expect(RUNS.empty.after.front).toBeNull();
    expect(RUNS.empty.after.rear).toBeNull();
    expect(RUNS.array.trace.filter((s) => s.line === "ar-shift")).toHaveLength(3);
    expect(labels(RUNS.jobs.after.output)).toEqual(["doc", "img"]);
    expect(labels(RUNS.jobs.after.items)).toEqual(["pdf", "zip"]);
  });

  it("lab input", () => {
    expect(parseQueueOps("enq 5; deq; peek")).toEqual({
      ok: true,
      value: [{ kind: "enqueue", label: "5" }, { kind: "dequeue" }, { kind: "peek" }],
    });
    expect(parseQueueOps("offer(7); poll()")).toEqual({
      ok: true,
      value: [{ kind: "enqueue", label: "7" }, { kind: "dequeue" }],
    });
    for (const bad of ["", "enq", "deq 3", "push 4", "enq 12345", "enq5"])
      expect(parseQueueOps(bad).ok, bad).toBe(false);
    expect(parseQueueOps(Array(MAX_ENQUEUES).fill("enq 1").join(";")).ok).toBe(true);
    expect(
      parseQueueOps(
        Array(MAX_ENQUEUES + 1)
          .fill("enq 1")
          .join(";"),
      ).ok,
    ).toBe(false);
  });
});

describe("Queues story", () => {
  it("text is complete for every step", () => {
    QUEUE_STEPS.forEach((step, k) => {
      const ctx = queueCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set<string>(["pk-empty", "ar-empty"]);
    QUEUE_STEPS.forEach((_, k) => {
      const ctx = queueCtx(k);
      lines.add(ctx.line);
      for (const m of ctx.micro) lines.add(m.line!);
    });
    for (const lang of CODE_LANGS) {
      const { labels: at } = parseMarkers(queueCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(at[x], `${lang} ${x}`).toBeDefined();
    }
  });
});

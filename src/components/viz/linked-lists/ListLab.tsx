"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  makeList,
  order,
  traceDeleteAfter,
  traceGet,
  traceInsertAfter,
  tracePushFront,
  valuesOf,
  type ListState,
} from "@/lib/algorithms/linked-lists/list";
import { cn } from "@/lib/utils";
import { ListScene, type MemoryLayout } from "./ListScene";

type Op = "get" | "insert" | "delete" | "front";
const LABEL: Record<Op, string> = {
  get: "get(k)",
  insert: "insert_after",
  delete: "delete_after",
  front: "push_front",
};
const BASE = 0x10;

/** Parses "8, 15, 23": 1–6 distinct integers 0–99. */
export function parseValues(
  text: string,
): { ok: true; value: number[] } | { ok: false; error: string } {
  const parts = text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 6)
    return { ok: false, error: "Δώσε 1 έως 6 τιμές, π.χ. 8, 15, 23." };
  const vals = parts.map(Number);
  if (vals.some((v) => !Number.isInteger(v) || v < 0 || v > 99))
    return { ok: false, error: "Ακέραιοι από 0 έως 99." };
  if (new Set(vals).size !== vals.length)
    return { ok: false, error: "Οι τιμές να είναι διαφορετικές." };
  return { ok: true, value: vals };
}

/** Scattered heap layout for n nodes (+1 free slot for a new node). */
export function labHeap(n: number): { layout: MemoryLayout; addrs: number[]; free: number } {
  const slots = n + 3;
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const stride = [3, 5, 7, 2].find((k) => gcd(k, slots) === 1) ?? 1;
  const order = Array.from({ length: slots }, (_, i) => (i * stride + 1) % slots);
  const addrs = order.slice(0, n).map((k) => BASE + 4 * k);
  const free = BASE + 4 * order[n];
  const other = [BASE + 4 * order[n + 1]];
  return { layout: { base: BASE, step: 4, slots, other }, addrs, free };
}

/** Linked list lab: your own values and one operation at a time. */
export function ListLab() {
  const speed = useStudyState().prefs.speed;
  const [op, setOp] = useState<Op>("insert");
  const [form, setForm] = useState({ values: "8, 15, 23, 42", i: "1", v: "31" });
  const [cfg, setCfg] = useState({ values: [8, 15, 23, 42], i: 1, v: 31 });
  const [error, setError] = useState<string | null>(null);

  const heap = useMemo(() => labHeap(cfg.values.length), [cfg.values.length]);
  const list: ListState = useMemo(() => makeList(cfg.values, heap.addrs), [cfg.values, heap.addrs]);
  const run = useMemo(() => {
    const ids = order(list);
    const at = ids[Math.min(cfg.i, ids.length - 1)];
    if (op === "get") return traceGet(list, Math.min(cfg.i, ids.length - 1));
    if (op === "insert") return traceInsertAfter(list, at, cfg.v, heap.free);
    if (op === "delete") return traceDeleteAfter(list, at);
    return tracePushFront(list, cfg.v, heap.free);
  }, [list, op, cfg, heap.free]);
  const trace = run.trace;
  const r = useMicroRun(trace.length, speed, `${op}:${JSON.stringify(cfg)}`, 800);
  const step = r.started ? trace[r.index] : trace[trace.length - 1];
  const last = trace[trace.length - 1].counters ?? {};

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="ll-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο λίστας
          </span>
          <div
            className="bg-surface-2 ml-auto flex flex-wrap gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Πράξη"
          >
            {(Object.keys(LABEL) as Op[]).map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={op === k}
                onClick={() => setOp(k)}
                className={cn(
                  "rounded-md px-2.5 py-1 font-mono text-[12px] font-medium",
                  op === k ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
                )}
              >
                {LABEL[k]}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            const p = parseValues(form.values);
            if (!p.ok) return setError(p.error);
            const i = Number(form.i);
            const v = Number(form.v);
            if (!Number.isInteger(i) || i < 0 || i >= p.value.length)
              return setError(`Η θέση να είναι από 0 έως ${p.value.length - 1}.`);
            if (!Number.isInteger(v) || v < 0 || v > 99 || p.value.includes(v))
              return setError("Η νέα τιμή: ακέραιος 0–99 που δεν υπάρχει ήδη στη λίστα.");
            setError(null);
            setCfg({ values: p.value, i, v });
          }}
        >
          <label className="text-muted flex min-w-[12rem] flex-1 items-center gap-2">
            λίστα =
            <input
              value={form.values}
              onChange={(e) => setForm({ ...form, values: e.target.value })}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Τιμές λίστας"
            />
          </label>
          <label className="text-muted flex items-center gap-1.5">
            θέση =
            <input
              value={form.i}
              onChange={(e) => setForm({ ...form, i: e.target.value })}
              inputMode="numeric"
              className="border-border bg-bg text-text h-8 w-12 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Θέση"
            />
          </label>
          <label className="text-muted flex items-center gap-1.5">
            νέα τιμή =
            <input
              value={form.v}
              onChange={(e) => setForm({ ...form, v: e.target.value })}
              inputMode="numeric"
              className="border-border bg-bg text-text h-8 w-14 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Νέα τιμή"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="ll-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[420px]">
        <ListScene state={step.state} memory={heap.layout} testId="lab-list" />
        <div className="absolute right-3 bottom-3">
          <RunControls
            started={r.started}
            playing={r.playing}
            index={r.index}
            length={r.length}
            speed={speed}
            onToggle={r.toggle}
            onPrev={r.prev}
            onNext={r.next}
          />
        </div>
      </div>
      <div className="border-border text-text-2 grid gap-1.5 border-t p-4 text-[13.5px]">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={step.message} />
        </p>
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          μετά: {valuesOf(run.after).join(" → ") || "κενή"}
          {"hops" in last && ` · ${last.hops} άλματα`}
          {"writes" in last && ` · ${last.writes} εγγραφές δεικτών`}
        </p>
      </div>
    </figure>
  );
}

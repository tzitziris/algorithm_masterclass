"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { labHeap } from "@/components/viz/linked-lists/ListLab";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  forward,
  makeDList,
  traceInsertAfter,
  tracePopBack,
  tracePushBack,
  traceRemove,
  traceWalkBack,
  valuesFwd,
  type DListState,
} from "@/lib/algorithms/doubly-linked-lists/dlist";
import { cn } from "@/lib/utils";
import { DListScene } from "./DListScene";
import { Readings } from "./DListWorkspace";

type Op = "back" | "remove" | "insert" | "push" | "pop";
const LABEL: Record<Op, string> = {
  back: "walk_back",
  remove: "remove(k)",
  insert: "insert_after(k)",
  push: "push_back",
  pop: "pop_back",
};
const NEEDS_K: Op[] = ["remove", "insert"];
const NEEDS_V: Op[] = ["insert", "push"];

/** Parses "5, 18, 26": 1–5 distinct integers 0–99. */
export function parseDValues(
  text: string,
): { ok: true; value: number[] } | { ok: false; error: string } {
  const parts = text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 5)
    return { ok: false, error: "Δώσε 1 έως 5 τιμές, π.χ. 5, 18, 26." };
  const vals = parts.map(Number);
  if (vals.some((v) => !Number.isInteger(v) || v < 0 || v > 99))
    return { ok: false, error: "Ακέραιοι από 0 έως 99." };
  if (new Set(vals).size !== vals.length)
    return { ok: false, error: "Οι τιμές να είναι διαφορετικές." };
  return { ok: true, value: vals };
}

/** Runs one lab operation on a list (k is clamped to the list). */
export function runDOp(list: DListState, op: Op, k: number, v: number, free: number) {
  const ids = forward(list);
  const at = ids[Math.min(k, ids.length - 1)];
  if (op === "back") return traceWalkBack(list);
  if (op === "remove") return traceRemove(list, at);
  if (op === "insert") return traceInsertAfter(list, at, v, free);
  if (op === "push") return tracePushBack(list, v, free);
  return tracePopBack(list);
}

/** Doubly linked list lab: your own values and one operation at a time. */
export function DListLab() {
  const speed = useStudyState().prefs.speed;
  const [op, setOp] = useState<Op>("remove");
  const [form, setForm] = useState({ values: "5, 18, 26, 40", k: "1", v: "31" });
  const [cfg, setCfg] = useState({ values: [5, 18, 26, 40], k: 1, v: 31 });
  const [error, setError] = useState<string | null>(null);

  const heap = useMemo(() => labHeap(cfg.values.length), [cfg.values.length]);
  const list = useMemo(() => makeDList(cfg.values, heap.addrs), [cfg.values, heap.addrs]);
  const run = useMemo(() => runDOp(list, op, cfg.k, cfg.v, heap.free), [list, op, cfg, heap.free]);
  const trace = run.trace;
  const r = useMicroRun(trace.length, speed, `${op}:${JSON.stringify(cfg)}`, 800);
  const step = r.started ? trace[r.index] : trace[trace.length - 1];
  const last = trace[trace.length - 1].counters ?? {};

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="dll-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο διπλά συνδεδεμένης λίστας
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
            const p = parseDValues(form.values);
            if (!p.ok) return setError(p.error);
            let k = Number(form.k);
            const v = Number(form.v);
            const badK = !Number.isInteger(k) || k < 0 || k >= p.value.length;
            if (badK && NEEDS_K.includes(op))
              return setError(`Η θέση k να είναι από 0 έως ${p.value.length - 1}.`);
            if (badK) k = 0;
            if (!Number.isInteger(v) || v < 0 || v > 99 || p.value.includes(v))
              return setError("Η νέα τιμή: ακέραιος 0–99 που δεν υπάρχει ήδη στη λίστα.");
            setError(null);
            setCfg({ values: p.value, k, v });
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
          <label className={cn("text-muted flex items-center gap-1.5", !NEEDS_K.includes(op) && "opacity-50")}>
            k =
            <input
              value={form.k}
              onChange={(e) => setForm({ ...form, k: e.target.value })}
              inputMode="numeric"
              className="border-border bg-bg text-text h-8 w-12 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Θέση k"
            />
          </label>
          <label className={cn("text-muted flex items-center gap-1.5", !NEEDS_V.includes(op) && "opacity-50")}>
            νέα τιμή =
            <input
              value={form.v}
              onChange={(e) => setForm({ ...form, v: e.target.value })}
              inputMode="numeric"
              className="border-border bg-bg text-text h-8 w-14 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Νέα τιμή"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="dll-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[560px] max-sm:h-[440px]">
        <DListScene state={step.state} memory={heap.layout} testId="lab-dlist" />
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
        <Readings s={step.state} />
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          μετά: {valuesFwd(run.after).join(" ⇄ ") || "κενή"}
          {"hops" in last && ` · ${last.hops} άλματα`}
          {"writes" in last && ` · ${last.writes} εγγραφές δεικτών`}
        </p>
      </div>
    </figure>
  );
}

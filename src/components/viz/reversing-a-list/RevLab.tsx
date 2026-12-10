"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { labHeap } from "@/components/viz/linked-lists/ListLab";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  makeRevList,
  traceReverse,
  traceReverseBetween,
  traceReverseBroken,
  valuesFrom,
  type RevRun,
  type RevState,
} from "@/lib/algorithms/reversing-a-list/reverse";
import { cn } from "@/lib/utils";
import { RevScene } from "./RevScene";
import { Halves } from "./RevWorkspace";

export type RevOp = "reverse" | "between" | "broken";
const LABEL: Record<RevOp, string> = {
  reverse: "reverse",
  between: "reverse(l, r)",
  broken: "χωρίς next ✗",
};

/** Parses "6, 14, 23": 1–6 distinct integers 0–99. */
export function parseRevValues(
  text: string,
): { ok: true; value: number[] } | { ok: false; error: string } {
  const parts = text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 6)
    return { ok: false, error: "Δώσε 1 έως 6 τιμές, π.χ. 6, 14, 23, 31." };
  const vals = parts.map(Number);
  if (vals.some((v) => !Number.isInteger(v) || v < 0 || v > 99))
    return { ok: false, error: "Ακέραιοι από 0 έως 99." };
  if (new Set(vals).size !== vals.length)
    return { ok: false, error: "Οι τιμές να είναι διαφορετικές." };
  return { ok: true, value: vals };
}

export function runRevOp(list: RevState, op: RevOp, l: number, r: number): RevRun {
  if (op === "reverse") return traceReverse(list);
  if (op === "broken") return traceReverseBroken(list);
  return traceReverseBetween(list, l, r);
}

/** Reversal lab: your own list, the whole of it or a piece [l, r], or the bug. */
export function RevLab() {
  const speed = useStudyState().prefs.speed;
  const [op, setOp] = useState<RevOp>("between");
  const [form, setForm] = useState({ values: "2, 5, 9, 13, 17, 21", l: "1", r: "4" });
  const [cfg, setCfg] = useState({ values: [2, 5, 9, 13, 17, 21], l: 1, r: 4 });
  const [error, setError] = useState<string | null>(null);

  const heap = useMemo(() => labHeap(cfg.values.length), [cfg.values.length]);
  const list = useMemo(() => makeRevList(cfg.values, heap.addrs), [cfg.values, heap.addrs]);
  const run = useMemo(() => runRevOp(list, op, cfg.l, cfg.r), [list, op, cfg.l, cfg.r]);
  const trace = run.trace;
  const rr = useMicroRun(trace.length, speed, `${op}:${JSON.stringify(cfg)}`, 750);
  const step = rr.started ? trace[rr.index] : trace[trace.length - 1];
  const last = trace[trace.length - 1].counters ?? {};

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="rev-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο αντιστροφής
          </span>
          <div
            className="bg-surface-2 ml-auto flex flex-wrap gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Πράξη"
          >
            {(Object.keys(LABEL) as RevOp[]).map((k) => (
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
            const p = parseRevValues(form.values);
            if (!p.ok) return setError(p.error);
            let l = Number(form.l);
            let r = Number(form.r);
            const bad =
              !Number.isInteger(l) || !Number.isInteger(r) || l < 0 || r >= p.value.length || l > r;
            if (bad && op === "between")
              return setError(`Χρειάζεται 0 ≤ l ≤ r ≤ ${p.value.length - 1}.`);
            if (bad) {
              l = 0;
              r = p.value.length - 1;
            }
            setError(null);
            setCfg({ values: p.value, l, r });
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
          {(["l", "r"] as const).map((k) => (
            <label
              key={k}
              className={cn(
                "text-muted flex items-center gap-1.5",
                op !== "between" && "opacity-50",
              )}
            >
              {k} =
              <input
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                inputMode="numeric"
                className="border-border bg-bg text-text h-8 w-12 rounded-md border px-2 font-mono text-[13px]"
                aria-label={`Θέση ${k}`}
              />
            </label>
          ))}
          <Button size="sm" variant="secondary" type="submit" data-testid="rev-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[420px]">
        <RevScene state={step.state} memory={heap.layout} testId="lab-rev" />
        <div className="absolute right-3 bottom-3">
          <RunControls
            started={rr.started}
            playing={rr.playing}
            index={rr.index}
            length={rr.length}
            speed={speed}
            onToggle={rr.toggle}
            onPrev={rr.prev}
            onNext={rr.next}
          />
        </div>
      </div>
      <div className="border-border text-text-2 grid gap-1.5 border-t p-4 text-[13.5px]">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={step.message} />
        </p>
        <Halves s={step.state} />
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          μετά: {valuesFrom(run.after, run.after.head).join(" → ") || "κενή"} · {last.writes ?? 0}{" "}
          εγγραφές δεικτών
        </p>
      </div>
    </figure>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  traceAccess,
  traceNeighbours,
  traceRotate,
  traceWalk,
} from "@/lib/algorithms/matrices/matrix";
import { cn } from "@/lib/utils";
import { GridScene } from "./GridScene";

type Mode = "rows" | "cols" | "access" | "nb" | "rotate";
const LABEL: Record<Mode, string> = {
  rows: "Ανά γραμμή",
  cols: "Ανά στήλη",
  access: "Πρόσβαση",
  nb: "Γείτονες",
  rotate: "Περιστροφή",
};

/** Lab input: rows × cols (1–5 × 1–7) and a cell (r, c) inside it. */
export function parseMatrixInput(
  rows: number,
  cols: number,
  r: number,
  c: number,
): { ok: true } | { ok: false; error: string } {
  const int = (v: number) => Number.isInteger(v);
  if (![rows, cols, r, c].every(int)) return { ok: false, error: "Χρησιμοποίησε ακέραιους." };
  if (rows < 1 || rows > 5 || cols < 1 || cols > 7)
    return { ok: false, error: "Γραμμές 1–5 και στήλες 1–7." };
  if (r < 0 || r >= rows || c < 0 || c >= cols)
    return { ok: false, error: `Το κελί πρέπει να είναι μέσα: 0 ≤ r < ${rows}, 0 ≤ c < ${cols}.` };
  return { ok: true };
}

/** Deterministic matrix of small values for the lab. */
export function labMatrix(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => (r * 7 + c * 3 + 1) % 10),
  );
}

/** 2D arrays lab: your own size, walk order, access, neighbours or rotation. */
export function MatrixLab() {
  const speed = useStudyState().prefs.speed;
  const [mode, setMode] = useState<Mode>("cols");
  const [form, setForm] = useState({ rows: "4", cols: "6", r: "0", c: "5" });
  const [dims, setDims] = useState({ rows: 4, cols: 6, r: 0, c: 5 });
  const [error, setError] = useState<string | null>(null);

  const m = useMemo(() => labMatrix(dims.rows, dims.cols), [dims]);
  const trace = useMemo(() => {
    if (mode === "rows" || mode === "cols") return traceWalk(m, mode).trace;
    if (mode === "access") return traceAccess(m, dims.r, dims.c).trace;
    if (mode === "nb") return traceNeighbours(m, dims.r, dims.c).trace;
    return traceRotate(m).trace;
  }, [m, mode, dims]);
  const rows = traceWalk(m, "rows").trace;
  const cols = traceWalk(m, "cols").trace;
  const run = useMicroRun(trace.length, speed, `${mode}:${JSON.stringify(dims)}`, 450);
  const step = run.started ? trace[run.index] : trace[trace.length - 1];
  const loads = (t: typeof trace) => t[t.length - 1].counters?.loads ?? 0;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="mx-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο πινάκων
          </span>
          <div
            className="bg-surface-2 ml-auto flex flex-wrap gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Πράξη"
          >
            {(Object.keys(LABEL) as Mode[]).map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={mode === k}
                onClick={() => setMode(k)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[12.5px] font-medium",
                  mode === k ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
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
            const v = {
              rows: Number(form.rows),
              cols: Number(form.cols),
              r: Number(form.r),
              c: Number(form.c),
            };
            const res = parseMatrixInput(v.rows, v.cols, v.r, v.c);
            if (!res.ok) return setError(res.error);
            setError(null);
            setDims(v);
          }}
        >
          {(
            [
              ["rows", "γραμμές"],
              ["cols", "στήλες"],
              ["r", "r"],
              ["c", "c"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="text-muted flex items-center gap-1.5">
              {label} =
              <input
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                inputMode="numeric"
                className="border-border bg-bg text-text h-8 w-12 rounded-md border px-2 font-mono text-[13px]"
                aria-label={
                  label === "r" ? "Γραμμή κελιού" : label === "c" ? "Στήλη κελιού" : label
                }
              />
            </label>
          ))}
          <Button size="sm" variant="secondary" type="submit" data-testid="mx-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[440px]">
        <GridScene state={step.state} testId="lab-grid" />
        <div className="absolute right-3 bottom-3">
          <RunControls
            started={run.started}
            playing={run.playing}
            index={run.index}
            length={run.length}
            speed={speed}
            onToggle={run.toggle}
            onPrev={run.prev}
            onNext={run.next}
          />
        </div>
      </div>
      <div className="border-border text-text-2 grid gap-1.5 border-t p-4 text-[13.5px]">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={step.message} />
        </p>
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          {dims.rows}×{dims.cols} = {dims.rows * dims.cols} κελιά · φορτώσεις cache (μοντέλο): ανά
          γραμμή {loads(rows)}, ανά στήλη {loads(cols)}
        </p>
      </div>
    </figure>
  );
}

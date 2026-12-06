"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { CAPACITY, idleState, runOp, START, type ArrOp } from "@/lib/algorithms/arrays/array";
import { cn } from "@/lib/utils";
import { ArrayShelf } from "./ArrayShelf";

type OpKind = ArrOp["kind"];
const OPS: { kind: OpKind; label: string; needsI: boolean; needsX: boolean }[] = [
  { kind: "read", label: "get(i)", needsI: true, needsX: false },
  { kind: "search", label: "indexOf(x)", needsI: false, needsX: true },
  { kind: "insert", label: "insert(i, x)", needsI: true, needsX: true },
  { kind: "remove", label: "remove(i)", needsI: true, needsX: false },
  { kind: "append", label: "append(x)", needsI: false, needsX: true },
];

interface LogEntry {
  text: string;
  moves: number;
  ok: boolean;
}

/**
 * Array lab: apply any operation to a 7-cell array and watch the real trace.
 * Contents carry over between operations; the log keeps the cost of each one.
 */
export function ArrayLab() {
  const speed = useStudyState().prefs.speed;
  const [values, setValues] = useState<number[]>([...START]);
  const [kind, setKind] = useState<OpKind>("insert");
  const [iText, setIText] = useState("0");
  const [xText, setXText] = useState("5");
  const [last, setLast] = useState<{ op: ArrOp; before: number[]; id: number } | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const meta = OPS.find((o) => o.kind === kind)!;
  const result = useMemo(() => (last ? runOp(last.before, last.op) : null), [last]);
  const trace = result?.trace ?? [];
  const run = useMicroRun(trace.length, speed, `lab:${last?.id ?? 0}`, 550);
  const shown = result
    ? (run.started ? trace[run.index] : trace[trace.length - 1]).state
    : idleState(values);
  const end = result ? (trace[trace.length - 1].counters ?? {}) : {};

  function apply() {
    const i = Number(iText);
    const x = Number(xText);
    if (meta.needsI && !Number.isInteger(i)) return setError("Το i πρέπει να είναι ακέραιος.");
    if (meta.needsX && !Number.isInteger(x)) return setError("Το x πρέπει να είναι ακέραιος.");
    if (meta.needsX && Math.abs(x) > 999) return setError("Δώσε x από −999 έως 999.");
    setError(null);
    const op: ArrOp =
      kind === "read"
        ? { kind, i }
        : kind === "search"
          ? { kind, x }
          : kind === "insert"
            ? { kind, i, x }
            : kind === "remove"
              ? { kind, i }
              : { kind, x };
    const r = runOp(values, op);
    const counters = r.trace[r.trace.length - 1].counters ?? {};
    setLast({ op, before: values, id: (last?.id ?? 0) + 1 });
    setValues(r.after);
    setLog((l) =>
      [
        {
          text: `${meta.label.split("(")[0]}(${[meta.needsI ? i : null, meta.needsX ? x : null]
            .filter((v) => v !== null)
            .join(", ")})`,
          moves: counters.moves ?? 0,
          ok: r.ok,
        },
        ...l,
      ].slice(0, 6),
    );
  }

  function reset() {
    setValues([...START]);
    setLast(null);
    setLog([]);
    setError(null);
  }

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="array-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο πίνακα · capacity {CAPACITY}
          </span>
          <button
            onClick={reset}
            className="text-muted hover:text-text ml-auto text-[12.5px] underline-offset-2 hover:underline"
          >
            Επαναφορά
          </button>
        </div>
        <div
          className="bg-surface-2 flex flex-wrap gap-0.5 rounded-lg p-0.5"
          role="tablist"
          aria-label="Πράξη"
        >
          {OPS.map((o) => (
            <button
              key={o.kind}
              role="tab"
              aria-selected={kind === o.kind}
              onClick={() => setKind(o.kind)}
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-[12.5px]",
                kind === o.kind ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          {meta.needsI && (
            <label className="text-muted flex items-center gap-2 text-[13px]">
              i =
              <input
                value={iText}
                onChange={(e) => setIText(e.target.value)}
                className="border-border bg-bg text-text h-8 w-16 rounded-md border px-2 font-mono text-[13px]"
                aria-label="Index i"
              />
            </label>
          )}
          {meta.needsX && (
            <label className="text-muted flex items-center gap-2 text-[13px]">
              x =
              <input
                value={xText}
                onChange={(e) => setXText(e.target.value)}
                className="border-border bg-bg text-text h-8 w-20 rounded-md border px-2 font-mono text-[13px]"
                aria-label="Τιμή x"
              />
            </label>
          )}
          <Button size="sm" variant="secondary" type="submit" data-testid="lab-apply">
            Εκτέλεση {meta.label}
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[380px]">
        <ArrayShelf
          state={shown}
          showJump={last?.op.kind === "read"}
          overflowValue={last && "x" in last.op ? last.op.x : undefined}
          tick={`${last?.id ?? 0}:${run.index}`}
          testId="lab-shelf"
        />
        {trace.length > 0 && (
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
        )}
      </div>
      <div className="border-border text-text-2 grid gap-2 border-t p-4 text-[13.5px]">
        <p aria-live="polite" data-testid="lab-message">
          {result ? (
            <RichText text={(run.started ? trace[run.index] : trace[trace.length - 1]).message} />
          ) : (
            "Διάλεξε πράξη και πάτα Εκτέλεση. Τα περιεχόμενα μένουν από πράξη σε πράξη."
          )}
        </p>
        {result && (
          <p className="text-muted text-[12.5px]" data-testid="lab-stats">
            {end.reads ?? 0} αναγνώσεις · {end.writes ?? 0} εγγραφές · {end.moves ?? 0} μετακινήσεις
            · {end.comparisons ?? 0} συγκρίσεις → [{values.join(", ")}]
          </p>
        )}
        {log.length > 0 && (
          <ol className="flex flex-wrap gap-1.5" aria-label="Ιστορικό">
            {log.map((e, k) => (
              <li
                key={log.length - k}
                className={cn(
                  "rounded-md border px-2 py-0.5 font-mono text-[12px]",
                  e.ok
                    ? "border-border bg-surface-2"
                    : "border-[var(--c-mistake)] text-[var(--c-mistake)]",
                )}
              >
                {e.text} · {e.ok ? `${e.moves} μετακ.` : "σφάλμα"}
              </li>
            ))}
          </ol>
        )}
      </div>
    </figure>
  );
}

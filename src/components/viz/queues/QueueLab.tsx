"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { arrayMoves, makeQueue, traceQueue, type QOp } from "@/lib/algorithms/queues/queue";
import { QueueScene } from "./QueueScene";
import { QueuePanel } from "./QueueWorkspace";

export const MAX_OPS = 14;
export const MAX_ENQUEUES = 7;

/** "enq 5; enq 8; deq; peek": 1–14 operations, values of up to 3 letters or digits. */
export function parseQueueOps(
  text: string,
): { ok: true; value: QOp[] } | { ok: false; error: string } {
  const parts = text
    .split(/[;\n,]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > MAX_OPS)
    return { ok: false, error: `Γράψε 1 έως ${MAX_OPS} πράξεις, χωρισμένες με ;` };
  const ops: QOp[] = [];
  for (const p of parts) {
    const m =
      /^(enq|enqueue|offer|deq|dequeue|poll|peek)(?:(?:\s*\(\s*|\s+)([\p{L}\d]{1,3}))?\s*(?:\(\s*)?\)?$/iu.exec(
        p,
      );
    if (!m) return { ok: false, error: `Δεν καταλαβαίνω το «${p}». Γράψε enq 5, deq ή peek.` };
    const name = m[1].toLowerCase();
    const adds = name.startsWith("enq") || name === "offer";
    if (adds && !m[2]) return { ok: false, error: `Η enq θέλει τιμή: «${p}».` };
    if (!adds && m[2]) return { ok: false, error: `Η ${name} δεν παίρνει τιμή: «${p}».` };
    ops.push(
      adds ? { kind: "enqueue", label: m[2] } : { kind: name === "peek" ? "peek" : "dequeue" },
    );
  }
  if (ops.filter((o) => o.kind === "enqueue").length > MAX_ENQUEUES)
    return { ok: false, error: `Έως ${MAX_ENQUEUES} enq, για να χωρούν στα ράφια.` };
  return { ok: true, value: ops };
}

const DEFAULT = "enq 4; enq 9; enq 2; peek; deq; enq 6; deq; enq 1; deq";

/** Queue lab: a script of operations on an empty linked queue. */
export function QueueLab() {
  const speed = useStudyState().prefs.speed;
  const [input, setInput] = useState(DEFAULT);
  const [ops, setOps] = useState<QOp[]>(
    () => (parseQueueOps(DEFAULT) as { ok: true; value: QOp[] }).value,
  );
  const [error, setError] = useState<string | null>(null);

  const run = useMemo(() => traceQueue(makeQueue([]), ops), [ops]);
  const moves = useMemo(() => arrayMoves(ops), [ops]);
  const r = useMicroRun(run.trace.length, speed, JSON.stringify(ops), 700);
  const step = r.started ? run.trace[r.index] : run.trace[run.trace.length - 1];
  const writes = run.trace[run.trace.length - 1].counters!.writes;
  const errors = run.trace.filter((t) => t.state.error).length;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="queue-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο ουράς
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            const p = parseQueueOps(input);
            if (!p.ok) return setError(p.error);
            setError(null);
            setOps(p.value);
          }}
        >
          <label className="text-muted flex min-w-[16rem] flex-1 items-center gap-2">
            πράξεις =
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Πράξεις"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="queue-apply">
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
        <QueueScene state={step.state} testId="lab-queue" />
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
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <div className="grid content-start gap-1.5">
          <p aria-live="polite" data-testid="lab-message">
            <RichText text={step.message} />
          </p>
          <p className="text-muted text-[12.5px]" data-testid="lab-stats">
            εγγραφές δεικτών: {writes} · σφάλματα: {errors} · με απλό πίνακα θα γίνονταν {moves}{" "}
            μετακινήσεις
          </p>
        </div>
        <QueuePanel s={step.state} />
      </div>
    </figure>
  );
}

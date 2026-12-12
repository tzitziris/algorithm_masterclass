"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  liveValues,
  makeRing,
  traceRing,
  type RingOp,
} from "@/lib/algorithms/circular-buffer/ring";
import { RingScene } from "./RingScene";
import { RingPanel } from "./RingWorkspace";

export const MAX_OPS = 16;

/** "enq 5; deq; put 7": 1–16 operations, values of up to 2 letters or digits. */
export function parseRingOps(
  text: string,
): { ok: true; value: RingOp[] } | { ok: false; error: string } {
  const parts = text
    .split(/[;\n,]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > MAX_OPS)
    return { ok: false, error: `Γράψε 1 έως ${MAX_OPS} πράξεις, χωρισμένες με ;` };
  const ops: RingOp[] = [];
  for (const p of parts) {
    const m =
      /^(enq|enqueue|put|deq|dequeue)(?:(?:\s*\(\s*|\s+)([\p{L}\d]{1,2}))?\s*(?:\(\s*)?\)?$/iu.exec(
        p,
      );
    if (!m) return { ok: false, error: `Δεν καταλαβαίνω το «${p}». Γράψε enq 5, put 5 ή deq.` };
    const name = m[1].toLowerCase();
    if (name.startsWith("deq")) {
      if (m[2]) return { ok: false, error: `Η deq δεν παίρνει τιμή: «${p}».` };
      ops.push({ kind: "dequeue" });
    } else {
      if (!m[2]) return { ok: false, error: `Η ${name} θέλει τιμή: «${p}».` };
      ops.push({ kind: name === "put" ? "put" : "enqueue", label: m[2] });
    }
  }
  return { ok: true, value: ops };
}

const DEFAULT = "enq 1; enq 2; enq 3; deq; deq; enq 4; enq 5; enq 6; enq 7; put 8; deq";

/** Ring lab: a capacity of 3–8 and a script of operations on an empty buffer. */
export function RingLab() {
  const speed = useStudyState().prefs.speed;
  const [form, setForm] = useState({ cap: "4", ops: DEFAULT });
  const [cfg, setCfg] = useState<{ cap: number; ops: RingOp[] }>(() => ({
    cap: 4,
    ops: (parseRingOps(DEFAULT) as { ok: true; value: RingOp[] }).value,
  }));
  const [error, setError] = useState<string | null>(null);

  const run = useMemo(() => traceRing(makeRing(cfg.cap), cfg.ops), [cfg]);
  const r = useMicroRun(run.trace.length, speed, JSON.stringify(cfg), 700);
  const step = r.started ? run.trace[r.index] : run.trace[run.trace.length - 1];
  const errors = run.trace.filter((t) => t.state.error).length;
  const wraps = run.trace.filter((t) => t.state.wrapped).length;
  const lost = run.trace.filter((t) => t.line === "pt-head").map((t) => t.state.lost);

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="ring-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο κυκλικού buffer
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            const cap = Number(form.cap);
            if (!Number.isInteger(cap) || cap < 3 || cap > 8)
              return setError("Χωρητικότητα από 3 έως 8.");
            const p = parseRingOps(form.ops);
            if (!p.ok) return setError(p.error);
            setError(null);
            setCfg({ cap, ops: p.value });
          }}
        >
          <label className="text-muted flex items-center gap-1.5">
            χωρητικότητα =
            <input
              value={form.cap}
              onChange={(e) => setForm({ ...form, cap: e.target.value })}
              inputMode="numeric"
              className="border-border bg-bg text-text h-8 w-12 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Χωρητικότητα"
            />
          </label>
          <label className="text-muted flex min-w-[16rem] flex-1 items-center gap-2">
            πράξεις =
            <input
              value={form.ops}
              onChange={(e) => setForm({ ...form, ops: e.target.value })}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Πράξεις"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="ring-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[560px] max-sm:h-[460px]">
        <RingScene state={step.state} testId="lab-ring" />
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
            τελικά: {liveValues(run.after).join(", ") || "κενός"} · βγήκαν:{" "}
            {run.after.out.join(", ") || "—"} · αναδιπλώσεις: {wraps} · χάθηκαν:{" "}
            {lost.join(", ") || "—"} · σφάλματα: {errors}
          </p>
        </div>
        <RingPanel s={step.state} />
      </div>
    </figure>
  );
}

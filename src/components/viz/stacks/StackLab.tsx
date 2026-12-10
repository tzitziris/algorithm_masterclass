"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { makeStack, traceStack, type StackOp } from "@/lib/algorithms/stacks/stack";
import { StackScene } from "./StackScene";
import { StackPanel } from "./StackWorkspace";

/** Parses "push 5; push 8; pop; peek": 1–12 operations, values 0–99. */
export function parseStackOps(
  text: string,
): { ok: true; value: StackOp[] } | { ok: false; error: string } {
  const parts = text
    .split(/[;\n,]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 12)
    return { ok: false, error: "Γράψε 1 έως 12 πράξεις, χωρισμένες με ;" };
  const ops: StackOp[] = [];
  for (const p of parts) {
    const m = /^(push|pop|peek)\s*\(?\s*(\d{1,2})?\s*\)?$/i.exec(p);
    if (!m) return { ok: false, error: `Δεν καταλαβαίνω το «${p}». Γράψε push 5, pop ή peek.` };
    const kind = m[1].toLowerCase() as StackOp["kind"];
    if (kind === "push") {
      if (m[2] === undefined) return { ok: false, error: `Η push θέλει τιμή: «${p}».` };
      ops.push({ kind, label: String(Number(m[2])) });
    } else {
      if (m[2] !== undefined) return { ok: false, error: `Η ${kind} δεν παίρνει τιμή: «${p}».` };
      ops.push({ kind });
    }
  }
  return { ok: true, value: ops };
}

export function runStackLab(cap: number, ops: StackOp[]) {
  const run = traceStack(makeStack([], cap), ops);
  const grows = run.trace.filter((t) => t.line === "ps-grow").length;
  const errors = run.trace.filter((t) => t.line === "pp-underflow").length;
  return { run, grows, errors };
}

const DEFAULT = "push 4; push 9; push 2; peek; pop; push 6; push 1; pop; pop";

/** Stack lab: a starting array size and a script of operations. */
export function StackLab() {
  const speed = useStudyState().prefs.speed;
  const [form, setForm] = useState({ cap: "2", ops: DEFAULT });
  const [cfg, setCfg] = useState<{ cap: number; ops: StackOp[] }>(() => ({
    cap: 2,
    ops: (parseStackOps(DEFAULT) as { ok: true; value: StackOp[] }).value,
  }));
  const [error, setError] = useState<string | null>(null);

  const lab = useMemo(() => runStackLab(cfg.cap, cfg.ops), [cfg]);
  const trace = lab.run.trace;
  const r = useMicroRun(trace.length, speed, JSON.stringify(cfg), 700);
  const step = r.started ? trace[r.index] : trace[trace.length - 1];
  const a = lab.run.after;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="stack-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο στοίβας
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            const cap = Number(form.cap);
            if (!Number.isInteger(cap) || cap < 1 || cap > 4)
              return setError("Αρχικό μέγεθος πίνακα από 1 έως 4.");
            const p = parseStackOps(form.ops);
            if (!p.ok) return setError(p.error);
            const pushes = p.value.filter((o) => o.kind === "push").length;
            if (pushes > 8) return setError("Έως 8 push, για να χωράει η στοίβα στη σκηνή.");
            setError(null);
            setCfg({ cap, ops: p.value });
          }}
        >
          <label className="text-muted flex items-center gap-1.5">
            αρχικός πίνακας =
            <input
              value={form.cap}
              onChange={(e) => setForm({ ...form, cap: e.target.value })}
              inputMode="numeric"
              className="border-border bg-bg text-text h-8 w-12 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Αρχικό μέγεθος πίνακα"
            />
          </label>
          <label className="text-muted flex min-w-[16rem] flex-1 items-center gap-2">
            πράξεις =
            <input
              value={form.ops}
              onChange={(e) => setForm({ ...form, ops: e.target.value })}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Πράξεις"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="stack-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[540px] max-sm:h-[440px]">
        <StackScene state={step.state} testId="lab-stack" />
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
      <div className="border-border text-text-2 grid gap-2 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <div className="grid content-start gap-1.5">
          <p aria-live="polite" data-testid="lab-message">
            <RichText text={step.message} />
          </p>
          <p className="text-muted text-[12.5px]" data-testid="lab-stats">
            τελικά: {a.items.map((i) => i.label).join(", ") || "κενή"} · βγήκαν:{" "}
            {a.output.map((i) => i.label).join(", ") || "—"} · μεγαλώσεις: {lab.grows} · σφάλματα:{" "}
            {lab.errors}
          </p>
        </div>
        <StackPanel s={step.state} />
      </div>
    </figure>
  );
}

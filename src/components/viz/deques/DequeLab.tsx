"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RingScene } from "@/components/viz/circular-buffer/RingScene";
import { RingPanel } from "@/components/viz/circular-buffer/RingWorkspace";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { makeDeque, traceDeque, type DOp } from "@/lib/algorithms/deques/deque";
import { DequeScene } from "./DequeScene";
import { DequePanel } from "./DequeWorkspace";

export const MAX_OPS = 14;
export const MAX_ADDS = 8;
/** starting array, small enough to see it grow */
export const LAB_CAP = 4;

const OPS: Record<string, { kind: DOp["kind"]; side: DOp["side"] }> = {
  addfirst: { kind: "add", side: "first" },
  addlast: { kind: "add", side: "last" },
  removefirst: { kind: "remove", side: "first" },
  removelast: { kind: "remove", side: "last" },
  peekfirst: { kind: "peek", side: "first" },
  peeklast: { kind: "peek", side: "last" },
};
const SHORT: Record<string, string> = {
  af: "addfirst",
  al: "addlast",
  rf: "removefirst",
  rl: "removelast",
  pf: "peekfirst",
  pl: "peeklast",
};

/** "af 5; al 8; rf" or the full Java names: 1–14 operations, values of up to 2 characters. */
export function parseDequeOps(
  text: string,
): { ok: true; value: DOp[] } | { ok: false; error: string } {
  const parts = text
    .split(/[;\n,]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > MAX_OPS)
    return { ok: false, error: `Γράψε 1 έως ${MAX_OPS} πράξεις, χωρισμένες με ;` };
  const ops: DOp[] = [];
  for (const p of parts) {
    const m = /^([a-z]+)(?:(?:\s*\(\s*|\s+)([\p{L}\d]{1,2}))?\s*(?:\(\s*)?\)?$/iu.exec(p);
    const name = m?.[1].toLowerCase() ?? "";
    const op = OPS[SHORT[name] ?? name];
    if (!m || !op)
      return { ok: false, error: `Δεν καταλαβαίνω το «${p}». Γράψε af 5, al 5, rf, rl, pf ή pl.` };
    if (op.kind === "add") {
      if (!m[2]) return { ok: false, error: `Η ${m[1]} θέλει τιμή: «${p}».` };
      ops.push({ kind: "add", side: op.side, label: m[2] });
    } else {
      if (m[2]) return { ok: false, error: `Η ${m[1]} δεν παίρνει τιμή: «${p}».` };
      ops.push({ kind: op.kind, side: op.side });
    }
  }
  if (ops.filter((o) => o.kind === "add").length > MAX_ADDS)
    return { ok: false, error: `Έως ${MAX_ADDS} προσθέσεις, για να χωρούν στη ράγα.` };
  return { ok: true, value: ops };
}

const DEFAULT = "al 2; al 3; af 1; rl; al 4; af 0; al 5; rf";

/** Deque lab: a script on an empty deque, seen on the rail or as the circular array underneath. */
export function DequeLab() {
  const speed = useStudyState().prefs.speed;
  const [view, setView] = useState<"rail" | "ring">("rail");
  const [input, setInput] = useState(DEFAULT);
  const [ops, setOps] = useState<DOp[]>(
    () => (parseDequeOps(DEFAULT) as { ok: true; value: DOp[] }).value,
  );
  const [error, setError] = useState<string | null>(null);

  const run = useMemo(() => traceDeque(makeDeque([], LAB_CAP), ops), [ops]);
  const r = useMicroRun(run.trace.length, speed, JSON.stringify(ops), 700);
  const step = r.started ? run.trace[r.index] : run.trace[run.trace.length - 1];
  const errors = run.trace.filter((t) => t.state.error).length;
  const grows = run.trace.filter((t) => t.state.grew).length;
  const copies = run.trace[run.trace.length - 1].counters!.copies;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="deque-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο deque
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            const p = parseDequeOps(input);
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
          <Button size="sm" variant="secondary" type="submit" data-testid="deque-apply">
            Εφαρμογή
          </Button>
        </form>
        <div className="flex items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Όψη:</span>
          {(
            [
              ["rail", "ράγα"],
              ["ring", "κυκλικός πίνακας"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setView(k)}
              aria-pressed={view === k}
              className="border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5"
            >
              {label}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[540px] max-sm:h-[440px]">
        {view === "rail" ? (
          <DequeScene state={step.state} testId="lab-deque" />
        ) : (
          <RingScene state={step.state.ring} testId="lab-ring" />
        )}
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
            μέσα: {run.after.items.map((x) => x.label).join(", ") || "κενό"} · πίνακας:{" "}
            {run.after.ring.cap} κελιά · μεγαλώσεις: {grows} · αντιγραφές: {copies} · σφάλματα:{" "}
            {errors}
          </p>
        </div>
        {view === "rail" ? <DequePanel s={step.state} /> : <RingPanel s={step.state.ring} />}
      </div>
    </figure>
  );
}

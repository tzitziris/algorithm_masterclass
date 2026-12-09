"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  makeList,
  shape,
  traceCycle,
  traceEntry,
  traceMiddle,
  valueOf,
  type FSRun,
  type FSState,
} from "@/lib/algorithms/fast-slow/floyd";
import { cn } from "@/lib/utils";
import { FSScene } from "./FSScene";
import { Cursors, RoundsTable } from "./FSWorkspace";

export type FSOp = "middle" | "cycle" | "entry";
const LABEL: Record<FSOp, string> = {
  middle: "middle",
  cycle: "has_cycle",
  entry: "cycle_start",
};

/** Parses "4, 9, 15": 1–8 distinct integers 0–99. */
export function parseFSValues(
  text: string,
): { ok: true; value: number[] } | { ok: false; error: string } {
  const parts = text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 8)
    return { ok: false, error: "Δώσε 1 έως 8 τιμές, π.χ. 4, 9, 15, 22." };
  const vals = parts.map(Number);
  if (vals.some((v) => !Number.isInteger(v) || v < 0 || v > 99))
    return { ok: false, error: "Ακέραιοι από 0 έως 99." };
  if (new Set(vals).size !== vals.length)
    return { ok: false, error: "Οι τιμές να είναι διαφορετικές." };
  return { ok: true, value: vals };
}

/** Runs one lab operation. cycle_start runs the loop check first, then the second phase. */
export function runFSOp(list: FSState, op: FSOp): FSRun {
  if (op === "middle") return traceMiddle(list);
  const cyc = traceCycle(list);
  if (op === "cycle" || !cyc.after.met) return cyc;
  const ent = traceEntry(cyc.after);
  return { trace: [...cyc.trace, ...ent.trace], after: ent.after };
}

/** Fast & slow lab: your own list, an optional loop, one question at a time. */
export function FSLab() {
  const speed = useStudyState().prefs.speed;
  const [op, setOp] = useState<FSOp>("cycle");
  const [form, setForm] = useState({ values: "3, 7, 11, 16, 24, 28, 35", loop: "3" });
  const [cfg, setCfg] = useState<{ values: number[]; loop: number | null }>({
    values: [3, 7, 11, 16, 24, 28, 35],
    loop: 3,
  });
  const [error, setError] = useState<string | null>(null);

  const list = useMemo(() => makeList(cfg.values, cfg.loop), [cfg]);
  const middleBlocked = op === "middle" && cfg.loop !== null;
  const run = useMemo(
    () => runFSOp(middleBlocked ? makeList(cfg.values) : list, op),
    [list, op, cfg, middleBlocked],
  );
  const trace = run.trace;
  const r = useMicroRun(trace.length, speed, `${op}:${JSON.stringify(cfg)}`, 850);
  const step = r.started ? trace[r.index] : trace[trace.length - 1];
  const a = run.after;
  const sh = shape(list);

  const stats =
    op === "middle"
      ? `μέσο: ${valueOf(a, a.slow)} · ${a.rounds.length} γύροι`
      : !a.met
        ? `κύκλος: όχι · ${a.rounds.length} γύροι`
        : op === "cycle"
          ? `κύκλος: ναι · συνάντηση στο ${valueOf(a, a.met)} · ${a.rounds.length} γύροι`
          : `αρχή κύκλου: ${valueOf(a, a.entry ?? null)} · ${a.rounds.length} άλματα στη δεύτερη φάση (μ = ${sh.mu})`;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="fs-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο fast &amp; slow
          </span>
          <div
            className="bg-surface-2 ml-auto flex flex-wrap gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Ερώτηση"
          >
            {(Object.keys(LABEL) as FSOp[]).map((k) => (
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
            const p = parseFSValues(form.values);
            if (!p.ok) return setError(p.error);
            const raw = form.loop.trim();
            let loop: number | null = null;
            if (raw !== "" && raw !== "-") {
              loop = Number(raw);
              if (!Number.isInteger(loop) || loop < 0 || loop >= p.value.length)
                return setError(
                  `Ο κύκλος γυρίζει σε θέση από 0 έως ${p.value.length - 1}, ή άφησέ το κενό για λίστα χωρίς κύκλο.`,
                );
            }
            setError(null);
            setCfg({ values: p.value, loop });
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
            ο τελευταίος δείχνει στη θέση
            <input
              value={form.loop}
              onChange={(e) => setForm({ ...form, loop: e.target.value })}
              inputMode="numeric"
              placeholder="null"
              className="border-border bg-bg text-text h-8 w-14 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Θέση κύκλου"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="fs-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
        {middleBlocked && (
          <p className="text-muted text-[12.5px]" data-testid="middle-note">
            Το μέσο ορίζεται μόνο σε λίστα που τελειώνει στο null, οπότε εδώ τρέχει χωρίς τον κύκλο.
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[420px]">
        <FSScene state={step.state} testId="lab-fs" />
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
            {stats}
          </p>
          <Cursors s={step.state} />
        </div>
        <RoundsTable s={step.state} />
      </div>
    </figure>
  );
}

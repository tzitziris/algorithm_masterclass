"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { makeCache, traceOps, type Op } from "@/lib/algorithms/lru-cache/lru";
import { LRUScene } from "./LRUScene";
import { CacheState } from "./LRUWorkspace";

/** Parses "put A 1; get A; put B 2": 1–10 operations, keys A–Z, values 0–99. */
export function parseOps(text: string): { ok: true; value: Op[] } | { ok: false; error: string } {
  const parts = text
    .split(/[;\n]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 10)
    return { ok: false, error: "Γράψε 1 έως 10 πράξεις, χωρισμένες με ;" };
  const ops: Op[] = [];
  for (const p of parts) {
    const m = /^(get|put)\s*\(?\s*([A-Za-z])\s*(?:[,\s]\s*(\d{1,2}))?\s*\)?$/i.exec(p);
    if (!m) return { ok: false, error: `Δεν καταλαβαίνω το «${p}». Γράψε π.χ. put A 1 ή get A.` };
    const key = m[2].toUpperCase();
    if (m[1].toLowerCase() === "get") {
      if (m[3] !== undefined) return { ok: false, error: `Η get παίρνει μόνο κλειδί: «${p}».` };
      ops.push({ kind: "get", key });
    } else {
      if (m[3] === undefined) return { ok: false, error: `Η put θέλει κλειδί και τιμή: «${p}».` };
      ops.push({ kind: "put", key, val: Number(m[3]) });
    }
  }
  return { ok: true, value: ops };
}

const ADDRS = [0x30, 0x14, 0x28, 0x1c, 0x38, 0x10, 0x24, 0x2c, 0x18, 0x34];

export function runLab(cap: number, ops: Op[]) {
  const runs = traceOps(makeCache(cap, []), ops, ADDRS);
  const trace = runs.flatMap((r) => r.trace);
  const results = ops
    .map((op, i) => (op.kind === "get" ? `${op.key}→${runs[i].after.result}` : null))
    .filter(Boolean) as string[];
  const evictions = runs.filter((r) => r.trace.some((t) => t.line === "evict")).length;
  return { runs, trace, after: runs.at(-1)!.after, results, evictions };
}

/** LRU lab: a capacity and a script of operations. */
export function LRULab() {
  const speed = useStudyState().prefs.speed;
  const [form, setForm] = useState({
    cap: "2",
    ops: "put A 1; put B 2; get A; put C 3; get B; get A",
  });
  const [cfg, setCfg] = useState<{ cap: number; ops: Op[] }>(() => ({
    cap: 2,
    ops: (parseOps("put A 1; put B 2; get A; put C 3; get B; get A") as { ok: true; value: Op[] })
      .value,
  }));
  const [error, setError] = useState<string | null>(null);

  const lab = useMemo(() => runLab(cfg.cap, cfg.ops), [cfg]);
  const r = useMicroRun(lab.trace.length, speed, JSON.stringify(cfg), 700);
  const step = r.started ? lab.trace[r.index] : lab.trace[lab.trace.length - 1];
  const keys = lab.after.order.map((id) => lab.after.nodes.find((n) => n.id === id)!.key);

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="lru-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο LRU cache
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            const cap = Number(form.cap);
            if (!Number.isInteger(cap) || cap < 1 || cap > 4)
              return setError("Χωρητικότητα από 1 έως 4.");
            const p = parseOps(form.ops);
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
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="lru-apply">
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
        <LRUScene state={step.state} testId="lab-lru" />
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
            τελικά: {keys.join(", ") || "κενή"} · get: {lab.results.join(", ") || "—"} · εκδιώξεις:{" "}
            {lab.evictions}
          </p>
        </div>
        <CacheState s={step.state} />
      </div>
    </figure>
  );
}

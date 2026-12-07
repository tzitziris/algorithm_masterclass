"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { parseNumberList } from "@/components/viz/InputBar";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  prefixTotals,
  rangeSum,
  traceBuild,
  traceCountK,
  traceQuery,
} from "@/lib/algorithms/prefix-sums/prefix";
import { cn } from "@/lib/utils";
import { PrefixScene } from "./PrefixScene";

type Mode = "query" | "count";

/**
 * Prefix sums lab: your own (non-negative) values; build the totals, then ask
 * any range question, or count the stretches with a given sum.
 */
export function PrefixLab() {
  const speed = useStudyState().prefs.speed;
  const [mode, setMode] = useState<Mode>("query");
  const [values, setValues] = useState<number[]>([2, 7, 1, 8, 2, 8, 1]);
  const [text, setText] = useState(values.join(", "));
  const [iText, setIText] = useState("2");
  const [jText, setJText] = useState("5");
  const [kText, setKText] = useState("10");
  const [q, setQ] = useState<{ i: number; j: number; k: number }>({ i: 2, j: 5, k: 10 });
  const [error, setError] = useState<string | null>(null);

  const totals = useMemo(() => prefixTotals(values), [values]);
  const { trace, stats } = useMemo(() => {
    if (mode === "query") {
      const t = [...traceBuild(values), ...traceQuery(values, q.i, q.j)];
      return {
        trace: t,
        stats: `σύνολα [${totals.join(", ")}] · άθροισμα [${q.i}, ${q.j}] = ${rangeSum(totals, q.i, q.j)} με 1 αφαίρεση (ένα-ένα: ${q.j - q.i + 1} προσθέσεις)`,
      };
    }
    const c = traceCountK(values, q.k);
    return {
      trace: c.trace,
      stats: `κομμάτια με άθροισμα ${q.k}: ${c.count} · ${values.length} αναζητήσεις στον χάρτη`,
    };
  }, [mode, values, q, totals]);

  const run = useMicroRun(
    trace.length,
    speed,
    `${mode}:${values.join(",")}:${q.i}:${q.j}:${q.k}`,
    650,
  );
  const step = run.started ? trace[run.index] : trace[trace.length - 1];
  const maxTotal = totals[totals.length - 1] ?? 1;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="ps-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο prefix sums
          </span>
          <div
            className="bg-surface-2 ml-auto flex gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Ερώτηση"
          >
            {(["query", "count"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[12.5px] font-medium",
                  mode === m ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
                )}
              >
                {m === "query" ? "Άθροισμα [i, j]" : "Πόσα κάνουν k"}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const r = parseNumberList(text, { min: 1, max: 10 });
            if (!r.ok) return setError(r.error);
            if (r.value.some((v) => v < 0 || v > 99)) return setError("Δώσε τιμές από 0 έως 99.");
            const n = r.value.length;
            const i = Number(iText);
            const j = Number(jText);
            const k = Number(kText);
            if (
              mode === "query" &&
              !(Number.isInteger(i) && Number.isInteger(j) && 0 <= i && i <= j && j < n)
            )
              return setError(`Θέλει 0 ≤ i ≤ j ≤ ${n - 1}.`);
            if (mode === "count" && !(Number.isInteger(k) && k >= 1))
              return setError("Το k πρέπει να είναι θετικός ακέραιος.");
            setError(null);
            setValues(r.value);
            setQ({
              i: mode === "query" ? i : q.i,
              j: mode === "query" ? j : q.j,
              k: mode === "count" ? k : q.k,
            });
          }}
        >
          <label className="text-muted flex flex-1 items-center gap-2 text-[13px]">
            a =
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Είσοδος"
            />
          </label>
          {mode === "query" ? (
            <>
              <label className="text-muted flex items-center gap-1.5 text-[13px]">
                i =
                <input
                  value={iText}
                  onChange={(e) => setIText(e.target.value)}
                  className="border-border bg-bg text-text h-8 w-14 rounded-md border px-2 font-mono text-[13px]"
                  aria-label="Αρχή i"
                />
              </label>
              <label className="text-muted flex items-center gap-1.5 text-[13px]">
                j =
                <input
                  value={jText}
                  onChange={(e) => setJText(e.target.value)}
                  className="border-border bg-bg text-text h-8 w-14 rounded-md border px-2 font-mono text-[13px]"
                  aria-label="Τέλος j"
                />
              </label>
            </>
          ) : (
            <label className="text-muted flex items-center gap-1.5 text-[13px]">
              k =
              <input
                value={kText}
                onChange={(e) => setKText(e.target.value)}
                className="border-border bg-bg text-text h-8 w-16 rounded-md border px-2 font-mono text-[13px]"
                aria-label="Άθροισμα k"
              />
            </label>
          )}
          <Button size="sm" variant="secondary" type="submit" data-testid="ps-apply">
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
        <PrefixScene state={step.state} maxTotal={maxTotal} testId="lab-scene" />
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
          {stats}
        </p>
      </div>
    </figure>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  capacityOf,
  GROWTH_LABEL,
  traceAppends,
  type Growth,
} from "@/lib/algorithms/dynamic-arrays/dynamic";
import { cn } from "@/lib/utils";
import { GrowScene } from "./GrowScene";

const LIMIT = 24;
const GROWTHS: Growth[] = ["double", "half", "plus1"];

/**
 * Dynamic array lab: append values one by one (or in bursts) to an empty
 * list, pick the initial capacity and the growth policy, and watch every grow.
 */
export function DynamicLab() {
  const speed = useStudyState().prefs.speed;
  const [cap0, setCap0] = useState(2);
  const [growth, setGrowth] = useState<Growth>("double");
  const [xs, setXs] = useState<number[]>([]);
  const [prev, setPrev] = useState(0);
  const [xText, setXText] = useState("7");
  const [error, setError] = useState<string | null>(null);

  const all = useMemo(() => traceAppends([], cap0, xs, growth), [cap0, xs, growth]);
  const segment = all.trace.slice(prev);
  const run = useMicroRun(segment.length, speed, `${cap0}:${growth}:${xs.length}`, 550);
  const shown = run.started && segment.length ? segment[run.index].state : all.final;
  const end = all.trace[all.trace.length - 1]?.counters ?? {};
  const message = segment.length
    ? (run.started ? segment[run.index] : segment[segment.length - 1]).message
    : "Άδεια λίστα. Πρόσθεσε στοιχεία με append και δες πότε χρειάζεται grow.";
  const copies = end.copies ?? 0;

  function push(values: number[]) {
    if (xs.length + values.length > LIMIT) {
      setError(`Το εργαστήριο σταματά στα ${LIMIT} στοιχεία.`);
      return;
    }
    setError(null);
    setPrev(all.trace.length);
    setXs((v) => [...v, ...values]);
  }
  function reset(nextCap = cap0, nextGrowth = growth) {
    setCap0(nextCap);
    setGrowth(nextGrowth);
    setXs([]);
    setPrev(0);
    setError(null);
  }

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="dynamic-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο δυναμικού πίνακα
          </span>
          <button
            onClick={() => reset()}
            className="text-muted hover:text-text ml-auto text-[12.5px] underline-offset-2 hover:underline"
          >
            Επαναφορά
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[13px]">
          <label className="text-muted flex items-center gap-2">
            αρχικό capacity
            <select
              value={cap0}
              onChange={(e) => reset(Number(e.target.value), growth)}
              className="border-border bg-bg text-text h-8 rounded-md border px-2 font-mono"
              aria-label="Αρχικό capacity"
            >
              {[1, 2, 3, 4].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <div
            className="bg-surface-2 flex gap-0.5 rounded-lg p-0.5"
            role="radiogroup"
            aria-label="Πολιτική αύξησης"
          >
            {GROWTHS.map((g) => (
              <button
                key={g}
                role="radio"
                aria-checked={growth === g}
                onClick={() => reset(cap0, g)}
                className={cn(
                  "rounded-md px-2.5 py-1 font-mono text-[12.5px] font-semibold",
                  growth === g ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
                )}
              >
                {GROWTH_LABEL[g]}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const x = Number(xText);
            if (!Number.isInteger(x) || Math.abs(x) > 999)
              return setError("Δώσε ακέραιο από −999 έως 999.");
            push([x]);
          }}
        >
          <label className="text-muted flex items-center gap-2 text-[13px]">
            x =
            <input
              value={xText}
              onChange={(e) => setXText(e.target.value)}
              className="border-border bg-bg text-text h-8 w-20 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Τιμή x"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="lab-append">
            append(x)
          </Button>
          <Button
            size="sm"
            variant="ghost"
            type="button"
            onClick={() => push(Array.from({ length: 5 }, (_, k) => (xs.length + k + 1) * 3))}
            data-testid="lab-append5"
          >
            +5 appends
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[420px]">
        <GrowScene state={shown} testId="lab-scene" />
        {segment.length > 0 && (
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
      <div className="border-border text-text-2 grid gap-1.5 border-t p-4 text-[13.5px]">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={message} />
        </p>
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          size {all.final.size} / capacity {capacityOf(all.final)} · {xs.length} appends · {copies}{" "}
          αντιγραφές σε {end.grows ?? 0} grows · μέσο κόστος ανά append{" "}
          {xs.length ? ((xs.length + copies) / xs.length).toFixed(2) : "—"}
        </p>
      </div>
    </figure>
  );
}

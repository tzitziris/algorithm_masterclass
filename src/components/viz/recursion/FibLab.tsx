"use client";

import { useMemo, useState } from "react";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { fibonacci, traceFib } from "@/lib/algorithms/recursion/calls";
import { CallTree } from "./CallTree";

/**
 * Call-tree lab: Fibonacci with and without memoization, side by side in
 * numbers, one tree on screen. Every node comes from a real execution.
 */
export function FibLab() {
  const [n, setN] = useState(6);
  const [memo, setMemo] = useState(false);
  const speed = useStudyState().prefs.speed;
  const trace = useMemo(() => traceFib(n, memo), [n, memo]);
  const plain = useMemo(() => traceFib(n, false), [n]);
  const memoised = useMemo(() => traceFib(n, true), [n]);
  const run = useMicroRun(trace.length, speed, `${n}:${memo}`, 450);
  const last = trace[trace.length - 1];
  const shown = run.started ? trace[run.index].state : last.state;
  const calls = (t: typeof trace) => t[t.length - 1].counters?.calls ?? 0;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="fib-lab"
    >
      <figcaption className="border-border flex flex-wrap items-center gap-3 border-b px-4 py-2.5">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Δέντρο κλήσεων fib(n)
        </span>
        <label className="text-muted ml-auto flex items-center gap-2 text-[13px]">
          n = <b className="tabular text-text font-mono">{n}</b>
          <input
            type="range"
            min={2}
            max={7}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="w-28 accent-[var(--accent)]"
            aria-label="n"
            data-testid="fib-n"
          />
        </label>
        <label className="text-text-2 flex items-center gap-1.5 text-[13px]">
          <input
            type="checkbox"
            checked={memo}
            onChange={(e) => setMemo(e.target.checked)}
            className="accent-[var(--accent)]"
            data-testid="fib-memo"
          />
          memoization
        </label>
      </figcaption>
      <div className="stage-grid relative h-[440px]">
        <CallTree state={shown} full={last.state.tree!.nodes} />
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
      <div
        className="border-border text-text-2 grid gap-2 border-t p-4 text-[13.5px] sm:grid-cols-3"
        data-testid="fib-stats"
      >
        <div>
          fib({n}) = <b className="text-text font-mono">{fibonacci(n)}</b>
        </div>
        <div>
          Χωρίς memo: <b className="text-text font-mono">{calls(plain)}</b> κλήσεις
        </div>
        <div>
          Με memo: <b className="text-text font-mono">{calls(memoised)}</b> κλήσεις
        </div>
      </div>
    </figure>
  );
}

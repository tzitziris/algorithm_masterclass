"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { usePlayback } from "@/hooks/usePlayback";
import { useStudyState } from "@/hooks/useStudyState";
import type { HighlightedSample } from "@/lib/code/types";
import { actions } from "@/lib/storage/store";
import type { Trace, TraceStep } from "@/lib/trace/types";
import { cn } from "@/lib/utils";
import { Legend, type VizRole } from "./Legend";
import { PlaybackControls } from "./PlaybackControls";
import { VarsPanel } from "./VarsPanel";

export interface VizPlayerProps<S> {
  title: string;
  trace: Trace<S>;
  /** Changes whenever the trace is regenerated (new input) — rewinds playback. */
  traceKey: string;
  render: (step: TraceStep<S>, index: number) => ReactNode;
  code?: HighlightedSample;
  legend?: { role: VizRole; label: string }[];
  /** Input controls (presets / custom / random). */
  inputs?: ReactNode;
  onReset?: () => void;
  /** Optional id for deep links. */
  id?: string;
}

/**
 * Generic algorithm player: stage + explanation + playback + synced code + variables.
 * Algorithm logic lives elsewhere (pure trace generators); this only replays.
 */
export function VizPlayer<S>({
  title,
  trace,
  traceKey,
  render,
  code,
  legend,
  inputs,
  onReset,
  id,
}: VizPlayerProps<S>) {
  const { prefs } = useStudyState();
  const pb = usePlayback(trace.length, prefs.speed, traceKey);
  const step = trace[Math.min(pb.index, trace.length - 1)];
  const frameRef = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === frameRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function toggleFullscreen() {
    const el = frameRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => {});
  }

  function onKeyDown(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement).tagName;
    if (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    const map: Record<string, () => void> = {
      ArrowRight: pb.next,
      ArrowLeft: pb.prev,
      " ": pb.toggle,
      Home: () => pb.seek(0),
      End: () => pb.seek(pb.length - 1),
      r: pb.restart,
      f: toggleFullscreen,
    };
    const fn = map[e.key];
    if (fn && !(e.key === " " && tag === "BUTTON")) {
      e.preventDefault();
      fn();
    }
  }

  if (!step) return null;

  return (
    <figure
      ref={frameRef}
      id={id}
      onKeyDown={onKeyDown}
      tabIndex={-1}
      aria-label={`Οπτικοποίηση: ${title}`}
      data-testid="viz-player"
      className={cn(
        "not-prose border-border bg-surface my-8 flex flex-col gap-4 rounded-2xl border p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] outline-none sm:p-5",
        fullscreen && "overflow-auto rounded-none p-6",
      )}
    >
      <figcaption className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-accent-text text-[11px] font-semibold tracking-wide uppercase">
            Οπτικοποίηση
          </div>
          <div className="text-text font-sans text-[15px] font-semibold">{title}</div>
        </div>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={toggleFullscreen}
          aria-label={fullscreen ? "Έξοδος από πλήρη οθόνη" : "Πλήρης οθόνη"}
          title="Πλήρης οθόνη (F)"
        >
          {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </Button>
      </figcaption>

      {inputs && (
        <div className="border-border bg-surface-2/60 rounded-xl border p-3">{inputs}</div>
      )}

      <div
        className="border-border bg-bg/60 relative min-h-[120px] overflow-x-auto rounded-xl border p-3"
        data-testid="viz-stage"
      >
        {render(step, pb.index)}
      </div>

      {legend && <Legend items={legend} />}

      <div
        className="border-border bg-accent-soft/50 text-text-2 rounded-xl border px-4 py-3 text-[14.5px] leading-relaxed"
        aria-live="polite"
        data-testid="step-message"
      >
        <RichText text={step.message} />
        {step.why && (
          <p className="text-muted mt-1.5 text-[13.5px]">
            <span className="text-text-2 font-semibold">Γιατί; </span>
            <RichText text={step.why} />
          </p>
        )}
      </div>

      <PlaybackControls
        pb={pb}
        speed={prefs.speed}
        onSpeed={(speed) => actions.setPrefs({ speed })}
        onReset={onReset}
      />

      {(code || step.vars || step.counters) && (
        <div className={cn("grid gap-4", code && "lg:grid-cols-[minmax(0,1fr)_240px]")}>
          {code && (
            <CodeView
              sample={code}
              activeLabel={step.line}
              maxHeight={fullscreen ? "60vh" : "340px"}
            />
          )}
          <div className="border-border bg-surface-2/50 rounded-xl border p-3">
            <VarsPanel vars={step.vars} counters={step.counters} />
          </div>
        </div>
      )}
    </figure>
  );
}

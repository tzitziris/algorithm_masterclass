"use client";

import { Pause, Play, StepBack, StepForward } from "lucide-react";
import { actions } from "@/lib/storage/store";

interface Props {
  started: boolean;
  playing: boolean;
  index: number;
  length: number;
  speed: number;
  onToggle(): void;
  onPrev(): void;
  onNext(): void;
  label?: string;
}

/**
 * Compact run controls for the algorithm in focus (stage bottom-right):
 * previous micro-step, run / pause / continue, next micro-step, speed.
 */
export function RunControls({
  started,
  playing,
  index,
  length,
  speed,
  onToggle,
  onPrev,
  onNext,
  label = "Εκτέλεση",
}: Props) {
  return (
    <div
      className="border-border bg-surface/95 flex items-center gap-1 rounded-xl border p-1 shadow-sm backdrop-blur"
      role="group"
      aria-label="Εκτέλεση αλγορίθμου"
    >
      <button
        onClick={onPrev}
        disabled={started && index === 0}
        className="text-text-2 hover:bg-surface-2 inline-flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-35"
        aria-label="Προηγούμενη πράξη"
      >
        <StepBack size={15} />
      </button>
      <button
        onClick={onToggle}
        className="bg-accent inline-flex h-8 min-w-[112px] items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold text-white hover:brightness-110 dark:text-[#0f1114]"
        data-testid="run-toggle"
        title={`${label} (Space)`}
      >
        {started && playing ? <Pause size={14} /> : <Play size={14} />}
        {started && playing ? "Παύση" : started && index < length - 1 ? "Συνέχεια" : label}
      </button>
      <button
        onClick={onNext}
        disabled={started && index >= length - 1}
        className="text-text-2 hover:bg-surface-2 inline-flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-35"
        aria-label="Επόμενη πράξη"
      >
        <StepForward size={15} />
      </button>
      <select
        className="border-border bg-surface text-text h-8 rounded-lg border px-1 text-[12.5px]"
        value={speed}
        onChange={(e) => actions.setPrefs({ speed: Number(e.target.value) })}
        aria-label="Ταχύτητα εκτέλεσης"
      >
        {[0.5, 1, 2, 4].map((s) => (
          <option key={s} value={s}>
            {s}×
          </option>
        ))}
      </select>
    </div>
  );
}

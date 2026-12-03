"use client";

import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Playback } from "@/hooks/usePlayback";

export const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4];

interface Props {
  pb: Playback;
  speed: number;
  onSpeed(speed: number): void;
  /** Restores the default input (shown only when provided). */
  onReset?: () => void;
}

export function PlaybackControls({ pb, speed, onSpeed, onReset }: Props) {
  const last = Math.max(0, pb.length - 1);
  return (
    <div className="flex flex-col gap-2.5" role="group" aria-label="Έλεγχος εκτέλεσης">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={() => pb.seek(0)}
          disabled={pb.index === 0}
          aria-label="Πρώτο βήμα"
          title="Πρώτο βήμα (Home)"
        >
          <SkipBack size={16} />
        </Button>
        <Button
          size="icon-sm"
          variant="secondary"
          onClick={pb.prev}
          disabled={pb.index === 0}
          aria-label="Προηγούμενο βήμα"
          title="Προηγούμενο βήμα (←)"
        >
          <ChevronLeft size={17} />
        </Button>
        <Button
          size="sm"
          variant="primary"
          onClick={pb.toggle}
          disabled={pb.length <= 1}
          aria-label={pb.playing ? "Παύση" : "Αναπαραγωγή"}
          title={pb.playing ? "Παύση (Space)" : "Αναπαραγωγή (Space)"}
          className="min-w-[96px] justify-center"
          data-testid="play-toggle"
        >
          {pb.playing ? <Pause size={15} /> : <Play size={15} />}
          {pb.playing ? "Παύση" : pb.index >= last && pb.length > 1 ? "Ξανά" : "Play"}
        </Button>
        <Button
          size="icon-sm"
          variant="secondary"
          onClick={pb.next}
          disabled={pb.index >= last}
          aria-label="Επόμενο βήμα"
          title="Επόμενο βήμα (→)"
        >
          <ChevronRight size={17} />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={() => pb.seek(last)}
          disabled={pb.index >= last}
          aria-label="Τελευταίο βήμα"
          title="Τελευταίο βήμα (End)"
        >
          <SkipForward size={16} />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={pb.restart}
          disabled={pb.length <= 1}
          title="Restart: από την αρχή με αναπαραγωγή (R)"
        >
          <RotateCcw size={14} /> Restart
        </Button>
        {onReset && (
          <Button
            size="sm"
            variant="ghost"
            onClick={onReset}
            title="Reset: επαναφορά της προεπιλεγμένης εισόδου"
          >
            Reset
          </Button>
        )}
        <label className="text-muted ml-auto flex items-center gap-1.5 text-[13px]">
          Ταχύτητα
          <select
            className="border-border bg-surface text-text h-8 rounded-md border px-1.5 text-[13px]"
            value={speed}
            onChange={(e) => onSpeed(Number(e.target.value))}
            aria-label="Ταχύτητα εκτέλεσης"
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex items-center gap-3">
        <span
          className="tabular text-muted shrink-0 text-[13px]"
          aria-live="polite"
          data-testid="step-counter"
        >
          Βήμα <span className="text-text font-semibold">{pb.index + 1}</span> / {pb.length}
        </span>
        <input
          type="range"
          min={0}
          max={last}
          value={pb.index}
          onChange={(e) => pb.seek(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer accent-[var(--accent)]"
          aria-label="Πρόοδος εκτέλεσης"
          aria-valuetext={`Βήμα ${pb.index + 1} από ${pb.length}`}
        />
      </div>
    </div>
  );
}

"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toggleWorkspaceFullscreen } from "./LessonWorkspace";

interface Props {
  /** Accessible description of what the diagram shows right now. */
  label: string;
  /** Left side of the toolbar: titles, input controls. */
  toolbar?: ReactNode;
  /** Bottom-left overlay (legend). */
  legend?: ReactNode;
  /** Bottom-right overlay (e.g. playback controls). */
  controls?: ReactNode;
  children: ReactNode;
  className?: string;
  grid?: boolean;
}

/**
 * VisualizationStage: the large framed canvas at the centre of the workspace.
 * Grid background, toolbar, legend and controls overlay; children fill it.
 */
export function VisualizationStage({
  label,
  toolbar,
  legend,
  controls,
  children,
  className,
  grid = true,
}: Props) {
  const ref = useRef<HTMLElement>(null);
  const [fs, setFs] = useState(false);
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  return (
    <section
      ref={ref}
      aria-label={label}
      data-testid="stage"
      className={cn(
        "border-border relative flex h-full min-h-[380px] flex-col overflow-hidden rounded-2xl border shadow-[0_1px_0_rgba(0,0,0,0.02)]",
        grid ? "stage-grid" : "bg-[var(--stage-bg)]",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-2 p-3">
        <div className="pointer-events-auto flex min-w-0 flex-wrap items-center gap-2">
          {toolbar}
        </div>
        <button
          onClick={() => toggleWorkspaceFullscreen(ref.current)}
          className="border-border bg-surface/90 text-text-2 hover:text-text pointer-events-auto ml-auto inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border backdrop-blur"
          aria-label={fs ? "Έξοδος από πλήρη οθόνη" : "Πλήρης οθόνη"}
          title={fs ? "Έξοδος από πλήρη οθόνη (F)" : "Πλήρης οθόνη (F)"}
          data-testid="fullscreen"
        >
          {fs ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
      {(legend || controls) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-end gap-2 p-3">
          <div className="pointer-events-auto">{legend}</div>
          <div className="pointer-events-auto ml-auto">{controls}</div>
        </div>
      )}
    </section>
  );
}

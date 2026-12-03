"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  stage: ReactNode;
  timeline: ReactNode;
  panel: ReactNode;
  /** Keyboard handler for the workspace (arrow keys, space, f…). */
  onKey?: (e: KeyboardEvent, ctx: { toggleFullscreen(): void }) => void;
}

/**
 * LessonWorkspace: the visual-first lesson layout used by every lesson.
 *
 *   ┌──────────────────────────────┬───────────────┐
 *   │                              │ Step          │
 *   │      Visualization stage     │ explanation   │
 *   │                              ├───────────────┤
 *   │                              │ Code (synced) │
 *   ├──────────────────────────────┤───────────────┤
 *   │      Interactive timeline    │ Live state    │
 *   └──────────────────────────────┴───────────────┘
 *
 * On laptop screens the whole workspace fits in the viewport (no page
 * scroll); below `lg` it stacks vertically.
 */
export function LessonWorkspace({ stage, timeline, panel, onKey }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!onKey) return;
    const toggleFullscreen = () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void root.current?.requestFullscreen?.();
    };
    function handler(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("dialog[open], [role=dialog][aria-modal=true]")) return;
      onKey!(e, { toggleFullscreen });
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onKey]);

  return (
    <div
      ref={root}
      data-testid="workspace"
      data-fullscreen={fullscreen || undefined}
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-3 p-3 sm:p-4 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(340px,384px)] lg:grid-rows-[minmax(0,1fr)_auto] lg:pt-3",
        fullscreen && "bg-bg h-full",
      )}
    >
      <div className="h-[min(520px,72dvh)] min-h-[420px] lg:col-start-1 lg:row-start-1 lg:h-auto lg:min-h-0">
        {stage}
      </div>
      <div className="lg:col-start-1 lg:row-start-2">{timeline}</div>
      <aside
        aria-label="Επεξήγηση βήματος"
        className="flex min-h-0 scrollbar-thin flex-col gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:overflow-y-auto lg:pr-0.5"
      >
        {panel}
      </aside>
    </div>
  );
}

/** Toggle fullscreen for the closest workspace (used by stage toolbars). */
export function toggleWorkspaceFullscreen(from: HTMLElement | null) {
  const ws = from?.closest<HTMLElement>("[data-testid=workspace]");
  if (!ws) return;
  if (document.fullscreenElement) void document.exitFullscreen();
  else void ws.requestFullscreen?.();
}

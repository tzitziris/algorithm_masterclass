"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  CODE_PREFIX,
  miCtx,
  MI_STEPS,
  T0,
  T1,
  type MIKind,
  type MIState,
} from "@/content/visual/merge-intervals";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { TimelineScene, type Plank, type TimelineProps } from "./TimelineScene";

const LESSON = "merge-intervals";

const LEGEND: Record<MIKind, { role: CubeRole; text: string }[]> = {
  intro: [{ role: "plain", text: "κράτηση" }],
  merge: [
    { role: "compare", text: "εξετάζεται" },
    { role: "read", text: "ανοιχτό τμήμα" },
    { role: "write", text: "μόλις τεντώθηκε" },
    { role: "found", text: "κλειστό τμήμα" },
  ],
  rooms: [{ role: "compare", text: "σε εξέλιξη" }],
};

/** What the timeline draws for a lesson state. */
export function sceneOf(t: MIState, t0 = T0, t1 = T1): TimelineProps {
  if (t.mode === "merge") {
    const s = t.s;
    const n = s.items.length;
    const closed = s.open ? s.merged.slice(0, -1) : s.merged;
    const openRun = s.open ? s.merged[s.merged.length - 1] : undefined;
    const planks: Plank[] = s.items.map((it, row) => {
      let role: CubeRole = "plain";
      let dim = false;
      if (it.id === s.current) role = "compare";
      else if (openRun?.ids.includes(it.id)) role = "read";
      else if (closed.some((c) => c.ids.includes(it.id))) dim = true;
      return { key: it.id, row, s: it.s, e: it.e, role, dim, label: `${it.id} ${it.s}–${it.e}` };
    });
    s.merged.forEach((m, i) => {
      const isOpen = s.open && i === s.merged.length - 1;
      planks.push({
        key: `m${i}`,
        row: n + 0.5,
        s: m.s,
        e: m.e,
        role: isOpen ? (s.verdict === "overlap" ? "write" : "read") : "found",
        label: `${m.s}–${m.e}`,
      });
    });
    return {
      t0,
      t1,
      rows: n + 1.5,
      planks,
      sweep:
        s.sweep !== undefined
          ? {
              t: s.sweep,
              label: `τέλος τμήματος = ${s.sweep}`,
              tone: s.verdict === "gap" ? "danger" : "accent",
            }
          : undefined,
      rowLabels: [{ row: n + 0.5, text: "αποτέλεσμα" }],
    };
  }
  const s = t.s;
  const planks: Plank[] = s.items.map((it, row) => ({
    key: it.id,
    row,
    s: it.s,
    e: it.e,
    role: s.active.includes(it.id) ? "compare" : "plain",
    dim: s.t !== null && it.e <= s.t && !s.active.includes(it.id),
    label: `${it.id} ${it.s}–${it.e}`,
  }));
  return {
    t0,
    t1,
    rows: s.items.length,
    planks,
    sweep:
      s.t !== null
        ? { t: s.t, label: `t = ${s.t} · σε εξέλιξη ${s.count}`, tone: "accent" }
        : undefined,
  };
}

export function IntervalsWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, MI_STEPS.length);
  const def = MI_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => miCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 950);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const idleLine =
    shown.mode === "merge"
      ? shown.s.verdict
      : shown.s.event
        ? shown.s.event.kind === "start"
          ? shown.s.max === shown.s.count && shown.s.maxAt === shown.s.t
            ? "peak"
            : "open"
          : "close"
        : undefined;
  const line = micro?.line ?? idleLine;
  const activeLabel = line ? `${prefix}-${line}` : undefined;
  const message = micro?.message ?? ctx.note;
  const scene = sceneOf(shown);

  const onKey = useCallback(
    (e: KeyboardEvent, ui: { toggleFullscreen(): void }) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step.prev();
      } else if (e.key === " " && ctx.micro.length) {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        run.toggle();
      } else if (e.key === "f") ui.toggleFullscreen();
    },
    [step, ctx.micro.length, run],
  );

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα διαστημάτων: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {def.kind === "rooms" ? "Σάρωση γεγονότων" : "Συγχώνευση διαστημάτων"}
          </div>
          <div className="text-text text-[13px] font-medium">
            χρόνος → · κάθε σανίδα ένα διάστημα
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND[def.kind].map((l) => {
            const t = ARR_TONES[l.role];
            return (
              <li key={l.text} className="flex items-center gap-1.5">
                <CubeIcon top={t.top} left={t.left} right={t.right} /> {l.text}
              </li>
            );
          })}
          {def.kind !== "intro" && (
            <li className="flex items-center gap-1.5">
              <span
                className="border-accent inline-block h-3 w-0 border-l-2 border-dashed"
                aria-hidden
              />{" "}
              σάρωση
            </li>
          )}
        </ul>
      }
      controls={
        ctx.micro.length > 0 && (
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
        )
      }
    >
      <TimelineScene {...scene} />
    </VisualizationStage>
  );

  const panel = (
    <>
      <StepExplanationPanel
        view={view}
        index={step.index}
        total={step.total}
        onPrev={step.prev}
        onNext={step.next}
        nextTitle={MI_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/merge-intervals/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={activeLabel}
          focus={{ from: `${prefix}-begin`, to: `${prefix}-end` }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title="Στον άξονα"
        footer="Από την πραγματική εκτέλεση για τις πέντε κρατήσεις."
      >
        {shown.mode === "merge" ? (
          <div className="grid gap-2 text-[13px]" data-testid="intervals-panel">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-text-2 mr-1">Διαστήματα:</span>
              {shown.s.items.map((it) => (
                <span key={it.id} className="bg-surface-2 rounded px-1.5 font-mono text-[12px]">
                  {it.id} {it.s}–{it.e}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5" data-testid="merged-list">
              <span className="text-text-2 mr-1">Αποτέλεσμα:</span>
              {shown.s.merged.length === 0 && <span className="text-muted">—</span>}
              {shown.s.merged.map((m, i) => {
                const open = shown.s.open && i === shown.s.merged.length - 1;
                return (
                  <span
                    key={i}
                    className={cn(
                      "rounded px-1.5 font-mono text-[12px] font-semibold",
                      open
                        ? "bg-[var(--viz-active)] text-white"
                        : "bg-[var(--viz-done)] text-white",
                    )}
                    data-span={`${m.s}-${m.e}`}
                  >
                    {m.s}–{m.e}
                  </span>
                );
              })}
            </div>
            <span className="text-muted text-[12px]" data-counter="comparisons">
              Συγκρίσεις μετά την ταξινόμηση: {counters.comparisons ?? 0}
            </span>
          </div>
        ) : (
          <dl className="grid gap-1.5 text-[13px]" data-testid="rooms-panel">
            <div className="flex justify-between">
              <dt className="text-text-2">Σε εξέλιξη τώρα</dt>
              <dd className="font-mono font-semibold" data-testid="rooms-now">
                {shown.s.count}
              </dd>
            </div>
            <div className="bg-accent-soft/70 flex justify-between rounded px-1">
              <dt className="text-text-2">Αίθουσες (μέγιστο)</dt>
              <dd className="font-mono font-semibold" data-testid="rooms-max">
                {shown.s.max}
              </dd>
            </div>
          </dl>
        )}
        {message && (
          <p className="text-text-2 mt-2 text-[13px] leading-snug" data-testid="run-message">
            {message.replace(/\*\*|`/g, "")}
          </p>
        )}
      </LiveStatePanel>
    </>
  );

  return (
    <LessonWorkspace
      onKey={onKey}
      stage={stage}
      panel={panel}
      timeline={
        <LessonTimeline
          items={MI_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

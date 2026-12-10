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
import { CODE_PREFIX, lruCtx, LRU_STEPS, type LRUKind } from "@/content/visual/lru-cache";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { bucketOf, hex, type LRUState } from "@/lib/algorithms/lru-cache/lru";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { LRUScene } from "./LRUScene";

const LESSON = "lru-cache";

const LEGEND: { role: CubeRole; text: string; kinds?: LRUKind[] }[] = [
  { role: "read", text: "κόμβος στην cache" },
  { role: "compare", text: "αναζήτηση / μετακίνηση", kinds: ["get", "put"] },
  { role: "write", text: "νέος / νέα τιμή", kinds: ["put"] },
  { role: "over", text: "εκδιώχθηκε", kinds: ["put"] },
];

/** The cache as two tables: the map and the order of use. */
export function CacheState({ s }: { s: LRUState }) {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const entries = Object.entries(s.map).sort((a, b) => bucketOf(a[0]) - bucketOf(b[0]));
  return (
    <div className="grid gap-2" data-testid="cache-state">
      <table className="w-full font-mono text-[12px]" data-testid="map-table">
        <thead>
          <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
            <th className="font-semibold">κλειδί</th>
            <th className="font-semibold">bucket</th>
            <th className="font-semibold">κόμβος</th>
            <th className="text-right font-semibold">τιμή</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([key, id]) => {
            const n = byId.get(id)!;
            return (
              <tr
                key={key}
                data-row={key}
                className={cn(
                  s.ask?.key === key && "font-bold text-[#9c6305] dark:text-[var(--viz-compare)]",
                )}
              >
                <td>{key}</td>
                <td>{bucketOf(key)}</td>
                <td>{hex(n.addr)}</td>
                <td className="text-right">{n.val}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="text-[12.5px]">
        <span className="text-text-2">σειρά χρήσης (πιο πρόσφατος πρώτος): </span>
        <b className="font-mono" data-testid="recency">
          {s.order.map((id) => byId.get(id)!.key).join(" → ") || "κενή"}
        </b>
      </div>
      <div className="flex flex-wrap gap-x-4 text-[12.5px]">
        <span>
          <span className="text-text-2">μέγεθος: </span>
          <b className="font-mono" data-testid="size">
            {s.order.length} από {s.cap}
          </b>
        </span>
        {s.result !== undefined && (
          <span>
            <span className="text-text-2">επιστρέφει: </span>
            <b className="font-mono" data-testid="result">
              {s.result}
            </b>
          </span>
        )}
        {s.op && (
          <span className="text-muted font-mono" data-testid="op">
            {s.op}
          </span>
        )}
      </div>
    </div>
  );
}

const COSTS: [string, string, string, string][] = [
  ["βρες κλειδί", "O(1)", "O(n)", "O(1)"],
  ["ποιος είναι ο παλιότερος", "O(n)", "O(1)", "O(1)"],
  ["μετακίνηση στην αρχή", "—", "O(1) αν τον κρατάς", "O(1)"],
  ["εκδίωξη", "O(n)", "O(1)", "O(1)"],
];

export function LRUWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, LRU_STEPS.length);
  const def = LRU_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => lruCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 950);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const line = micro?.line ?? ctx.line;
  const message = micro?.message ?? ctx.note;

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
      label={`Διάγραμμα LRU cache: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            LRU cache · χωρητικότητα {s.cap}
          </div>
          <div className="text-text text-[13px] font-medium">
            hash map πίσω · λίστα μπροστά (<span className="text-text-2">next →</span>{" "}
            <span className="text-[var(--viz-pointer)]">← prev</span>)
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND.filter((l) => !l.kinds || l.kinds.includes(def.kind)).map((l) => {
            const t = ARR_TONES[l.role];
            return (
              <li key={l.text} className="flex items-center gap-1.5">
                <CubeIcon top={t.top} left={t.left} right={t.right} /> {l.text}
              </li>
            );
          })}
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
      <LRUScene state={s} />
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
        nextTitle={LRU_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/lru-cache/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={`${prefix}-${line}`}
          focus={{ from: `${prefix}-begin`, to: `${prefix}-end` }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title={def.kind === "recap" ? "Map, λίστα ή και τα δύο;" : "Η cache"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="lru-panel">
          {def.kind === "recap" ? (
            <table className="w-full text-[12px]" data-testid="cost-table">
              <thead>
                <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
                  <th className="font-semibold"></th>
                  <th className="font-semibold">map</th>
                  <th className="font-semibold">λίστα</th>
                  <th className="font-semibold">και τα δύο</th>
                </tr>
              </thead>
              <tbody>
                {COSTS.map(([q, a, b, c]) => (
                  <tr key={q}>
                    <td className="text-text-2 py-0.5 pr-2">{q}</td>
                    <td className="pr-2 font-mono">{a}</td>
                    <td className="pr-2 font-mono">{b}</td>
                    <td className="font-mono font-semibold">{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <CacheState s={s} />
          )}
          <div className="flex flex-wrap gap-x-4">
            {"lookups" in counters && (
              <span data-counter="lookups">
                <span className="text-text-2">Αναζητήσεις στον map: </span>
                <b className="font-mono">{counters.lookups}</b>
              </span>
            )}
            {"writes" in counters && (
              <span data-counter="writes">
                <span className="text-text-2">Εγγραφές δεικτών: </span>
                <b className="font-mono">{counters.writes}</b>
              </span>
            )}
          </div>
        </div>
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
          items={LRU_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

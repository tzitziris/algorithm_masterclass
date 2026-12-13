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
  LIMITS,
  num,
  prefixOf,
  PUTS,
  RS_STEPS,
  rsCtx,
  TOTALS,
  type RSKind,
} from "@/content/visual/resizing";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { bucketOf } from "@/lib/algorithms/hash-tables/table";
import { LIMIT, lowBits, opName, sizeOf, type RSState } from "@/lib/algorithms/resizing/resize";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { CostScene } from "./CostScene";
import { RSScene } from "./RSScene";

const LESSON = "resizing";

const GROWS: RSKind[] = ["rehash", "split", "slow"];
const LEGEND: { role: CubeRole; text: string; kinds: RSKind[] }[] = [
  {
    role: "plain",
    text: "στη θέση του",
    kinds: ["fill", "fixed", "limit", "copy", "room", "recap"],
  },
  { role: "plain", text: "στον παλιό", kinds: GROWS },
  { role: "write", text: "νέο κλειδί", kinds: ["fill", "fixed", "limit", "copy", "room"] },
  { role: "write", text: "μετακινείται", kinds: GROWS },
  { role: "read", text: "μεταφέρθηκε", kinds: GROWS },
  { role: "found", text: "βρέθηκε", kinds: ["slow"] },
  { role: "over", text: "χάθηκε", kinds: ["copy"] },
  { role: "over", text: "μεγαλώνει κατά 4", kinds: ["cost"] },
  { role: "read", text: "διπλασιάζεται", kinds: ["cost"] },
];

/** The request and how full each table is. */
export function RSPanel({ s }: { s: RSState }) {
  const meters = [
    { name: s.fresh ? "παλιός" : "πίνακας", t: s.table },
    ...(s.fresh ? [{ name: "νέος", t: s.fresh }] : []),
  ];
  return (
    <div className="grid gap-1.5 text-[12.5px]">
      {s.op && (
        <div>
          <span className="text-text-2">πράξη: </span>
          <b className="font-mono" data-testid="op">
            {opName(s.op)}
          </b>
        </div>
      )}
      {meters.map(({ name, t }) => {
        const n = sizeOf(t);
        const ratio = n / t.length;
        return (
          <div key={name} className="flex items-center gap-2" data-testid={`meter-${name}`}>
            <span className="text-text-2 w-14">{name}:</span>
            <span className="bg-surface-2 relative h-1.5 w-28 rounded-full" aria-hidden>
              <span
                className={cn(
                  "block h-full rounded-full",
                  ratio > LIMIT ? "bg-[var(--viz-swap)]" : "bg-[var(--accent)]",
                )}
                style={{ width: `${Math.min(100, 100 * ratio)}%` }}
              />
              <span
                className="bg-text absolute -top-1 h-3.5 w-px"
                style={{ left: `${100 * LIMIT}%` }}
              />
            </span>
            <b className="font-mono">
              {n}/{t.length} = {num(ratio, 2)}
            </b>
          </div>
        );
      })}
    </div>
  );
}

/** Low bits of every hash before and after 8 → 16. */
function BitsTable({ keys }: { keys: string[] }) {
  return (
    <table className="w-full font-mono text-[12.5px]" data-testid="bits-table">
      <thead>
        <tr className="text-text-2 text-left font-sans">
          <th className="font-normal">κλειδί</th>
          <th className="font-normal">τελευταία bit</th>
          <th className="font-normal">mod 8</th>
          <th className="font-normal">mod 16</th>
        </tr>
      </thead>
      <tbody>
        {keys.map((k) => {
          const bits = lowBits(k, 4);
          return (
            <tr key={k}>
              <td className="font-semibold">{k}</td>
              <td>
                <b className={bits[0] === "1" ? "text-accent-text" : "text-text-2"}>{bits[0]}</b>{" "}
                {bits.slice(1)}
              </td>
              <td>{bucketOf(k, 8)}</td>
              <td className={bits[0] === "1" ? "text-accent-text font-semibold" : undefined}>
                {bucketOf(k, 16)}
                {bits[0] === "1" ? " (+8)" : ""}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Total moves of both policies, really counted. */
function TotalsTable() {
  return (
    <table className="w-full text-[12.5px]" data-testid="totals-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">εισαγωγές</th>
          <th className="text-right font-normal">διπλασιασμός</th>
          <th className="text-right font-normal">+4 κάδοι</th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {TOTALS.map((t) => (
          <tr key={t.n}>
            <td>{num(t.n)}</td>
            <td className="text-right font-semibold">{num(t.double)}</td>
            <td className="text-right font-semibold">{num(t.plus4)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** What each limit buys and costs, measured just before the table grows. */
function LimitsTable() {
  return (
    <table className="w-full text-[12.5px]" data-testid="limits-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">όριο</th>
          <th className="text-right font-normal">κόμβοι για να βρεις κλειδί</th>
          <th className="text-right font-normal">κάδοι ανά κλειδί</th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {LIMITS.map((l) => (
          <tr key={l.limit} className={l.limit === LIMIT ? "bg-surface-2" : undefined}>
            <td className="font-semibold">{num(l.limit, 2)}</td>
            <td className="text-right">{num(l.hit, 2)}</td>
            <td className="text-right">{num(l.space, 2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RSWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, RS_STEPS.length);
  const def = RS_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => rsCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const cost = def.kind === "cost";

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
      label={`Διάγραμμα μεγαλώματος πίνακα: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost
              ? "Κόστος ανά εισαγωγή"
              : s.fresh
                ? `${s.table.length} → ${s.fresh.length} κάδοι`
                : `${s.table.length} κάδοι`}
          </div>
          <div className="text-text text-[13px] font-medium">
            {cost ? `${PUTS} εισαγωγές, από 4 κάδους` : s.op ? opName(s.op) : "αλυσίδες ως στοίβες"}
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND.filter((l) => l.kinds.includes(def.kind)).map((l) => {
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
      {cost ? <CostScene puts={PUTS} /> : <RSScene state={s} />}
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
        nextTitle={RS_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/resizing/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={line}
          focus={{ from: `${prefix}-begin`, to: `${prefix}-end` }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title={def.kind === "recap" ? "Το όριο, μετρημένο" : "Πού βρισκόμαστε"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="rs-panel">
          {def.kind === "recap" ? (
            <LimitsTable />
          ) : cost ? (
            <TotalsTable />
          ) : (
            <>
              <RSPanel s={s} />
              {def.kind === "split" && <BitsTable keys={s.order.filter((k) => k !== "oat")} />}
            </>
          )}
          <div className="flex flex-wrap gap-x-4">
            {([["moves", "Μεταφορές κλειδιών"]] as const).map(
              ([k, label]) =>
                k in counters && (
                  <span key={k} data-counter={k}>
                    <span className="text-text-2">{label}: </span>
                    <b className="font-mono">{counters[k]}</b>
                  </span>
                ),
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
          items={RS_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

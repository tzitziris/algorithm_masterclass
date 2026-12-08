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
import { CODE_PREFIX, dlCtx, DL_STEPS, type DLKind } from "@/content/visual/doubly-linked-lists";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  consistent,
  forward,
  hex,
  valuesBack,
  valuesFwd,
  type DListState,
} from "@/lib/algorithms/doubly-linked-lists/dlist";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { DListScene } from "./DListScene";

const LESSON = "doubly-linked-lists";

const LEGEND: { role: CubeRole; text: string; kinds?: DLKind[] }[] = [
  { role: "read", text: "κόμβος στη λίστα" },
  { role: "compare", text: "cur / node", kinds: ["back", "hold"] },
  { role: "found", text: "επισκέφθηκε / γείτονας", kinds: ["back", "hold"] },
  { role: "write", text: "νέος κόμβος / δείκτης που γράφτηκε", kinds: ["remove", "push", "pop", "insert"] },
  { role: "over", text: "βγαίνει από τη λίστα", kinds: ["remove", "pop"] },
];

/** The heap as a table: where each node lives and what its two pointers hold. */
export function DMemoryTable({ s }: { s: DListState }) {
  const chain = forward(s);
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const rows = [...s.nodes].sort((a, b) => a.addr - b.addr);
  const cell = (id: string, field: "prev" | "next", to: string | null) => (
    <span
      className={cn(
        "rounded px-1",
        s.wrote?.from === id && s.wrote.field === field && "bg-[var(--iso-hot-top)] text-[#3a2a00]",
      )}
    >
      {to ? hex(byId.get(to)!.addr) : "null"}
    </span>
  );
  return (
    <table className="w-full font-mono text-[12px]" data-testid="memory-table">
      <thead>
        <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
          <th className="font-semibold">διεύθ.</th>
          <th className="font-semibold">τιμή</th>
          <th className="font-semibold text-[var(--viz-pointer)]">prev</th>
          <th className="font-semibold">next</th>
          <th className="text-right font-semibold">θέση</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((n) => {
          const place = chain.indexOf(n.id);
          return (
            <tr
              key={n.id}
              className={cn(n.id === s.gone && "text-[var(--viz-swap)]", n.id === s.cur && "font-bold")}
              data-row={n.v}
            >
              <td>{hex(n.addr)}</td>
              <td className="font-semibold">{n.v}</td>
              <td>{cell(n.id, "prev", n.prev)}</td>
              <td>{cell(n.id, "next", n.next)}</td>
              <td className="text-right">{place >= 0 ? place : "—"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Forwards (head → next) and backwards (tail → prev) readings, and whether they agree. */
export function Readings({ s }: { s: DListState }) {
  const ok = consistent(s);
  return (
    <div className="grid gap-0.5 font-mono text-[12px]" data-testid="readings" data-ok={ok}>
      <div>
        <span className="text-text-2 font-sans">μπροστά: </span>
        <b data-testid="reading-fwd">{valuesFwd(s).join(" → ") || "κενή"}</b>
      </div>
      <div>
        <span className="text-text-2 font-sans">πίσω: </span>
        <b data-testid="reading-back" className="text-[var(--viz-pointer)]">
          {valuesBack(s).join(" ← ") || "κενή"}
        </b>
      </div>
      <div className={cn("font-sans text-[12px]", ok ? "text-[var(--viz-done)]" : "text-[var(--viz-swap)]")}>
        {ok ? "✓ οι δύο αναγνώσεις συμφωνούν" : "✗ οι δύο αναγνώσεις διαφέρουν: η λίστα είναι στη μέση μιας αλλαγής"}
      </div>
    </div>
  );
}

const COSTS: [string, string, string][] = [
  ["διάσχιση ανάποδα", "αδύνατη", "O(n)"],
  ["αφαίρεση κόμβου που κρατάς", "O(n)", "O(1)"],
  ["προσθήκη στο τέλος (με tail)", "O(1)", "O(1)"],
  ["αφαίρεση από το τέλος", "O(n)", "O(1)"],
  ["εγγραφές για εισαγωγή στη μέση", "2", "4"],
  ["δείκτες ανά κόμβο", "1", "2"],
];

export function DListWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, DL_STEPS.length);
  const def = DL_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => dlCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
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
      label={`Διάγραμμα διπλά συνδεδεμένης λίστας: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            Διπλά συνδεδεμένη λίστα
          </div>
          <div className="text-text flex items-center gap-2 text-[13px] font-medium">
            <span>
              <span className="text-text-2">next →</span> ψηλά ·{" "}
              <span className="text-[var(--viz-pointer)]">← prev</span> χαμηλά
            </span>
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
      <DListScene state={s} />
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
        nextTitle={DL_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/doubly-linked-lists/theory/" }}
      />

      <section className="flex h-[250px] min-h-0 shrink-0 flex-col" aria-label="Συγχρονισμένος κώδικας">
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
        title={def.kind === "recap" ? "Απλά ή διπλά συνδεδεμένη;" : "Στη μνήμη"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="dlist-panel">
          {def.kind === "recap" ? (
            <table className="w-full text-[12.5px]" data-testid="cost-table">
              <thead>
                <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
                  <th className="font-semibold">πράξη</th>
                  <th className="font-semibold">απλά</th>
                  <th className="font-semibold">διπλά</th>
                </tr>
              </thead>
              <tbody>
                {COSTS.map(([op, a, b]) => (
                  <tr key={op}>
                    <td className="text-text-2 py-0.5">{op}</td>
                    <td className="font-mono">{a}</td>
                    <td className="font-mono font-semibold">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <DMemoryTable s={s} />
          )}
          <Readings s={s} />
          <div className="flex flex-wrap gap-x-4">
            <span>
              <span className="text-text-2">head: </span>
              <b className="font-mono" data-testid="head-value">
                {s.head ? hex(s.nodes.find((n) => n.id === s.head)!.addr) : "null"}
              </b>
            </span>
            <span>
              <span className="text-text-2">tail: </span>
              <b className="font-mono" data-testid="tail-value">
                {s.tail ? hex(s.nodes.find((n) => n.id === s.tail)!.addr) : "null"}
              </b>
            </span>
            {"hops" in counters && (
              <span data-counter="hops">
                <span className="text-text-2">Άλματα: </span>
                <b className="font-mono">{counters.hops}</b>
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
          items={DL_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

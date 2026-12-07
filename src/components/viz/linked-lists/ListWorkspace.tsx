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
import { CODE_PREFIX, llCtx, LL_STEPS, type LLKind } from "@/content/visual/linked-lists";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { hex, order, type ListState } from "@/lib/algorithms/linked-lists/list";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { ListScene } from "./ListScene";

const LESSON = "linked-lists";

const LEGEND: { role: CubeRole; text: string; kinds?: LLKind[] }[] = [
  { role: "read", text: "κόμβος στη λίστα" },
  { role: "compare", text: "cur", kinds: ["get"] },
  { role: "write", text: "νέος κόμβος / δείκτης που γράφτηκε", kinds: ["insert", "front"] },
  { role: "over", text: "εκτός λίστας", kinds: ["delete"] },
];

/** Code label of a state shown when nothing is running. */
export function llIdleLine(kind: LLKind, s: ListState, line?: string): string {
  if (line) return line;
  if (kind === "intro" || kind === "recap") return "begin";
  if (kind === "get") return "done";
  if (kind === "delete") return "bypass";
  if (kind === "front") return s.wrote?.from === "head" ? "head" : "create";
  return "create";
}

/** The heap as a table: where each node lives and what its pointer holds. */
export function MemoryTable({ s }: { s: ListState }) {
  const chain = order(s);
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const rows = [...s.nodes].sort((a, b) => a.addr - b.addr);
  return (
    <table className="w-full font-mono text-[12px]" data-testid="memory-table">
      <thead>
        <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
          <th className="font-semibold">διεύθ.</th>
          <th className="font-semibold">τιμή</th>
          <th className="font-semibold">next</th>
          <th className="text-right font-semibold">θέση</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((n) => {
          const place = chain.indexOf(n.id);
          const wrote = s.wrote?.from === n.id;
          return (
            <tr
              key={n.id}
              className={cn(
                n.id === s.gone && "text-[var(--viz-swap)]",
                n.id === s.cur && "font-bold",
              )}
              data-row={n.v}
            >
              <td>{hex(n.addr)}</td>
              <td className="font-semibold">{n.v}</td>
              <td>
                <span
                  className={cn("rounded px-1", wrote && "bg-[var(--iso-hot-top)] text-[#3a2a00]")}
                >
                  {n.next ? hex(byId.get(n.next)!.addr) : "null"}
                </span>
              </td>
              <td className="text-right">{place >= 0 ? place : "—"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const COSTS: [string, string, string][] = [
  ["k-οστό στοιχείο", "O(n)", "O(1)"],
  ["εισαγωγή/διαγραφή στην αρχή", "O(1)", "O(n)"],
  ["εισαγωγή/διαγραφή εκεί που στέκεσαι", "O(1)", "O(n)"],
  ["στο τέλος (χωρίς tail)", "O(n)", "O(1)*"],
  ["μνήμη ανά στοιχείο", "τιμή + δείκτης", "τιμή"],
];

export function ListWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, LL_STEPS.length);
  const def = LL_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => llCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const line =
    micro?.line ??
    (def.kind === "insert"
      ? ["create", "link-next", "link-prev"][def.at ?? 0]
      : llIdleLine(def.kind, s));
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
      label={`Διάγραμμα συνδεδεμένης λίστας: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            Συνδεδεμένη λίστα
          </div>
          <div className="text-text text-[13px] font-medium">
            σειρά λίστας πάνω · πραγματικές διευθύνσεις κάτω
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
      <ListScene state={s} />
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
        nextTitle={LL_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/linked-lists/theory/" }}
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
        title={def.kind === "recap" ? "Λίστα ή πίνακας;" : "Στη μνήμη"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="list-panel">
          {def.kind === "recap" ? (
            <table className="w-full text-[12.5px]" data-testid="cost-table">
              <thead>
                <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
                  <th className="font-semibold">πράξη</th>
                  <th className="font-semibold">λίστα</th>
                  <th className="font-semibold">πίνακας</th>
                </tr>
              </thead>
              <tbody>
                {COSTS.map(([op, l, a]) => (
                  <tr key={op}>
                    <td className="text-text-2 py-0.5">{op}</td>
                    <td className="font-mono">{l}</td>
                    <td className="font-mono">{a}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <MemoryTable s={s} />
          )}
          <div className="flex flex-wrap gap-x-4">
            <span>
              <span className="text-text-2">head: </span>
              <b className="font-mono" data-testid="head-value">
                {s.head ? hex(s.nodes.find((n) => n.id === s.head)!.addr) : "null"}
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
          {def.kind === "recap" && (
            <p className="text-muted text-[11.5px]">* αποσβεσμένο O(1) σε δυναμικό πίνακα.</p>
          )}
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
          items={LL_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

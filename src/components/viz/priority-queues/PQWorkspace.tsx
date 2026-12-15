"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { BarRows } from "@/components/viz/iso/BarRows";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  BIG,
  CHANGE,
  COSTS,
  pqCtx,
  PQ_STEPS,
  prefixOf,
  roomFor,
  RUNS,
  thousands,
  URGENT,
  ROUTINE,
  type PQKind,
} from "@/content/visual/priority-queues";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { isHole, label, levelsFor, type PQState } from "@/lib/algorithms/priority-queues/pq";
import type { HighlightedSample } from "@/lib/code/types";
import { PQScene } from "./PQScene";

const LESSON = "priority-queues";

const ALL: PQKind[] = [
  "concept",
  "routine",
  "urgent",
  "pop",
  "unfair",
  "fair",
  "change",
  "lazy",
  "drain",
  "events",
];
const LEGEND: { role: CubeRole | "off"; text: string; kinds: PQKind[] }[] = [
  { role: "write", text: "τώρα", kinds: ALL },
  { role: "compare", text: "συγκρίνεται", kinds: ALL },
  { role: "moved", text: "δρόμος", kinds: ALL },
  { role: "found", text: "επόμενος", kinds: ALL },
  { role: "off", text: "παλιά εγγραφή", kinds: ["lazy", "drain"] },
  { role: "over", text: "αταξινόμητη", kinds: ["cost"] },
  { role: "compare", text: "ταξινομημένη", kinds: ["cost"] },
  { role: "read", text: "heap", kinds: ["cost"] },
];
const OFF = { top: "var(--surface-2)", left: "var(--iso-ghost)", right: "var(--iso-ghost)" };

const TOOLBAR: Record<PQKind, string> = {
  concept: "push Α5, Β3, Γ4",
  routine: `push ${label(ROUTINE)}`,
  urgent: `push ${label(URGENT)}`,
  pop: "pop()",
  unfair: "μόνο προτεραιότητα: 2 × pop()",
  fair: "προτεραιότητα, μετά άφιξη: 2 × pop()",
  change: `change(${CHANGE.name}, ${CHANGE.pri})`,
  lazy: `lazy: push ${CHANGE.name}${CHANGE.pri}, παλιά ${label(ROUTINE)}`,
  drain: "pop() ως ότου αδειάσει",
  events: "προσομοίωση: το νωρίτερο γεγονός πρώτα",
  cost: `push, pop, change, ως ${thousands(BIG.n)} ασθενείς`,
};

/** Who is first, who waits, who came out. */
export function PQPanel({ s, counters }: { s: PQState; counters: Record<string, number> }) {
  const live = s.entries.filter((e) => !isHole(e));
  const head = s.entries[0] && !isHole(s.entries[0]) ? s.entries[0] : undefined;
  const rows: [string, string, string][] = [
    ["Επόμενος", head ? `${label(head)}${head.stale ? " (παλιά)" : ""}` : "–", "next"],
    ["Περιμένουν", s.waiting.map(label).join(" ") || "–", "waiting"],
    ["Εγγραφές στον heap", `${live.length}, σε ${levelsFor(s.entries.length)} επίπεδα`, "size"],
    ["Βγήκαν", s.served.map(label).join(" ") || "–", "served"],
    ["Συγκρίσεις, ανταλλαγές", `${counters.compares ?? 0}, ${counters.swaps ?? 0}`, "work"],
    ["Σειρά", s.fair ? "προτεραιότητα, μετά άφιξη" : "μόνο προτεραιότητα", "order"],
  ];
  if (s.now !== undefined) rows.splice(1, 0, ["Ρολόι", `t = ${s.now}`, "now"]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`pq-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["push", "O(1)", "O(n)", "O(log n)"],
    ["pop", "O(n)", "O(1)", "O(log n)"],
    ["peek", "O(n)", "O(1)", "O(1)"],
    ["αλλαγή", "O(n)", "O(n)", "O(log n) με χάρτη"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">πράξη</th>
          <th className="px-1.5 font-normal">αταξινόμητη</th>
          <th className="px-1.5 font-normal">ταξινομημένη</th>
          <th className="font-normal">heap</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, unsorted, sorted, heap]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="text-text-2 px-1.5">{unsorted}</td>
            <td className="text-text-2 px-1.5">{sorted}</td>
            <td>{heap}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Steps per operation, for growing queues. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-unsorted": BIG.unsorted, "data-sorted": BIG.sorted, "data-heap": BIG.heap }}
      scale={Math.max(BIG.unsorted, BIG.sorted) * 1.15}
      front={3}
      first={1}
      every={5}
      label={`Βήματα ανά πράξη σε ουρές 100 ως ${thousands(BIG.n)} ασθενών: αταξινόμητη ${BIG.unsorted}, ταξινομημένη ${BIG.sorted}, heap ${BIG.heap}.`}
      rows={[
        {
          caption: "ΧΩΡΙΣ ΣΕΙΡΑ",
          values: COSTS.map((c) => c.unsorted),
          roleOf: () => "over",
          tip: `${thousands(BIG.unsorted)} βήματα`,
          tipId: "unsorted-chip",
        },
        {
          caption: "ΣΕ ΣΕΙΡΑ",
          values: COSTS.map((c) => c.sorted),
          roleOf: () => "compare",
          tip: `${thousands(BIG.sorted)} βήματα`,
          tipId: "sorted-chip",
        },
        {
          caption: "HEAP",
          values: COSTS.map((c) => c.heap),
          roleOf: () => "read",
          tip: `${BIG.heap} βήματα`,
          tipId: "heap-chip",
        },
      ]}
    />
  );
}

export function PQWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, PQ_STEPS.length);
  const def = PQ_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => pqCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro?.state ?? ctx.idle;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const cost = def.kind === "cost";
  const counters = (micro ?? ctx).counters ?? {};
  const size = ctx.micro.length;

  const onKey = useCallback(
    (e: KeyboardEvent, ui: { toggleFullscreen(): void }) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step.prev();
      } else if (e.key === " " && size) {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        run.toggle();
      } else if (e.key === "f") ui.toggleFullscreen();
    },
    [step, size, run],
  );

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα ουράς προτεραιότητας: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : def.kind === "events" ? "Προσομοίωση" : "Ουρά προτεραιότητας"}
          </div>
          <div className="text-text text-[13px] font-medium">{TOOLBAR[def.kind]}</div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND.filter((l) => l.kinds.includes(def.kind)).map((l) => {
            const t = l.role === "off" ? OFF : ARR_TONES[l.role];
            return (
              <li key={l.text} className="flex items-center gap-1.5">
                <CubeIcon top={t.top} left={t.left} right={t.right} /> {l.text}
              </li>
            );
          })}
        </ul>
      }
      controls={
        size > 0 && (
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
      {cost ? (
        <CostScene />
      ) : (
        <PQScene
          state={s}
          room={roomFor(RUNS[def.run], ctx.idle)}
          captions={def.kind === "events" ? ["ΕΚΚΡΕΜΗ", "ΕΓΙΝΑΝ"] : undefined}
        />
      )}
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
        nextTitle={PQ_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/priority-queues/theory/",
        }}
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
        title={cost ? "Ποια δομή για ποια δουλειά" : "Πού βρισκόμαστε"}
        footer={cost ? "n = πλήθος στοιχείων." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="pq-panel">
          {cost ? <CostTable /> : <PQPanel s={s} counters={counters} />}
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
          items={PQ_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

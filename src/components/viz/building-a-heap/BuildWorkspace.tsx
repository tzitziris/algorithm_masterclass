"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { HeapScene } from "@/components/viz/binary-heaps/HeapScene";
import { HeapPanel } from "@/components/viz/binary-heaps/HeapWorkspace";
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
  BUILD_STEPS,
  buildCtx,
  COSTS,
  decimal,
  prefixOf,
  thousands,
  type BuildKind,
} from "@/content/visual/building-a-heap";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { HighlightedSample } from "@/lib/code/types";

const LESSON = "building-a-heap";

const SIFT: BuildKind[] = ["last", "back", "root", "whole", "wrong", "max"];
const LEGEND: { role: CubeRole | "off"; text: string; kinds: BuildKind[] }[] = [
  { role: "write", text: "τώρα", kinds: ["tree", "leaves", ...SIFT, "inserts"] },
  { role: "compare", text: "συγκρίνεται", kinds: ["tree", ...SIFT, "inserts"] },
  { role: "over", text: "σπάει", kinds: ["tree", "wrong"] },
  { role: "found", text: "τηρεί τον κανόνα", kinds: ["tree"] },
  { role: "found", text: "ήδη heap", kinds: ["leaves", "last", "back", "root", "whole", "max"] },
  { role: "moved", text: "δρόμος", kinds: [...SIFT, "inserts"] },
  { role: "moved", text: "αυτό το επίπεδο", kinds: ["budget"] },
  { role: "over", text: "εισαγωγές, φθίνουσα", kinds: ["cost"] },
  { role: "compare", text: "εισαγωγές, τυχαία", kinds: ["cost"] },
  { role: "read", text: "κατασκευή", kinds: ["cost"] },
];
const OFF = { top: "var(--surface-2)", left: "var(--iso-ghost)", right: "var(--iso-ghost)" };

const TOOLBAR: Record<BuildKind, string> = {
  tree: "isHeap([9, 7, 8, 3, 5, 4])",
  leaves: "φύλλα: θέσεις ⌊n / 2⌋ ως n − 1",
  last: "siftDown(2)",
  back: "siftDown(1)",
  root: "siftDown(0)",
  whole: "buildHeap: 15, 14, …, 1",
  inserts: "15 push: 15, 14, …, 1",
  wrong: "buildTopDown: από τη ρίζα",
  budget: "ύψος κάθε κόμβου",
  max: "buildHeap για max-heap",
  cost: `βήματα ανά στοιχείο, ως ${thousands(BIG.n)} στοιχεία`,
};

function CostTable() {
  const rows = [
    ["Χειρότερη περίπτωση", "O(n log n)", "O(n)"],
    ["Τυχαία σειρά", "O(n) κατά μέσο όρο", "O(n)"],
    ["Στοιχεία που φτάνουν σιγά σιγά", "ναι", "όχι, θέλει όλα"],
    ["Επιπλέον μνήμη", "καμία", "καμία"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal"></th>
          <th className="px-1.5 font-normal">n εισαγωγές</th>
          <th className="font-normal">κατασκευή από κάτω</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, inserts, build]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="text-text-2 px-1.5">{inserts}</td>
            <td>{build}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Work per item to build a heap, for growing n. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-worst": BIG.worst, "data-random": BIG.random, "data-build": BIG.build }}
      scale={BIG.worst * 1.15}
      front={3}
      first={1}
      every={5}
      label={`Βήματα ανά στοιχείο σε 100 ως ${thousands(BIG.n)} στοιχεία: εισαγωγές σε φθίνουσα σειρά ${decimal(BIG.worst)}, σε τυχαία ${decimal(BIG.random)}, κατασκευή ${decimal(BIG.build)}.`}
      rows={[
        {
          caption: "ΦΘΙΝΟΥΣΑ",
          values: COSTS.map((c) => c.worst),
          roleOf: () => "over",
          tip: `${decimal(BIG.worst)} ανά στοιχείο`,
          tipId: "worst-chip",
        },
        {
          caption: "ΤΥΧΑΙΑ",
          values: COSTS.map((c) => c.random),
          roleOf: () => "compare",
          tip: `${decimal(BIG.random)} ανά στοιχείο`,
          tipId: "random-chip",
        },
        {
          caption: "ΚΑΤΑΣΚΕΥΗ",
          values: COSTS.map((c) => c.build),
          roleOf: () => "read",
          tip: `${decimal(BIG.build)} ανά στοιχείο`,
          tipId: "build-chip",
        },
      ]}
    />
  );
}

export function BuildWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, BUILD_STEPS.length);
  const def = BUILD_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => buildCtx(step.index), [step.index]);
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
      label={`Διάγραμμα κατασκευής heap: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : def.kind === "max" ? "Max-heap" : "Κατασκευή heap"}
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
      {cost ? <CostScene /> : <HeapScene state={s} />}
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
        nextTitle={BUILD_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/building-a-heap/theory/",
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
        title={cost ? "Δύο τρόποι κατασκευής" : "Πού βρισκόμαστε"}
        footer={cost ? "n = πλήθος στοιχείων." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="build-panel">
          {cost ? <CostTable /> : <HeapPanel s={s} counters={counters} />}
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
          items={BUILD_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

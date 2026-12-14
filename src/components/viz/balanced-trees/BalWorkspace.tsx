"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { BarRows } from "@/components/viz/iso/BarRows";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { T_BLACK } from "@/components/viz/trees/TreeScene";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  BAL_STEPS,
  balCtx,
  BIG,
  COSTS,
  prefixOf,
  size as sizeOf,
  type BalKind,
} from "@/content/visual/balanced-trees";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { balanceOf, signed, type BalState } from "@/lib/algorithms/balanced-trees/avl";
import { minHeight } from "@/lib/algorithms/binary-trees/measure";
import { heightOf } from "@/lib/algorithms/trees/tree";
import type { HighlightedSample } from "@/lib/code/types";
import { BalScene } from "./BalScene";

const LESSON = "balanced-trees";

const TURNS: BalKind[] = ["rotate", "insert", "middle", "wrong", "double", "delete"];
const LEGEND: { role: CubeRole; tone?: IsoTone; text: string; kinds: BalKind[] }[] = [
  {
    role: "write",
    text: "τώρα",
    kinds: ["lean", "rule", "insert", "middle", "double", "delete", "colors"],
  },
  { role: "moved", text: "δρόμος", kinds: ["insert", "middle", "double", "delete"] },
  { role: "over", text: "γέρνει", kinds: ["lean", ...TURNS] },
  { role: "read", text: "ανεβαίνει", kinds: TURNS },
  { role: "compare", text: "απέναντι", kinds: ["middle", "wrong", "double", "delete"] },
  { role: "found", text: "ανέβηκε", kinds: ["rotate"] },
  { role: "found", text: "νέος", kinds: ["build"] },
  { role: "over", text: "κόκκινος", kinds: ["colors"] },
  { role: "plain", tone: T_BLACK, text: "μαύρος", kinds: ["colors"] },
  { role: "over", text: "απλό BST", kinds: ["cost"] },
  { role: "read", text: "AVL", kinds: ["cost"] },
];

const TOOLBAR: Record<BalKind, string> = {
  lean: "ύψος δεξιά − ύψος αριστερά",
  rotate: "περιστροφή αριστερά στο 12",
  rule: "το πιο αραιό AVL με ύψος 3",
  insert: "εισαγωγή του 56",
  middle: "εισαγωγή του 63",
  wrong: "μία περιστροφή αντί για δύο",
  double: "εισαγωγή του 47",
  delete: "διαγραφή του 60",
  colors: "δύο κανόνες με χρώματα",
  build: "επτά τιμές σε ταξινομημένη σειρά",
  cost: `ταξινομημένη άφιξη, 1 ως ${BIG.n} τιμές`,
};

/** How tall the tree is, who leans, and what it took. */
export function BalPanel({
  s,
  line,
  counters,
}: {
  s: BalState;
  line: string;
  counters: Record<string, number>;
}) {
  const prefix = prefixOf(line);
  const n = sizeOf(s.tree);
  // between two pointers of a rotation the tree is in pieces: no height to show
  const loose = prefix !== "cl" && /-middle$/.test(line);
  const rows: [string, string, string][] = [];
  if (s.x !== undefined)
    rows.push([line.startsWith("dl") || s.gone ? "Διαγραφή" : "Τιμή", String(s.x), "question"]);
  rows.push(["Κόμβοι", String(n), "size"]);
  rows.push(["Ύψος", loose ? "–" : String(heightOf(s.tree)), "height"]);
  rows.push(["Μικρότερο δυνατό", String(minHeight(n)), "shortest"]);
  if (prefix === "cl") {
    rows.push(["Κόκκινοι", s.red?.join(" ") || "–", "red"]);
    rows.push([
      "Κανόνες",
      s.verdict === undefined ? "–" : s.verdict ? "ισχύουν" : "δεν ισχύουν",
      "verdict",
    ]);
  } else {
    // every node that leans, except those whose height is not up to date yet
    const lean = loose
      ? []
      : s.cols.filter(
          (id) => s.tree.nodes[id] && !s.stale.includes(id) && Math.abs(balanceOf(s.tree, id)) > 1,
        );
    rows.push([
      "Γέρνει πολύ",
      lean.map((id) => `${id} (${signed(balanceOf(s.tree, id))})`).join(" ") || "–",
      "lean",
    ]);
    rows.push(["Περιστροφές", String(counters.rotations ?? 0), "rotations"]);
  }
  if (prefix !== "hb") rows.push(["Κόμβοι που διαβάστηκαν", String(counters.looked ?? 0), "count"]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`bal-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Απλό BST", "ως n − 1", "καμία"],
    ["AVL", "≤ 1,44 · log₂ n", "ύψη με διαφορά ≤ 1"],
    ["Red-black", "≤ 2 · log₂(n + 1)", "ίδιοι μαύροι παντού"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">δέντρο</th>
          <th className="px-3 font-normal">ύψος</th>
          <th className="font-normal">εγγύηση</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, height, promise]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="px-3 font-mono">{height}</td>
            <td className="text-text-2">{promise}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Heights for sorted arrivals, plain and AVL. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-plain": BIG.plain, "data-avl": BIG.avl }}
      scale={BIG.plain * 1.15}
      front={4}
      first={1}
      every={5}
      label={`Ύψος για 1 ως ${BIG.n} τιμές σε ταξινομημένη σειρά: ως ${BIG.plain} στο απλό δέντρο, ως ${BIG.avl} στο AVL.`}
      rows={[
        {
          caption: "ΑΠΛΟ BST",
          values: COSTS.map((c) => c.plain),
          roleOf: () => "over",
          tip: `ύψος ${BIG.plain}`,
          tipId: "plain-chip",
        },
        {
          caption: "AVL",
          values: COSTS.map((c) => c.avl),
          roleOf: () => "read",
          tip: `ύψος ${BIG.avl}`,
          tipId: "avl-chip",
        },
      ]}
    />
  );
}

export function BalWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, BAL_STEPS.length);
  const def = BAL_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => balCtx(step.index), [step.index]);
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
      label={`Διάγραμμα ισορροπημένου δέντρου: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : "Ισορροπία"}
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
            const t = l.tone ?? ARR_TONES[l.role];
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
      {cost ? <CostScene /> : <BalScene state={s} />}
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
        nextTitle={BAL_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/balanced-trees/theory/",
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
        title={cost ? "Τι εγγυάται κάθε δέντρο" : "Πού βρισκόμαστε"}
        footer={
          cost ? "Μνήμη O(n), και ένα ύψος ή ένα χρώμα ανά κόμβο." : "Από την πραγματική εκτέλεση."
        }
      >
        <div className="grid gap-2 text-[13px]" data-testid="bal-panel">
          {cost ? <CostTable /> : <BalPanel s={s} line={line} counters={counters} />}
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
          items={BAL_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

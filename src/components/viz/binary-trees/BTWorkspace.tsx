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
  BT_STEPS,
  btCtx,
  HEIGHTS,
  layoutFor,
  num,
  prefixOf,
  SIZES,
  TABLE,
  type BTKind,
} from "@/content/visual/binary-trees";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { SHAPES, statsOf, type BTState } from "@/lib/algorithms/binary-trees/measure";
import type { Tree } from "@/lib/algorithms/trees/tree";
import type { HighlightedSample } from "@/lib/code/types";
import { BTScene } from "./BTScene";

const LESSON = "binary-trees";

const MEASURES: BTKind[] = ["subtree", "height", "sparse"];
const WALKS: BTKind[] = ["depth", "chain"];
const LEGEND: { role: CubeRole; text: string; kinds: BTKind[] }[] = [
  { role: "write", text: "τώρα", kinds: ["build", "leaves", ...WALKS, ...MEASURES] },
  { role: "write", text: "νέο επίπεδο", kinds: ["grow"] },
  { role: "found", text: "φύλλο", kinds: ["leaves"] },
  { role: "read", text: "ο δρόμος", kinds: WALKS },
  { role: "found", text: "φτάσαμε", kinds: WALKS },
  { role: "moved", text: "περιμένει", kinds: MEASURES },
  { role: "read", text: "επέστρεψε", kinds: MEASURES },
  { role: "found", text: "τελική απάντηση", kinds: MEASURES },
  { role: "plain", text: "κόμβος", kinds: ["shapes", "recap", "build"] },
  { role: "over", text: "αλυσίδα", kinds: ["compare"] },
  { role: "read", text: "γεμάτα επίπεδα", kinds: ["compare"] },
];

const TOOLBAR: Record<BTKind, string> = {
  build: "ρίζα και δύο παιδιά",
  leaves: "επτά κόμβοι",
  depth: "αριστερά, δεξιά",
  subtree: "πόσους κόμβους έχει ο Β;",
  height: "ο μακρύτερος δρόμος",
  grow: "ένα επίπεδο τη φορά",
  sparse: "5 κόμβοι, ύψος 3",
  chain: "7 κόμβοι, ύψος 6",
  shapes: "πέντε σχήματα",
  compare: `1 ως ${SIZES} κόμβοι`,
  recap: "15 κόμβοι, ύψος 3",
};

/** Size, leaves, height and null pointers of the tree on stage. */
export function BTPanel({ s }: { s: BTState }) {
  const { nodes, leaves, height, empty } = statsOf(s.tree);
  const rows = [
    ["Κόμβοι", nodes],
    ["Φύλλα", leaves],
    ["Ύψος", height],
    ["Δείκτες null", empty],
  ] as const;
  return (
    <dl
      className="grid grid-cols-[auto_1fr_auto_1fr] gap-x-3 gap-y-1 text-[12.5px]"
      data-testid="stats"
    >
      {rows.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Which of the four definitions hold for a tree. */
export function ShapeList({ tree }: { tree: Tree }) {
  return (
    <ul className="grid gap-1 text-[12.5px]" data-testid="shapes">
      {SHAPES.map(([id, name, rule, test]) => {
        const ok = test(tree);
        return (
          <li key={id} className="flex items-baseline gap-2" data-shape={id} data-ok={ok}>
            <b className={ok ? "text-[var(--viz-done)]" : "text-muted"}>{ok ? "✓" : "✗"}</b>
            <b className="w-20">{name}</b>
            <span className="text-text-2">{rule}</span>
            <span className="sr-only">{ok ? "ισχύει" : "δεν ισχύει"}</span>
          </li>
        );
      })}
    </ul>
  );
}

function HeightTable() {
  return (
    <table className="w-full text-[12.5px]" data-testid="height-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">κόμβοι</th>
          <th className="text-right font-normal">μικρότερο</th>
          <th className="text-right font-normal">μεγαλύτερο</th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {TABLE.map((r) => (
          <tr key={r.n}>
            <td>{num(r.n)}</td>
            <td className="text-right font-semibold">{num(r.low)}</td>
            <td className="text-right">{num(r.tall)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Height of the tallest and of the lowest tree for every number of nodes. */
function HeightScene() {
  const { tall, low } = HEIGHTS;
  const top = Math.max(...tall);
  return (
    <BarRows
      testId="height-scene"
      data={{ "data-tall": top, "data-low": Math.max(...low) }}
      scale={top * 1.15}
      front={4}
      first={1}
      label={`Ύψος για 1 ως ${SIZES} κόμβους: ως ${top} σε αλυσίδα, ως ${Math.max(...low)} με γεμάτα επίπεδα.`}
      rows={[
        {
          caption: "ΑΛΥΣΙΔΑ",
          values: tall,
          roleOf: () => "over",
          tip: `ύψος ${top}`,
          tipId: "tall-chip",
        },
        {
          caption: "ΓΕΜΑΤΑ",
          values: low,
          roleOf: () => "read",
          tip: `ύψος ${Math.max(...low)}`,
          tipId: "low-chip",
        },
      ]}
    />
  );
}

const COUNTERS = [
  ["calls", "Κλήσεις"],
  ["edges", "Ακμές που περάσαμε"],
] as const;

export function BTWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, BT_STEPS.length);
  const def = BT_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => btCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro?.state ?? ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const compare = def.kind === "compare";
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
      label={`Διάγραμμα δυαδικού δέντρου: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {compare ? "Ύψος" : "Δυαδικό δέντρο"}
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
      {compare ? (
        <HeightScene />
      ) : (
        <BTScene
          state={s}
          layout={layoutFor(ctx.run, s)}
          style={
            WALKS.includes(def.kind) ? "walk" : MEASURES.includes(def.kind) ? "calls" : "build"
          }
          fresh={def.kind === "grow"}
          nulls={def.kind === "build"}
          ghosts={def.kind === "sparse" || def.kind === "shapes"}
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
        nextTitle={BT_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/binary-trees/theory/" }}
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
        title={
          def.kind === "recap" || compare
            ? "Ύψος για n κόμβους"
            : def.kind === "shapes"
              ? "Ποιοι ορισμοί ισχύουν"
              : "Αυτό το δέντρο"
        }
        footer={
          def.kind === "recap" || compare
            ? "Υπολογισμένο επίπεδο προς επίπεδο."
            : "Από την πραγματική εκτέλεση."
        }
      >
        <div className="grid gap-2 text-[13px]" data-testid="bt-panel">
          {def.kind === "recap" || compare ? (
            <HeightTable />
          ) : def.kind === "shapes" ? (
            <ShapeList tree={s.tree} />
          ) : (
            <BTPanel s={s} />
          )}
          {COUNTERS.some(([k]) => k in counters) && (
            <div className="flex flex-wrap gap-x-4">
              {COUNTERS.filter(([k]) => k in counters).map(([k, label]) => (
                <span key={k} data-counter={k}>
                  <span className="text-text-2">{label}: </span>
                  <b className="font-mono">{counters[k]}</b>
                </span>
              ))}
            </div>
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
          items={BT_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { T_OFF } from "@/components/viz/iso/shelf";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  BF_STEPS,
  bfCtx,
  BUDGETS,
  FILL,
  HASHES,
  lowest,
  num,
  pct,
  prefixOf,
  RATES,
  theoryText,
  type BFKind,
} from "@/content/visual/bloom-filters";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { BFState } from "@/lib/algorithms/bloom-filters/bloom";
import type { HighlightedSample } from "@/lib/code/types";
import { BFScene } from "./BFScene";
import { RateScene } from "./RateScene";

const LESSON = "bloom-filters";

const ASKS: BFKind[] = ["direct", "no", "maybe", "false", "service", "remove"];
const WITH_BITS: BFKind[] = ["add", "shared", "no", "maybe", "false", "service", "remove", "recap"];
const LEGEND: { role: CubeRole | "off"; text: string; kinds: BFKind[] }[] = [
  { role: "read", text: "bit 1", kinds: WITH_BITS },
  { role: "write", text: "τώρα", kinds: ["add", "shared", ...ASKS.filter((k) => k !== "service")] },
  { role: "found", text: "σωστή απάντηση", kinds: ["direct", "no", "maybe"] },
  { role: "found", text: "βρέθηκε", kinds: ["service", "recap"] },
  { role: "off", text: "κόπηκε στο φίλτρο", kinds: ["service", "recap"] },
  { role: "over", text: "άδικη ερώτηση", kinds: ["direct", "false", "service", "recap"] },
  { role: "over", text: "λάθος απάντηση", kinds: ["remove"] },
  { role: "read", text: "ποσοστό λάθους", kinds: ["fill", "hashes"] },
  { role: "found", text: "το μικρότερο", kinds: ["hashes"] },
];

const TOOLBAR: Record<BFKind, string> = {
  direct: "είναι πιασμένο το όνομα;",
  add: "12 bit, 2 hash functions",
  shared: "12 bit, 2 hash functions",
  no: "ρωτάμε μόνο το φίλτρο",
  maybe: "φίλτρο, μετά βάση",
  false: "φίλτρο, μετά βάση",
  service: "φίλτρο, μετά βάση",
  remove: "μηδενισμός bit",
  fill: `${FILL.k} hash functions, 1 ως ${FILL.keys} κλειδιά`,
  hashes: `1 ως ${HASHES.most} hash functions`,
  recap: "φίλτρο, μετά βάση",
};

/** The request, the filter's answer and how full the filter is. */
export function BFPanel({ s }: { s: BFState }) {
  const now = s.at === undefined ? undefined : s.requests[s.at].key;
  const ones = s.bits.filter(Boolean).length;
  const answer =
    s.verdict === "no"
      ? "σίγουρα όχι"
      : s.verdict === "maybe"
        ? "ίσως"
        : s.zero === undefined
          ? "–"
          : "…";
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]" data-testid="contents">
      <dt className="text-text-2">Στη βάση</dt>
      <dd className="font-mono font-semibold">{s.db.join(", ") || "–"}</dd>
      <dt className="text-text-2">Τώρα</dt>
      <dd className="font-mono font-semibold">{now ?? "–"}</dd>
      {s.filter && (
        <>
          <dt className="text-text-2">Το φίλτρο λέει</dt>
          <dd className="font-semibold" data-testid="verdict">
            {answer}
            {s.wrong === "negative" ? " (λάθος!)" : ""}
          </dd>
          <dt className="text-text-2">Αναμμένα bit</dt>
          <dd className="font-mono font-semibold">
            {ones} από {s.size.m}
          </dd>
        </>
      )}
    </dl>
  );
}

/** Counted rates next to the textbook estimate. */
function FillTable() {
  return (
    <table className="w-full text-[12.5px]" data-testid="fill-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">κλειδιά</th>
          {[FILL.small, FILL.large].map((m) => (
            <th key={m} className="text-right font-normal" colSpan={2}>
              {m} bit (θεωρία)
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="font-mono">
        {[8, 16, 32].map((n) => (
          <tr key={n}>
            <td>{n}</td>
            <td className="text-right font-semibold">{pct(RATES.small[n - 1])}</td>
            <td className="text-text-2 pl-2 text-right">
              {theoryText(n, { m: FILL.small, k: FILL.k })}
            </td>
            <td className="text-right font-semibold">{pct(RATES.large[n - 1])}</td>
            <td className="text-text-2 pl-2 text-right">
              {theoryText(n, { m: FILL.large, k: FILL.k })}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function HashTable() {
  return (
    <table className="w-full text-[12.5px]" data-testid="hash-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">hash functions</th>
          <th className="text-right font-normal">8 bit/κλειδί</th>
          <th className="text-right font-normal">12 bit/κλειδί</th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {[1, 3, 6, 8, 16].map((k) => (
          <tr key={k}>
            <td>{k}</td>
            <td className="text-right font-semibold">{pct(RATES.byHash8[k - 1])}</td>
            <td className="text-right font-semibold">{pct(RATES.byHash12[k - 1], 2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** What every memory budget buys. */
function BudgetTable() {
  return (
    <table className="w-full text-[12.5px]" data-testid="budget-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">bit/κλειδί</th>
          <th className="text-right font-normal">hash</th>
          <th className="text-right font-normal">λάθος</th>
          <th className="text-right font-normal">1 εκατ. κλειδιά</th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {BUDGETS.map((b) => (
          <tr key={b.perKey}>
            <td className="font-semibold">{b.perKey}</td>
            <td className="text-right">{b.k}</td>
            <td className="text-right font-semibold">{pct(b.rate, 2)}</td>
            <td className="text-right">{num(b.mb, 2)} MB</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const COUNTERS = [
  ["bits", "Bit που διαβάστηκαν"],
  ["trips", "Ερωτήσεις στη βάση"],
] as const;

export function BFWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, BF_STEPS.length);
  const def = BF_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => bfCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro?.state ?? ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const rates = def.kind === "fill" || def.kind === "hashes";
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
      label={`Διάγραμμα Bloom filter: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {rates ? "Ψευδώς θετικά" : s.filter ? "Bloom filter" : "Χωρίς φίλτρο"}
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
            const t = l.role === "off" ? T_OFF : ARR_TONES[l.role];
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
      {def.kind === "fill" ? (
        <RateScene
          label={`Ποσοστό ψευδώς θετικών από 1 ως ${FILL.keys} κλειδιά, με ${FILL.small} και με ${FILL.large} bit.`}
          rows={[
            {
              caption: `${FILL.small} BIT`,
              rates: RATES.small,
              role: "over",
              tip: `${pct(Math.max(...RATES.small))} των απόντων`,
            },
            {
              caption: `${FILL.large} BIT`,
              rates: RATES.large,
              tip: pct(Math.max(...RATES.large)),
            },
          ]}
        />
      ) : def.kind === "hashes" ? (
        <RateScene
          label={`Ποσοστό ψευδώς θετικών με 1 ως ${HASHES.most} hash functions, με 8 και με 12 bit ανά κλειδί.`}
          front={5.8}
          rows={[
            {
              caption: "8 BIT",
              rates: RATES.byHash8,
              mark: lowest(RATES.byHash8),
              tip: pct(Math.max(...RATES.byHash8)),
            },
            {
              caption: "12 BIT",
              rates: RATES.byHash12,
              mark: lowest(RATES.byHash12),
              tip: pct(Math.max(...RATES.byHash12)),
            },
          ]}
        />
      ) : (
        <BFScene state={s} fit={ctx.idle} />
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
        nextTitle={BF_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/bloom-filters/theory/" }}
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
        title={rates || def.kind === "recap" ? "Μετρημένα ποσοστά" : "Πού βρισκόμαστε"}
        footer={
          rates || def.kind === "recap"
            ? "Μέτρηση σε 16.000 ερωτήσεις για απόντα κλειδιά."
            : "Από την πραγματική εκτέλεση."
        }
      >
        <div className="grid gap-2 text-[13px]" data-testid="bf-panel">
          {def.kind === "fill" ? (
            <FillTable />
          ) : def.kind === "hashes" ? (
            <HashTable />
          ) : def.kind === "recap" ? (
            <BudgetTable />
          ) : (
            <BFPanel s={s} />
          )}
          {ASKS.includes(def.kind) && (
            <div className="flex flex-wrap gap-x-4">
              {COUNTERS.map(([k, label]) => (
                <span key={k} data-counter={k}>
                  <span className="text-text-2">{label}: </span>
                  <b className="font-mono">{counters[k] ?? 0}</b>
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
          items={BF_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

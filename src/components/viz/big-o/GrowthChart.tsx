"use client";

import { useMemo, useState } from "react";
import { maxNWithin } from "@/lib/algorithms/big-o/bounds";
import {
  formatCount,
  formatDuration,
  GROWTH,
  OPS_PER_SECOND,
  type GrowthId,
} from "@/lib/algorithms/big-o/growth";
import { cn } from "@/lib/utils";

const COLOR: Record<GrowthId, string> = {
  "1": "var(--viz-line-3)",
  logn: "var(--viz-line-2)",
  n: "var(--viz-line-1)",
  nlogn: "var(--viz-line-6)",
  n2: "var(--viz-line-4)",
  "2n": "var(--viz-line-5)",
  nfact: "var(--viz-line-7)",
};
const DASH: Record<GrowthId, string> = {
  "1": "",
  logn: "6 3",
  n: "",
  nlogn: "2 3",
  n2: "",
  "2n": "8 3 2 3",
  nfact: "1 2",
};

const W = 640;
const H = 300;
const PAD = { l: 52, r: 14, t: 12, b: 34 };
const BIG_NS = [10, 100, 1_000, 10_000, 1_000_000, 1_000_000_000];

/**
 * Interactive comparison of growth rates. Linear scale shows how the fast-growing
 * classes "leave the chart"; log scale shows all classes at once.
 */
export function GrowthChart() {
  const [maxN, setMaxN] = useState(20);
  const [log, setLog] = useState(false);
  const [shown, setShown] = useState<Set<GrowthId>>(
    new Set(["1", "logn", "n", "nlogn", "n2", "2n"]),
  );
  const [bigN, setBigN] = useState(1_000);

  const visible = GROWTH.filter((g) => shown.has(g.id));
  const polyIds: GrowthId[] = ["1", "logn", "n", "nlogn", "n2"];

  const { yMax, paths } = useMemo(() => {
    const steps = 160;
    const xs = Array.from({ length: steps + 1 }, (_, k) => 1 + ((maxN - 1) * k) / steps);
    let yMax: number;
    if (log) {
      yMax = Math.max(1, ...visible.map((g) => g.log10f(maxN)));
    } else {
      const poly = visible.filter((g) => polyIds.includes(g.id));
      // Linear scale: fit the polynomial classes; exponential ones are allowed to leave the chart.
      yMax = Math.max(4, ...(poly.length ? poly : visible).map((g) => Math.min(g.f(maxN), 1e12)));
    }
    const px = (n: number) => PAD.l + ((n - 1) / Math.max(1, maxN - 1)) * (W - PAD.l - PAD.r);
    const py = (v: number) => PAD.t + (1 - v / yMax) * (H - PAD.t - PAD.b);
    const paths = visible.map((g) => {
      let d = "";
      let clipped = false;
      let lastX = PAD.l;
      for (const n of xs) {
        const nn = g.id === "nfact" ? Math.round(n) : n;
        let v = log ? Math.max(0, g.log10f(nn)) : g.f(nn);
        if (!Number.isFinite(v) || v > yMax) {
          v = yMax * 1.02;
          clipped = true;
        }
        lastX = px(n);
        d += `${d ? "L" : "M"}${lastX.toFixed(1)},${py(v).toFixed(1)}`;
        if (clipped) break;
      }
      return { g, d, clipped, lastX };
    });
    return { yMax, paths };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxN, log, shown]);

  const yTicks = log
    ? Array.from({ length: Math.floor(yMax) + 1 }, (_, k) => k).filter(
        (k, _i, arr) => arr.length <= 8 || k % Math.ceil(arr.length / 7) === 0,
      )
    : [0, 0.25, 0.5, 0.75, 1].map((f) => f * yMax);
  const yLabel = (v: number) =>
    log ? `10${String(v).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d])}` : formatCount(Math.round(v));
  const xTicks = Array.from(
    new Set([1, ...[0.25, 0.5, 0.75, 1].map((f) => Math.round(1 + f * (maxN - 1)))]),
  );

  const toggle = (id: GrowthId) =>
    setShown((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div
      className="not-prose border-border bg-surface my-8 rounded-2xl border p-4 sm:p-5"
      data-testid="growth-chart"
    >
      <div className="text-accent-text mb-1 text-[11px] font-semibold tracking-wide uppercase">
        Οπτικοποίηση
      </div>
      <div className="text-text mb-3 text-[15px] font-semibold">
        Πώς μεγαλώνει το πλήθος πράξεων f(n)
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Κλάσεις πολυπλοκότητας">
        {GROWTH.map((g) => (
          <button
            key={g.id}
            onClick={() => toggle(g.id)}
            aria-pressed={shown.has(g.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[12.5px] transition-colors",
              shown.has(g.id)
                ? "border-border-strong bg-surface text-text"
                : "border-border text-muted border-dashed line-through",
            )}
          >
            <svg width="18" height="8" aria-hidden>
              <line
                x1="0"
                y1="4"
                x2="18"
                y2="4"
                stroke={COLOR[g.id]}
                strokeWidth="3"
                strokeDasharray={DASH[g.id]}
              />
            </svg>
            {g.label}
          </button>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Γράφημα f(n) για n από 1 έως ${maxN}, ${log ? "λογαριθμική" : "γραμμική"} κλίμακα`}
      >
        {yTicks.map((t) => {
          const y = PAD.t + (1 - t / yMax) * (H - PAD.t - PAD.b);
          return (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y} y2={y} stroke="var(--viz-grid)" />
              <text
                x={PAD.l - 6}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--muted)"
                fontFamily="var(--font-mono)"
                stroke="var(--surface)"
                strokeWidth={4}
                paintOrder="stroke"
              >
                {yLabel(t)}
              </text>
            </g>
          );
        })}
        {xTicks.map((n) => {
          const x = PAD.l + ((n - 1) / Math.max(1, maxN - 1)) * (W - PAD.l - PAD.r);
          return (
            <text
              key={n}
              x={x}
              y={H - PAD.b + 16}
              textAnchor="middle"
              fontSize="11"
              fill="var(--muted)"
              fontFamily="var(--font-mono)"
              stroke="var(--surface)"
              strokeWidth={4}
              paintOrder="stroke"
            >
              {n}
            </text>
          );
        })}
        <text x={W - PAD.r} y={H - 4} textAnchor="end" fontSize="11" fill="var(--muted)">
          n (μέγεθος εισόδου)
        </text>
        <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} stroke="var(--border-strong)" />
        <line
          x1={PAD.l}
          x2={W - PAD.r}
          y1={H - PAD.b}
          y2={H - PAD.b}
          stroke="var(--border-strong)"
        />
        {paths.map(({ g, d, clipped, lastX }) => (
          <g key={g.id}>
            <path
              d={d}
              fill="none"
              stroke={COLOR[g.id]}
              strokeWidth="2.5"
              strokeDasharray={DASH[g.id]}
              strokeLinejoin="round"
            />
            {clipped && (
              <text
                x={Math.min(W - PAD.r - 20, lastX)}
                y={PAD.t + 10}
                fontSize="11"
                fill={COLOR[g.id]}
                textAnchor="middle"
                fontFamily="var(--font-mono)"
              >
                ↑{g.label}
              </text>
            )}
          </g>
        ))}
      </svg>

      <div className="text-muted mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
        <label className="flex flex-1 items-center gap-2">
          <span className="shrink-0">n έως</span>
          <input
            type="range"
            min={4}
            max={64}
            value={maxN}
            onChange={(e) => setMaxN(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
            aria-label="Μέγιστο n στο γράφημα"
          />
          <span className="tabular text-text w-8 font-mono">{maxN}</span>
        </label>
        <div
          className="border-border flex rounded-lg border p-0.5"
          role="group"
          aria-label="Κλίμακα άξονα y"
        >
          {[false, true].map((v) => (
            <button
              key={String(v)}
              onClick={() => setLog(v)}
              aria-pressed={log === v}
              className={cn(
                "rounded-md px-2.5 py-1 text-[12.5px]",
                log === v ? "bg-accent-soft text-accent-text" : "text-muted hover:text-text",
              )}
            >
              {v ? "Λογαριθμική" : "Γραμμική"}
            </button>
          ))}
        </div>
      </div>
      <p className="text-muted mt-2 text-[12.5px]">
        {log
          ? "Λογαριθμική κλίμακα: κάθε γραμμή πλέγματος είναι ×10. Μόνο έτσι χωρούν όλες οι κλάσεις μαζί."
          : "Γραμμική κλίμακα: οι εκθετικές καμπύλες φεύγουν πάνω από το γράφημα (↑) σχεδόν αμέσως."}
      </p>

      <div className="border-border mt-5 border-t pt-4">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-text font-semibold">Για πραγματικά μεγέθη, n =</span>
          {BIG_NS.map((v) => (
            <button
              key={v}
              onClick={() => setBigN(v)}
              aria-pressed={bigN === v}
              className={cn(
                "rounded-md border px-2 py-0.5 font-mono text-[12.5px]",
                bigN === v
                  ? "border-accent bg-accent-soft text-accent-text"
                  : "border-border text-text-2",
              )}
            >
              {formatCount(v)}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-border text-muted border-b text-left text-[12px]">
                <th className="py-1.5 pr-3 font-medium">Κλάση</th>
                <th className="py-1.5 pr-3 font-medium">Πράξεις f(n)</th>
                <th className="py-1.5 pr-3 font-medium">≈ χρόνος</th>
                <th className="py-1.5 font-medium">Μέγιστο n σε ~1 s</th>
              </tr>
            </thead>
            <tbody>
              {GROWTH.map((g) => {
                const l = g.log10f(bigN);
                const maxOneSec = maxNWithin(g.id, Math.log10(OPS_PER_SECOND));
                return (
                  <tr key={g.id} className="border-border/70 border-b">
                    <td
                      className="py-1.5 pr-3 font-mono font-semibold"
                      style={{ color: COLOR[g.id] }}
                    >
                      {g.label}
                    </td>
                    <td className="tabular text-text py-1.5 pr-3 font-mono">
                      {formatCount(g.f(bigN), l)}
                    </td>
                    <td className="text-text-2 py-1.5 pr-3">{formatDuration(Math.max(0, l))}</td>
                    <td className="tabular text-text-2 py-1.5 font-mono">
                      {maxOneSec === null
                        ? "οποιοδήποτε"
                        : maxOneSec >= 1e15
                          ? "οποιοδήποτε πρακτικό"
                          : formatCount(maxOneSec)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-muted mt-2 text-[12px]">
          Υπόθεση: ~10⁸ απλές πράξεις το δευτερόλεπτο (χονδρικός κανόνας για compiled κώδικα). Οι
          χρόνοι είναι τάξεις μεγέθους, όχι μετρήσεις.
        </p>
      </div>
    </div>
  );
}

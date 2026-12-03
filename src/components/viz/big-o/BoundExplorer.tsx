"use client";

import { useState } from "react";
import { findN0 } from "@/lib/algorithms/big-o/bounds";
import { cn } from "@/lib/utils";

const W = 640;
const H = 260;
const PAD = { l: 44, r: 12, t: 12, b: 30 };
const MAX_N = 30;

type GKey = "n" | "n2";
const G: Record<GKey, { label: string; f: (n: number) => number }> = {
  n: { label: "n", f: (n) => n },
  n2: { label: "n²", f: (n) => n * n },
};

/**
 * Formal definition playground: f(n) = 3n + 10 is O(g(n)) if some c and n₀
 * make f(n) ≤ c·g(n) for all n ≥ n₀. Slide c and watch n₀ appear.
 */
export function BoundExplorer() {
  const [c, setC] = useState(4);
  const [gk, setGk] = useState<GKey>("n");
  const f = (n: number) => 3 * n + 10;
  const g = G[gk].f;
  const n0 = findN0(f, g, c, MAX_N);
  const yMax = Math.max(f(MAX_N), Math.min(c * g(MAX_N), f(MAX_N) * 2.2));
  const px = (n: number) => PAD.l + (n / MAX_N) * (W - PAD.l - PAD.r);
  const py = (v: number) => PAD.t + (1 - Math.min(v, yMax * 1.05) / yMax) * (H - PAD.t - PAD.b);
  const line = (fn: (n: number) => number) =>
    Array.from({ length: MAX_N * 4 + 1 }, (_, k) => k / 4)
      .map((n, i) => `${i ? "L" : "M"}${px(n).toFixed(1)},${py(fn(n)).toFixed(1)}`)
      .join("");

  // For g = n the exact threshold is n ≥ 10 / (c − 3) when c > 3; never when c ≤ 3.
  const exact = gk === "n" ? (c > 3 ? Math.ceil(10 / (c - 3) - 1e-9) : null) : null;

  return (
    <div
      className="not-prose border-border bg-surface my-8 rounded-2xl border p-4 sm:p-5"
      data-testid="bound-explorer"
    >
      <div className="text-accent-text mb-1 text-[11px] font-semibold tracking-wide uppercase">
        Οπτικοποίηση
      </div>
      <div className="text-text mb-3 text-[15px] font-semibold">
        Ο ορισμός στην πράξη: είναι το <span className="font-mono">f(n) = 3n + 10</span> σε{" "}
        <span className="font-mono">O({G[gk].label})</span>;
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`f(n)=3n+10 και ${c}·${G[gk].label}`}
      >
        {n0 !== null && (
          <rect
            x={px(n0)}
            y={PAD.t}
            width={px(MAX_N) - px(n0)}
            height={H - PAD.t - PAD.b}
            fill="var(--viz-done)"
            opacity="0.1"
          />
        )}
        <line
          x1={PAD.l}
          x2={W - PAD.r}
          y1={H - PAD.b}
          y2={H - PAD.b}
          stroke="var(--border-strong)"
        />
        <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} stroke="var(--border-strong)" />
        {[0, 5, 10, 15, 20, 25, 30].map((n) => (
          <text
            key={n}
            x={px(n)}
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
        ))}
        <path d={line(f)} fill="none" stroke="var(--viz-line-1)" strokeWidth="2.5" />
        <path
          d={line((n) => c * g(n))}
          fill="none"
          stroke="var(--viz-line-4)"
          strokeWidth="2.5"
          strokeDasharray="7 4"
        />
        {n0 !== null && (
          <g>
            <line
              x1={px(n0)}
              x2={px(n0)}
              y1={PAD.t}
              y2={H - PAD.b}
              stroke="var(--viz-done)"
              strokeDasharray="3 3"
            />
            <text
              x={px(n0) + 4}
              y={PAD.t + 12}
              fontSize="12"
              fill="var(--viz-done)"
              fontFamily="var(--font-mono)"
              stroke="var(--surface)"
              strokeWidth={4}
              paintOrder="stroke"
            >
              n₀ = {n0}
            </text>
          </g>
        )}
        <text
          x={px(MAX_N) - 4}
          y={py(f(MAX_N)) - 6}
          textAnchor="end"
          fontSize="12"
          fill="var(--viz-line-1)"
          fontFamily="var(--font-mono)"
          stroke="var(--surface)"
          strokeWidth={4}
          paintOrder="stroke"
        >
          f(n) = 3n + 10
        </text>
        <text
          x={px(MAX_N * 0.62)}
          y={py(c * g(MAX_N * 0.62)) - 8}
          textAnchor="middle"
          fontSize="12"
          fill="var(--viz-line-4)"
          fontFamily="var(--font-mono)"
          stroke="var(--surface)"
          strokeWidth={4}
          paintOrder="stroke"
        >
          c·g(n) = {c}·{G[gk].label}
        </text>
      </svg>
      <div className="text-muted mt-2 flex flex-wrap items-center gap-4 text-[13px]">
        <label className="flex flex-1 items-center gap-2 whitespace-nowrap">
          c =
          <input
            type="range"
            min={1}
            max={8}
            step={0.5}
            value={c}
            onChange={(e) => setC(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
            aria-label="Σταθερά c"
          />
          <span className="tabular text-text w-8 font-mono">{c}</span>
        </label>
        <div
          className="border-border flex rounded-lg border p-0.5"
          role="group"
          aria-label="Συνάρτηση g(n)"
        >
          {(Object.keys(G) as GKey[]).map((k) => (
            <button
              key={k}
              onClick={() => setGk(k)}
              aria-pressed={gk === k}
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-[12.5px]",
                gk === k ? "bg-accent-soft text-accent-text" : "text-muted",
              )}
            >
              g(n) = {G[k].label}
            </button>
          ))}
        </div>
      </div>
      <p
        className="bg-surface-2 text-text-2 mt-3 rounded-lg px-3 py-2 text-[13.5px] leading-relaxed"
        aria-live="polite"
      >
        {gk === "n" && exact === null && (
          <>
            Με c = {c} η ευθεία c·n έχει κλίση ≤ 3, όσο και το f:{" "}
            <strong>δεν το ξεπερνά ποτέ</strong>. Δοκίμασε c &gt; 3.
          </>
        )}
        {gk === "n" && exact !== null && (
          <>
            3n + 10 ≤ {c}n ⇔ n ≥ 10 / ({c} − 3) ≈ {(10 / (c - 3)).toFixed(2).replace(".", ",")}. Άρα
            με c = {c} και <strong>n₀ = {exact}</strong> ο ορισμός ικανοποιείται: το f είναι O(n).
          </>
        )}
        {gk === "n2" && n0 !== null && (
          <>
            Και το {c}·n² ξεπερνά τελικά το 3n + 10 (από n₀ = {n0}). Άρα το f είναι{" "}
            <strong>και</strong> O(n²) — σωστό, αλλά «χαλαρό» άνω φράγμα. Γι&apos; αυτό λέμε το πιο
            σφιχτό: Θ(n).
          </>
        )}
        {gk === "n2" && n0 === null && <>Με αυτό το c δεν βρίσκεται n₀ στο εύρος του γραφήματος.</>}
      </p>
    </div>
  );
}

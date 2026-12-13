"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, ON_SLAB, P, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { distribute, HASHES, spread, type HashName } from "@/lib/algorithms/hash-tables/table";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const SP = 1.45;
const CW = 1.2;
const CD = 1.15;
const BH = 0.54;
const SLAB_H = 0.52;
const EDGE = CD / 2 + 0.2;

/**
 * PilesScene: every key as a board dropped on the bucket its hash chooses. The
 * dashed level is a perfectly even split, so a weak hash shows as a few towers
 * over a row of empty buckets.
 */
export function PilesScene({
  keys,
  fn,
  m,
  testId = "piles-scene",
}: {
  keys: string[];
  fn: HashName;
  m: number;
  testId?: string;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cap = narrow ? 0.1 : 2;
  const piles = useMemo(() => distribute(keys, fn, m), [keys, fn, m]);
  const { max, used } = spread(piles);
  const tOf = (k: number) => (k - (m - 1) / 2) * SP + cap / 2;
  const tL = tOf(0) - SP / 2 - cap;
  const tR = tOf(m - 1) + SP / 2 + 0.05;
  const even = keys.length / m;
  const top = Math.max(12, max) * BH;

  const cam: Camera = useMemo(
    () =>
      fitCamera(
        {
          minX: P(tL, EDGE).x,
          maxX: P(tR, -EDGE).x,
          minY: P(0, -CD / 2, top).y,
          maxY: P(0, EDGE, -SLAB_H).y,
        },
        size.width || 800,
        size.height || 520,
        narrow
          ? { top: 78, right: 8, bottom: 76, left: 8 }
          : { top: 84, right: 24, bottom: 76, left: 24 },
        80,
      ),
    [size.width, size.height, tL, tR, top, narrow],
  );
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });
  const tallest = piles.findIndex((p) => p.length === max);
  const cap0 = P(tL + 0.18, EDGE, -SLAB_H / 2);
  const l0 = P(tOf(0) - SP / 2, CD / 2, even * BH);
  const l1 = P(tR, CD / 2, even * BH);
  const tip = toS(P(tOf(tallest), 0, max * BH));

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-fn={fn}
      data-piles={piles.map((p) => p.length).join(",")}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`${keys.length} λέξεις σε ${m} κάδους με hash «${HASHES[fn].name}». Πλήθος ανά κάδο: ${piles.map((p) => p.length).join(", ")}.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              <Block t0={tL} t1={tR} d0={-EDGE} d1={EDGE} h={SLAB_H} z0={-SLAB_H} tone={T_SLAB} />
              {!narrow && (
                <text
                  x={cap0.x}
                  y={cap0.y}
                  dominantBaseline="central"
                  fontSize={0.27}
                  fontWeight={700}
                  letterSpacing={0.04}
                  fill={ON_SLAB}
                >
                  ΚΑΔΟΙ
                </text>
              )}
              {piles.map((p, k) => {
                const n = P(tOf(k), EDGE, -SLAB_H / 2);
                return (
                  <g key={k} data-testid={`pile-${k}`}>
                    {p.map((w, i) => {
                      const role: CubeRole = i + 1 > even * 1.5 ? "over" : "read";
                      const f = P(tOf(k), CD / 2, (i + 0.5) * BH);
                      return (
                        <g key={`${fn}-${w}`} className="iso-enter">
                          <Block
                            t0={tOf(k) - CW / 2}
                            t1={tOf(k) + CW / 2}
                            d0={-CD / 2}
                            d1={CD / 2}
                            h={BH}
                            z0={i * BH}
                            tone={TONES[role]}
                          />
                          <text
                            x={f.x}
                            y={f.y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={w.length > 5 ? 1.8 / w.length : 0.38}
                            fontWeight={600}
                            fill={DARK.includes(role) ? "#ffffff" : "#2b2416"}
                            style={{ fontFamily: "var(--font-mono)" }}
                          >
                            {w}
                          </text>
                        </g>
                      );
                    })}
                    <text
                      x={n.x}
                      y={n.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.36}
                      fontWeight={600}
                      fill={ON_SLAB}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {k}
                    </text>
                  </g>
                );
              })}
              <line
                x1={l0.x}
                y1={l0.y}
                x2={l1.x}
                y2={l1.y}
                stroke="var(--viz-done)"
                strokeWidth={2.4}
                strokeDasharray="7 5"
                vectorEffect="non-scaling-stroke"
                data-testid="even-level"
              />
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <StageLabel
              x={tip.x}
              y={tip.y}
              side="up"
              leader={14}
              tone={max > even * 1.5 ? "danger" : "done"}
              className="text-[12.5px] font-semibold"
              testId="max-chip"
            >
              {max} λέξεις
            </StageLabel>
            {!narrow && (
              <StageLabel
                x={toS(l0).x}
                y={toS(l0).y}
                side="left"
                leader={10}
                tone="done"
                className="text-[12px] font-semibold"
                testId="even-chip"
              >
                ιδανικά {even.toLocaleString("el-GR", { maximumFractionDigits: 1 })}
              </StageLabel>
            )}
            <span className="sr-only">{used} κάδοι σε χρήση</span>
          </div>
        </>
      )}
    </div>
  );
}

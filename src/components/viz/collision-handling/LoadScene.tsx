"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import type { LoadProfile } from "@/lib/algorithms/collision-handling/collisions";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const SP = 0.42;
const CW = 0.35;
const CD = 0.6;
const SLAB_H = 0.46;
const EDGE = CD / 2 + 0.16;
/** height of the tallest possible search */
const TOP = 4.6;
const FRONT = 4.3;

/**
 * LoadScene: one column per bucket, as tall as an unsuccessful search that
 * starts there. Probing behind, chains in front, same keys and same scale.
 */
export function LoadScene({
  profile,
  testId = "load-scene",
}: {
  profile: LoadProfile;
  testId?: string;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cap = narrow ? 0.1 : 2.1;
  const m = profile.probe.length;
  const unit = TOP / m;
  const tOf = (k: number) => (k - (m - 1) / 2) * SP + cap / 2;
  const tL = tOf(0) - SP / 2 - cap;
  const tR = tOf(m - 1) + SP / 2 + 0.05;
  const R = (row: number, t: number, d: number, z = 0) => P(t + (SHEAR * row) / KT, row + d, z);

  const cam: Camera = useMemo(
    () =>
      fitCamera(
        {
          minX: P(tL, EDGE).x,
          maxX: P(tR, -EDGE).x,
          minY: P(0, -CD / 2, TOP).y,
          maxY: P(0, FRONT + EDGE, -SLAB_H).y,
        },
        size.width || 800,
        size.height || 520,
        narrow
          ? { top: 78, right: 8, bottom: 80, left: 8 }
          : { top: 84, right: 24, bottom: 76, left: 24 },
        80,
      ),
    [size.width, size.height, tL, tR, narrow],
  );
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const row = (d: number, caption: string, values: number[], roleOf: (k: number) => CubeRole) => {
    const off = (SHEAR * d) / KT;
    const c = R(d, tL + 0.18, EDGE, -SLAB_H / 2);
    return (
      <g>
        <Block
          t0={tL + off}
          t1={tR + off}
          d0={d - EDGE}
          d1={d + EDGE}
          h={SLAB_H}
          z0={-SLAB_H}
          tone={T_SLAB}
        />
        {!narrow && (
          <text
            x={c.x}
            y={c.y}
            dominantBaseline="central"
            fontSize={0.27}
            fontWeight={700}
            letterSpacing={0.04}
            fill={ON_SLAB}
          >
            {caption}
          </text>
        )}
        {values.map((v, k) => {
          const t = tOf(k) + off;
          const n = R(d, tOf(k), EDGE, -SLAB_H / 2);
          return (
            <g key={k}>
              {v > 0 && (
                <Block
                  t0={t - CW / 2}
                  t1={t + CW / 2}
                  d0={d - CD / 2}
                  d1={d + CD / 2}
                  h={v * unit}
                  tone={TONES[roleOf(k)]}
                />
              )}
              {k % 4 === 0 && (
                <text
                  x={n.x}
                  y={n.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={narrow ? 0.34 : 0.28}
                  fill={ON_SLAB}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {k}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  const pMax = Math.max(...profile.probe);
  const cMax = Math.max(...profile.chain);
  const pAt = profile.probe.indexOf(pMax);
  const cAt = profile.chain.indexOf(cMax);
  const pTip = toS(P(tOf(pAt), 0, pMax * unit));
  const cTip = toS(R(FRONT, tOf(cAt), 0, cMax * unit));
  const keys = profile.taken.filter(Boolean).length;

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-keys={keys}
      data-probe-max={pMax}
      data-chain-max={cMax}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`${keys} κλειδιά σε ${m} κάδους. Αποτυχημένη αναζήτηση: έως ${pMax} ματιές με probing, έως ${cMax} κόμβοι με αλυσίδες.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {row(0, "PROBING", profile.probe, (k) =>
                k === pAt ? "over" : profile.taken[k] ? "read" : "plain",
              )}
              {row(FRONT, "ΑΛΥΣΙΔΕΣ", profile.chain, (k) => (k === cAt ? "over" : "read"))}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <StageLabel
              x={pTip.x}
              y={pTip.y}
              side="up"
              leader={14}
              shift={pTip.x < 60 ? 40 : pTip.x > size.width - 60 ? -40 : 0}
              tone="danger"
              className="text-[12.5px] font-semibold"
              testId="probe-chip"
            >
              {pMax} ματιές
            </StageLabel>
            <StageLabel
              x={cTip.x}
              y={cTip.y}
              side="up"
              leader={14}
              shift={cTip.x < 60 ? 40 : cTip.x > size.width - 60 ? -40 : 0}
              tone="danger"
              className="text-[12.5px] font-semibold"
              testId="chain-chip"
            >
              {cMax} {cMax === 1 ? "κόμβος" : "κόμβοι"}
            </StageLabel>
          </div>
        </>
      )}
    </div>
  );
}

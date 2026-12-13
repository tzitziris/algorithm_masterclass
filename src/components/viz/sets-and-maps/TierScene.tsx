"use client";

import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { Block, P, TONES } from "@/components/viz/iso/oblique";
import { DARK, T_SLAB } from "@/components/viz/linked-lists/floor";
import type { FloorState, Tier } from "@/lib/algorithms/sets-and-maps/keyed";
import { CD, EDGE, Frame, OFF_INK, SLAB_H, T_OFF, type Chip } from "@/components/viz/iso/shelf";

const W = 1.5;
const tOf = (k: number) => k * W;
const heightOf = (t: Tier) => 1.6 + 0.13 * t.off;

/**
 * TierScene: discount tiers as a staircase. Every step is an entry of a sorted
 * map, standing at its key with its discount as height; the search drops half
 * of the remaining steps with each comparison.
 */
export function TierScene({
  tiers,
  state: s,
  testId = "tier-scene",
}: {
  tiers: Tier[];
  state: FloorState;
  testId?: string;
}) {
  const t0 = -W / 2 - 0.15;
  const t1 = tOf(tiers.length - 1) + W / 2 + 0.15;
  const top = (k: number) => P(tOf(k), 0, heightOf(tiers[k]));
  const roleOf = (k: number): CubeRole =>
    s.done && k === s.best ? "found" : k === s.mid ? "compare" : k === s.best ? "read" : "plain";
  const chips: Chip[] = [];
  if (s.mid !== undefined) {
    const ok = tiers[s.mid].from <= s.q;
    chips.push({
      id: "cmp-chip",
      p: top(s.mid),
      text: `${tiers[s.mid].from} ${ok ? "≤" : ">"} ${s.q}`,
      tone: ok ? "done" : "danger",
    });
  } else if (s.done)
    chips.push(
      s.best < 0
        ? { id: "floor-chip", p: top(0), text: `floor(${s.q}) = null`, tone: "danger" }
        : {
            id: "floor-chip",
            p: top(s.best),
            text: `floor(${s.q}) = ${tiers[s.best].from}`,
            tone: "done",
          },
    );
  return (
    <Frame
      testId={testId}
      data={{ "data-best": s.best < 0 ? "" : String(tiers[s.best].from), "data-q": String(s.q) }}
      label={`Κλίμακα εκπτώσεων: ${tiers.map((t) => `από ${t.from} τεμάχια ${t.off}%`).join(", ")}. Αναζήτηση για ${s.q}.`}
      chips={chips}
      bounds={() => ({
        minX: P(t0, EDGE).x,
        maxX: P(t1, -EDGE).x,
        minY: P(0, -CD / 2, heightOf(tiers[tiers.length - 1]) + 0.2).y,
        maxY: P(0, EDGE, -SLAB_H).y,
      })}
    >
      {() => (
        <>
          <Block t0={t0} t1={t1} d0={-EDGE} d1={EDGE} h={SLAB_H} z0={-SLAB_H} tone={T_SLAB} />
          {tiers.map((t, k) => {
            const role = roleOf(k);
            const h = heightOf(t);
            const key = P(tOf(k), CD / 2, 0.36);
            const val = P(tOf(k), CD / 2, h - 0.42);
            const live = s.done
              ? k === s.best
              : (k >= s.lo && k <= s.hi) || k === s.mid || k === s.best;
            const fill = !live ? OFF_INK : DARK.includes(role) ? "#ffffff" : "#2b2416";
            return (
              <g key={t.from} data-testid={`tier-${t.from}`} data-role={role} data-live={live}>
                <Block
                  t0={tOf(k) - W / 2}
                  t1={tOf(k) + W / 2}
                  d0={-CD / 2}
                  d1={CD / 2}
                  h={h}
                  tone={live ? TONES[role] : T_OFF}
                  hatch={live && role === "plain"}
                />
                <text
                  x={val.x}
                  y={val.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.56}
                  fontWeight={700}
                  fill={fill}
                >
                  {t.off}%
                </text>
                <text
                  x={key.x}
                  y={key.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.36}
                  fontWeight={600}
                  fill={fill}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  από {t.from}
                </text>
              </g>
            );
          })}
        </>
      )}
    </Frame>
  );
}

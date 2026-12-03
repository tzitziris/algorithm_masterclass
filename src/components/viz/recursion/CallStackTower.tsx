"use client";

import { useMemo } from "react";
import { IsoBlock, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import {
  CAPACITY,
  frameLabel,
  type Frame,
  type StackState,
} from "@/lib/algorithms/recursion/calls";
import {
  boundsOf,
  boxFaces,
  faceTextMatrix,
  fitCamera,
  toScreen,
  type Box,
  type Camera,
} from "@/lib/iso/iso";

const TRAY: Box = { x: 0, y: 0, z: 0, w: 6.6, d: 4.6, h: 0.9 };
const FX = 1.0;
const FY = 1.0;
const FW = 4.6;
const FD = 2.6;
const FH = 0.56;
const PITCH = 0.64;
const frameBox = (k: number): Box => ({ x: FX, y: FY, z: TRAY.h + k * PITCH, w: FW, d: FD, h: FH });
const CAP_BOX: Box = {
  x: FX - 0.18,
  y: FY - 0.18,
  z: TRAY.h,
  w: FW + 0.36,
  d: FD + 0.36,
  h: CAPACITY * PITCH,
};

const T_TRAY: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const T_WAIT: IsoTone = {
  top: "var(--iso-cube-top)",
  left: "var(--iso-cube-left)",
  right: "var(--iso-cube-right)",
  edge: "var(--iso-edge)",
};
const T_RUN: IsoTone = {
  top: "var(--iso-hot-top)",
  left: "var(--iso-hot-left)",
  right: "var(--iso-hot-right)",
  edge: "var(--iso-edge)",
};
const T_RET: IsoTone = {
  top: "var(--iso-done-top)",
  left: "var(--iso-done-left)",
  right: "var(--iso-done-right)",
  edge: "var(--iso-edge)",
};
const T_OVER: IsoTone = {
  top: "var(--viz-swap)",
  left: "#a3263a",
  right: "#8a1f31",
  edge: "var(--iso-edge)",
};

function toneOf(f: Frame, k: number, overflow: boolean): IsoTone {
  if (overflow && k >= CAPACITY) return T_OVER;
  return f.status === "running" ? T_RUN : f.status === "returning" ? T_RET : T_WAIT;
}

function chipText(f: Frame): string {
  if (f.note) return f.note.includes("×") || f.note.includes("+") ? `${f.note}  ↩` : f.note;
  if (f.status === "waiting" && f.waitingFor) return `περιμένει ${f.waitingFor}`;
  if (f.status === "running") return "τρέχει";
  return "";
}

/**
 * CallStackTower: an isometric tray labelled CALL STACK with frames stacked on
 * it, a dashed column showing how many frames fit, per-frame notes (who is
 * waiting for whom, what is returned) and an overflow state.
 */
export function CallStackTower({ state, title }: { state: StackState; title?: string }) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 560;
    const narrow = w < 560;
    const top = { ...CAP_BOX, h: (CAPACITY + 1.4) * PITCH };
    return fitCamera(
      boundsOf([TRAY, top]),
      w,
      h,
      { top: 84, right: narrow ? 130 : 230, bottom: narrow ? 100 : 76, left: narrow ? 70 : 150 },
      70,
    );
  }, [size.width, size.height]);

  const overflow = !!state.overflow;
  const cap = boxFaces(CAP_BOX);
  const capTop = boxFaces({ ...CAP_BOX, z: CAP_BOX.z + CAP_BOX.h, h: 0 }).top;
  const capLabel = toScreen(cam, CAP_BOX.x, CAP_BOX.y + CAP_BOX.d, CAP_BOX.z + CAP_BOX.h);
  const topIdx = state.frames.length - 1;
  const topAnchor =
    topIdx >= 0
      ? toScreen(cam, FX + FW / 2, FY + FD / 2, frameBox(topIdx).z + FH)
      : toScreen(cam, FX + FW / 2, FY + FD / 2, TRAY.h);

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid="call-stack"
      data-depth={state.frames.length}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={describe(state)}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              <IsoBlock box={TRAY} tone={T_TRAY} rightPattern="iso-hatch" strokeWidth={1.2} />
              <text
                transform={faceTextMatrix("left", TRAY.x + 0.45, TRAY.y + TRAY.d, 0.28)}
                fontSize={0.42}
                fontWeight={700}
                letterSpacing={0.12}
                fill="var(--iso-slab-top)"
                style={{ fontFamily: "var(--font-mono)" }}
                aria-hidden
              >
                CALL STACK
              </text>
              {/* capacity column (dashed) */}
              <g
                stroke={overflow ? "var(--viz-swap)" : "var(--iso-ghost)"}
                strokeDasharray="5 4"
                fill="none"
                strokeWidth={1.4}
                style={{ vectorEffect: "non-scaling-stroke" }}
              >
                <polygon points={cap.outline} vectorEffect="non-scaling-stroke" />
                <polygon points={capTop} vectorEffect="non-scaling-stroke" />
              </g>
              {state.frames.map((f, k) => (
                <g
                  key={`${k}:${f.fn}:${f.arg}`}
                  className="iso-enter"
                  data-frame={frameLabel(f)}
                  data-status={f.status}
                >
                  <IsoBlock
                    box={frameBox(k)}
                    tone={toneOf(f, k, overflow)}
                    strokeWidth={1}
                    rightPattern={
                      f.status === "waiting" && !(overflow && k >= CAPACITY)
                        ? "iso-cube-hatch"
                        : undefined
                    }
                  />
                  <text
                    transform={faceTextMatrix("left", FX + 0.22, FY + FD, frameBox(k).z + 0.14)}
                    fontSize={0.33}
                    fontWeight={700}
                    fill="var(--iso-slab-left)"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {frameLabel(f)}
                  </text>
                </g>
              ))}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {title && (
              <StageLabel
                x={toScreen(cam, TRAY.x, TRAY.y + TRAY.d * 0.5, 0).x}
                y={toScreen(cam, TRAY.x, TRAY.y + TRAY.d * 0.5, 0).y}
                side="left"
                leader={18}
                tone="muted"
              >
                {title}
              </StageLabel>
            )}
            <StageLabel
              x={capLabel.x}
              y={capLabel.y}
              side="left"
              leader={22}
              tone={overflow ? "danger" : "ink"}
              testId="capacity-chip"
            >
              χώρος για {CAPACITY} frames
            </StageLabel>
            {state.frames.map((f, k) => {
              const t = chipText(f);
              if (!t) return null;
              const p = toScreen(cam, FX + FW, FY + FD / 2, frameBox(k).z + FH / 2);
              const tone =
                overflow && k >= CAPACITY
                  ? "danger"
                  : f.status === "running"
                    ? "hot"
                    : f.status === "returning"
                      ? "accent"
                      : "muted";
              return (
                <StageLabel
                  key={`c${k}`}
                  x={p.x}
                  y={p.y}
                  side="right"
                  leader={20}
                  tone={tone}
                  className="font-mono text-[12.5px]"
                  testId={`frame-chip-${k}`}
                >
                  {t}
                </StageLabel>
              );
            })}
            {overflow && (
              <StageLabel
                x={topAnchor.x}
                y={topAnchor.y}
                side="up"
                leader={30}
                tone="danger"
                className="font-mono"
                testId="overflow-chip"
              >
                StackOverflowError
              </StageLabel>
            )}
            {state.result !== undefined && (
              <StageLabel
                x={topAnchor.x}
                y={topAnchor.y}
                side="up"
                leader={36}
                tone="accent"
                className="font-mono text-[14px]"
                testId="result-chip"
              >
                {state.frames[0] ? frameLabel(state.frames[0]) : "αποτέλεσμα"} = {state.result}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function describe(s: StackState): string {
  if (s.frames.length === 0) return "Η στοίβα κλήσεων είναι άδεια.";
  return `Στοίβα κλήσεων με ${s.frames.length} frames, από κάτω προς τα πάνω: ${s.frames.map(frameLabel).join(", ")}.${s.overflow ? " Υπερχείλιση στοίβας." : ""}`;
}

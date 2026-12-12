import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Side = "right" | "left" | "up" | "down";

interface Props {
  /** Anchor point in stage pixels (where the leader line starts). */
  x: number;
  y: number;
  side?: Side;
  /** Leader length in pixels. */
  leader?: number;
  tone?: "ink" | "accent" | "muted" | "hot" | "danger" | "pointer" | "compare" | "done";
  dim?: boolean;
  /** Horizontal offset (px) of an up/down chip relative to its leader. */
  shift?: number;
  children: ReactNode;
  className?: string;
  testId?: string;
}

const TONE: Record<NonNullable<Props["tone"]>, string> = {
  ink: "bg-[var(--chip-bg)] text-[var(--chip-text)]",
  accent: "bg-accent text-white dark:text-[#0f1114]",
  muted: "bg-surface text-text-2 ring-1 ring-border",
  hot: "bg-[var(--iso-hot-top)] text-[#3a2a00]",
  danger: "bg-[var(--viz-swap)] text-white",
  pointer: "bg-[var(--viz-pointer)] text-white dark:text-[#0f1114]",
  compare: "bg-[var(--viz-compare)] text-[#2b1a00]",
  done: "bg-[#1f7a3c] text-white",
};

/**
 * DiagramLabel: an HTML chip floating over an SVG stage, attached to a point
 * by a leader line with a dot. HTML keeps text crisp and constant-size at any
 * zoom; position transitions match the camera (`.iso-follow`).
 */
export function StageLabel({
  x,
  y,
  side = "right",
  leader = 26,
  tone = "ink",
  dim,
  shift = 0,
  children,
  className,
  testId,
}: Props) {
  const horizontal = side === "left" || side === "right";
  const sign = side === "right" || side === "down" ? 1 : -1;
  return (
    <div
      className={cn(
        "iso-follow pointer-events-none absolute top-0 left-0",
        dim ? "opacity-30" : "opacity-100",
      )}
      style={{ transform: `translate(${x}px, ${y}px)` }}
      data-testid={testId}
    >
      {/* dot at the anchor */}
      <span className="absolute -top-[3.5px] -left-[3.5px] h-[7px] w-[7px] rounded-full bg-[var(--chip-bg)] ring-2 ring-[var(--stage-bg)]" />
      {/* leader */}
      <span
        className="absolute bg-[var(--chip-bg)]"
        style={
          horizontal
            ? { top: -0.75, height: 1.5, width: leader, left: sign > 0 ? 0 : -leader }
            : { left: -0.75, width: 1.5, height: leader, top: sign > 0 ? 0 : -leader }
        }
      />
      <span
        className={cn(
          "absolute rounded-md px-2.5 py-1 text-[13px] leading-tight font-medium whitespace-nowrap shadow-sm",
          TONE[tone],
          className,
        )}
        style={
          horizontal
            ? {
                top: 0,
                left: sign > 0 ? leader : undefined,
                right: sign < 0 ? leader : undefined,
                transform: "translateY(-50%)",
              }
            : {
                left: 0,
                top: sign > 0 ? leader : undefined,
                bottom: sign < 0 ? leader : undefined,
                transform: `translateX(calc(-50% + ${shift}px))`,
              }
        }
      >
        {children}
      </span>
    </div>
  );
}

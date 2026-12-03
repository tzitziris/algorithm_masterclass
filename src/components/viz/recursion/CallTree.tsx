"use client";

import { useMemo } from "react";
import { useElementSize } from "@/hooks/useElementSize";
import { layoutTree, type CallNode, type StackState } from "@/lib/algorithms/recursion/calls";
import { cn } from "@/lib/utils";

interface Props {
  state: StackState;
  /** the complete tree (final trace step), so positions never jump */
  full: CallNode[];
}

/**
 * CallTree: the tree of recursive calls. Nodes not called yet are ghosts,
 * the path from the root to the running call (= the call stack) is hot,
 * finished calls show their value, and calls that recompute an already
 * known subproblem are marked with a dashed ring.
 */
export function CallTree({ state, full }: Props) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const tree = state.tree;
  const xs = useMemo(() => layoutTree(full), [full]);
  const maxX = Math.max(1, ...Object.values(xs));
  const maxDepth = Math.max(1, ...full.map((n) => n.depth));

  const W = size.width || 800;
  const H = size.height || 520;
  const padX = 48;
  const padTop = 96;
  const padBottom = 84;
  const stackW = W < 640 ? 0 : 150;
  const sx = (W - 2 * padX - stackW) / maxX;
  const sy = Math.min(88, (H - padTop - padBottom) / maxDepth);
  const pos = (id: number) => ({ x: padX + xs[id] * sx, y: padTop + full[id].depth * sy });
  const NODE_W = Math.max(38, Math.min(64, sx * 0.92));
  const NODE_H = NODE_W < 50 ? 24 : 30;
  const memoHits = new Set(tree?.memoHits ?? []);

  const visited = new Set(tree?.nodes.map((n) => n.id) ?? []);
  const onPath = new Set(tree?.path ?? []);
  const running = tree?.path[tree.path.length - 1];
  // a call repeats work if an earlier call with the same k had fully finished before it started
  const knownBefore = (n: CallNode) =>
    full.some((m) => m.k === n.k && m.id < n.id && lastDescendant(full, m.id) < n.id);

  return (
    <div ref={ref} className="absolute inset-0" data-testid="call-tree">
      {size.width > 0 && (
        <>
          <svg
            width={W}
            height={H}
            className="absolute inset-0"
            role="img"
            aria-label={`Δέντρο κλήσεων: ${visited.size} από ${full.length} κλήσεις έχουν γίνει.`}
          >
            {full.map((n) =>
              n.parent === null ? null : (
                <line
                  key={`e${n.id}`}
                  x1={pos(n.parent).x}
                  y1={pos(n.parent).y + NODE_H / 2}
                  x2={pos(n.id).x}
                  y2={pos(n.id).y - NODE_H / 2}
                  stroke={
                    onPath.has(n.id)
                      ? "var(--iso-hot-left)"
                      : visited.has(n.id)
                        ? "var(--border-strong)"
                        : "var(--iso-ghost)"
                  }
                  strokeWidth={onPath.has(n.id) ? 3 : 1.5}
                  strokeDasharray={visited.has(n.id) ? undefined : "4 4"}
                  style={{ transition: "stroke 0.3s" }}
                />
              ),
            )}
            {full.map((n) => {
              const p = pos(n.id);
              const v = tree?.done[n.id];
              const isVisited = visited.has(n.id);
              const isRun = n.id === running;
              const isMemo = memoHits.has(n.id);
              const isRepeat = isVisited && !isMemo && knownBefore(n);
              const fill = !isVisited
                ? "transparent"
                : isRun
                  ? "var(--iso-hot-top)"
                  : onPath.has(n.id)
                    ? "var(--iso-hot-top)"
                    : v !== undefined
                      ? "var(--iso-done-top)"
                      : "var(--surface)";
              return (
                <g
                  key={`n${n.id}`}
                  transform={`translate(${p.x}, ${p.y})`}
                  data-node={n.id}
                  data-k={n.k}
                  data-memo={isMemo || undefined}
                  data-repeat={isRepeat || undefined}
                  data-state={
                    isRun
                      ? "running"
                      : onPath.has(n.id)
                        ? "stack"
                        : v !== undefined
                          ? "done"
                          : isVisited
                            ? "called"
                            : "pending"
                  }
                >
                  {isMemo && (
                    <rect
                      x={-NODE_W / 2 - 5}
                      y={-NODE_H / 2 - 5}
                      width={NODE_W + 10}
                      height={NODE_H + 10}
                      rx={12}
                      fill="none"
                      stroke="var(--viz-done)"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                    />
                  )}
                  {isRepeat && (
                    <rect
                      x={-NODE_W / 2 - 5}
                      y={-NODE_H / 2 - 5}
                      width={NODE_W + 10}
                      height={NODE_H + 10}
                      rx={12}
                      fill="none"
                      stroke="var(--viz-swap)"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                    />
                  )}
                  <rect
                    x={-NODE_W / 2}
                    y={-NODE_H / 2}
                    width={NODE_W}
                    height={NODE_H}
                    rx={9}
                    fill={fill}
                    stroke={isVisited ? "var(--iso-edge)" : "var(--iso-ghost)"}
                    strokeWidth={isRun ? 2.5 : 1.2}
                    strokeDasharray={isVisited ? undefined : "4 3"}
                    style={{ transition: "fill 0.3s" }}
                  />
                  <text
                    textAnchor="middle"
                    dy="0.35em"
                    fontSize={NODE_W < 50 ? 10.5 : 12.5}
                    fontWeight={700}
                    fill={isVisited ? "#1f2433" : "var(--muted)"}
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    fib({n.k})
                  </text>
                  {v !== undefined && (
                    <g transform={`translate(${NODE_W / 2 - 2}, ${-NODE_H / 2 - 2})`}>
                      <circle r={10} fill="var(--chip-bg)" />
                      <text
                        textAnchor="middle"
                        dy="0.35em"
                        fontSize={11}
                        fontWeight={700}
                        fill="var(--chip-text)"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {v}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
          {stackW > 0 && (
            <div
              className="absolute top-24 right-4 w-[132px]"
              aria-label="Στοίβα κλήσεων"
              data-testid="tree-stack"
            >
              <div className="text-muted mb-1 text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                Στοίβα
              </div>
              <ol className="flex flex-col-reverse gap-1">
                {state.frames.map((f, i) => (
                  <li
                    key={i}
                    className={cn(
                      "rounded-md border px-2 py-1 font-mono text-[12px]",
                      i === state.frames.length - 1
                        ? "border-[var(--iso-hot-left)] bg-[var(--iso-hot-top)] text-[#3a2a00]"
                        : "border-border bg-surface text-text-2",
                    )}
                  >
                    fib({f.arg})
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function lastDescendant(full: CallNode[], id: number): number {
  // preorder ids: the subtree of `id` is a contiguous id range starting at id
  let last = id;
  const inSub = new Set([id]);
  for (const n of full) {
    if (n.id > id && n.parent !== null && inSub.has(n.parent)) {
      inSub.add(n.id);
      last = n.id;
    }
  }
  return last;
}

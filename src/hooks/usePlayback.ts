"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import { initPlayback, playbackReducer, stepDelay, type PlaybackState } from "@/lib/trace/playback";

export interface Playback extends PlaybackState {
  play(): void;
  pause(): void;
  toggle(): void;
  next(): void;
  prev(): void;
  seek(i: number): void;
  restart(): void;
}

/**
 * Drives the pure playback reducer with a timer.
 * `traceKey` must change whenever a new trace is loaded (e.g. new input),
 * which rewinds to step 0.
 */
export function usePlayback(
  length: number,
  speed: number,
  traceKey: string,
  baseDelay = 1100,
): Playback {
  const [s, dispatch] = useReducer(playbackReducer, length, (n) => initPlayback(n));
  const [loadedKey, setLoadedKey] = useState(traceKey);

  // New trace -> rewind (state adjustment during render, the React-recommended pattern).
  if (loadedKey !== traceKey || s.length !== length) {
    setLoadedKey(traceKey);
    dispatch({ type: "load", length });
  }

  useEffect(() => {
    if (!s.playing) return;
    const t = window.setTimeout(() => dispatch({ type: "tick" }), stepDelay(speed, baseDelay));
    return () => window.clearTimeout(t);
  }, [s.playing, s.index, speed, baseDelay]);

  return {
    ...s,
    play: useCallback(() => dispatch({ type: "play" }), []),
    pause: useCallback(() => dispatch({ type: "pause" }), []),
    toggle: useCallback(() => dispatch({ type: "toggle" }), []),
    next: useCallback(() => dispatch({ type: "next" }), []),
    prev: useCallback(() => dispatch({ type: "prev" }), []),
    seek: useCallback((index: number) => dispatch({ type: "seek", index }), []),
    restart: useCallback(() => dispatch({ type: "restart" }), []),
  };
}

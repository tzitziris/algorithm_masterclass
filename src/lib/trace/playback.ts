/**
 * Pure playback state machine (no timers, no React) so it can be unit-tested.
 * The `usePlayback` hook drives it with a timer.
 */
export interface PlaybackState {
  index: number;
  length: number;
  playing: boolean;
}

export type PlaybackAction =
  | { type: "play" }
  | { type: "pause" }
  | { type: "toggle" }
  | { type: "next" }
  | { type: "prev" }
  | { type: "tick" }
  | { type: "seek"; index: number }
  | { type: "restart" }
  | { type: "load"; length: number; index?: number };

const clamp = (i: number, length: number) => Math.max(0, Math.min(Math.max(0, length - 1), i));

export function initPlayback(length: number, index = 0): PlaybackState {
  return { index: clamp(index, length), length, playing: false };
}

export function playbackReducer(s: PlaybackState, a: PlaybackAction): PlaybackState {
  const last = Math.max(0, s.length - 1);
  switch (a.type) {
    case "play":
      if (s.length <= 1) return s;
      // Pressing play at the end starts over (what users expect from a player).
      return { ...s, playing: true, index: s.index >= last ? 0 : s.index };
    case "pause":
      return s.playing ? { ...s, playing: false } : s;
    case "toggle":
      return playbackReducer(s, { type: s.playing ? "pause" : "play" });
    case "next":
      return { ...s, playing: false, index: clamp(s.index + 1, s.length) };
    case "prev":
      return { ...s, playing: false, index: clamp(s.index - 1, s.length) };
    case "tick": {
      if (!s.playing) return s;
      const index = clamp(s.index + 1, s.length);
      return { ...s, index, playing: index < last };
    }
    case "seek":
      return { ...s, playing: false, index: clamp(a.index, s.length) };
    case "restart":
      return { ...s, index: 0, playing: s.length > 1 };
    case "load":
      return initPlayback(a.length, a.index ?? 0);
  }
}

/** Milliseconds between automatic steps for a speed multiplier. */
export function stepDelay(speed: number, base = 1100): number {
  return Math.round(base / Math.min(4, Math.max(0.25, speed)));
}

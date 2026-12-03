"use client";

import { useCallback, useState } from "react";
import { usePlayback } from "./usePlayback";

/**
 * Playback of the micro-steps of the current lesson step. Until the learner
 * presses Run, `started` is false and lessons show the finished result.
 * `key` must change whenever the step or its input changes.
 */
export function useMicroRun(length: number, speed: number, key: string, baseDelay = 700) {
  const pb = usePlayback(length, speed, key, baseDelay);
  const [startedKey, setStartedKey] = useState<string | null>(null);
  const started = startedKey === key && length > 0;

  const toggle = useCallback(() => {
    if (length === 0) return;
    if (startedKey !== key) {
      setStartedKey(key);
      pb.restart();
    } else pb.toggle();
  }, [length, startedKey, key, pb]);

  const prev = useCallback(() => {
    if (startedKey !== key) {
      setStartedKey(key);
      pb.seek(Math.max(0, length - 2));
    } else pb.prev();
  }, [startedKey, key, pb, length]);

  const next = useCallback(() => {
    if (startedKey !== key) {
      setStartedKey(key);
      pb.seek(0);
    } else pb.next();
  }, [startedKey, key, pb]);

  return { ...pb, started, toggle, prev, next };
}

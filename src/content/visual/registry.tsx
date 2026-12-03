import type { ComponentType } from "react";
import { BigOVisual } from "./BigOVisual";
import { MemoryVisual } from "./MemoryVisual";
import { RecursionVisual } from "./RecursionVisual";

/**
 * Visual workspace of each lesson (the default "Οπτική εκμάθηση" tab).
 * Every ready lesson must register one (a unit test enforces it).
 */
export const VISUALS: Record<string, ComponentType> = {
  "big-o": BigOVisual,
  memory: MemoryVisual,
  recursion: RecursionVisual,
};

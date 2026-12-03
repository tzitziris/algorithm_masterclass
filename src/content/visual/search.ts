import { bigOSearchText } from "./big-o";
import { memorySearchText } from "./memory";

/** Plain text of each lesson's visual steps (for the offline search index). */
export const VISUAL_SEARCH: Record<string, () => { title: string; text: string }[]> = {
  "big-o": bigOSearchText,
  memory: memorySearchText,
};

import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { CONTENT_TABS, LESSON_TABS, READY_LESSONS, type ContentTab } from "@/curriculum/curriculum";
import { VISUAL_SEARCH } from "@/content/visual/search";
import { splitSections } from "./mdx-text";
import type { SearchDoc } from "./types";

export const LESSON_DIR = path.join(process.cwd(), "src", "content", "lessons");

export function lessonTabPath(id: string, tab: ContentTab): string {
  return path.join(LESSON_DIR, id, `${tab}.mdx`);
}

/** Source of one study tab of a lesson ("" if the lesson has no such tab). */
export function readLessonSource(id: string, tab: ContentTab = "theory"): string {
  const p = lessonTabPath(id, tab);
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

/**
 * Build the offline search index at build time: one doc per lesson, one per
 * visual step (anchor "step-N") and one per heading of every tab (anchor
 * "<tab>/<slug>"; see lessonHref).
 */
export function buildSearchIndex(): SearchDoc[] {
  const docs: SearchDoc[] = [];
  for (const lesson of READY_LESSONS) {
    const base = {
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      sectionTitle: lesson.section.title,
      keywords: lesson.keywords ?? [],
    };
    docs.push({ ...base, id: lesson.id, heading: "", anchor: "", text: lesson.summary });
    (VISUAL_SEARCH[lesson.id]?.() ?? []).forEach((s, i) => {
      docs.push({
        ...base,
        id: `${lesson.id}#step-${i + 1}`,
        heading: `Βήμα ${i + 1}: ${s.title}`,
        anchor: `step-${i + 1}`,
        text: s.text,
      });
    });
    for (const tab of CONTENT_TABS) {
      const tabLabel = LESSON_TABS.find((t) => t.id === tab)!.short;
      for (const sec of splitSections(readLessonSource(lesson.id, tab))) {
        if (!sec.heading) continue;
        const anchor = `${tab}/${sec.anchor}`;
        docs.push({
          ...base,
          id: `${lesson.id}#${anchor}`,
          heading: `${tabLabel} › ${sec.heading}`,
          anchor,
          text: sec.text,
        });
      }
    }
  }
  return docs;
}

import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { READY_LESSONS } from "@/curriculum/curriculum";
import { splitSections } from "./mdx-text";
import type { SearchDoc } from "./types";

export const LESSON_DIR = path.join(process.cwd(), "src", "content", "lessons");

export function readLessonSource(id: string): string {
  return readFileSync(path.join(LESSON_DIR, `${id}.mdx`), "utf8");
}

/** Build the offline search index at build time (one doc per lesson + one per heading). */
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
    for (const sec of splitSections(readLessonSource(lesson.id))) {
      if (!sec.heading) continue;
      docs.push({ ...base, id: `${lesson.id}#${sec.anchor}`, heading: sec.heading, anchor: sec.anchor, text: sec.text });
    }
  }
  return docs;
}

"use client";

import { Bookmark, X } from "lucide-react";
import Link from "next/link";
import { lessonHref } from "@/curriculum/curriculum";
import { useStudyState } from "@/hooks/useStudyState";
import { actions } from "@/lib/storage/store";

/** This lesson's bookmarks (shown in the notes tab). */
export function LessonBookmarks({ lessonId }: { lessonId: string }) {
  const marks = useStudyState().bookmarks.filter((b) => b.lessonId === lessonId);
  return (
    <section
      className="border-border bg-surface mt-6 rounded-2xl border p-4"
      aria-labelledby="bm-title"
    >
      <h2
        id="bm-title"
        className="text-text mb-2 flex items-center gap-2 text-[15px] font-semibold"
      >
        <Bookmark size={16} className="text-accent" aria-hidden /> Σελιδοδείκτες μαθήματος
      </h2>
      {marks.length === 0 ? (
        <p className="text-muted text-[13.5px]">
          Δεν υπάρχουν ακόμη. Πρόσθεσε από την κεφαλίδα του μαθήματος ή από τα περιεχόμενα της
          θεωρίας.
        </p>
      ) : (
        <ul className="grid gap-1.5">
          {marks.map((b) => (
            <li key={b.anchor} className="flex items-center gap-2 text-[14px]">
              <Link
                className="text-accent-text hover:underline"
                href={lessonHref(b.lessonId, b.anchor || undefined)}
              >
                {b.anchor ? b.label : "Το μάθημα"}
              </Link>
              <button
                onClick={() => actions.toggleBookmark(b.lessonId, b.anchor, b.label)}
                className="text-muted hover:text-text ml-auto rounded p-1"
                aria-label={`Αφαίρεση σελιδοδείκτη ${b.label}`}
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

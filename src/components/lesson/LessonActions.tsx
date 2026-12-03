"use client";

import { Bookmark, CheckCircle2, Circle, Star } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { useStudyState } from "@/hooks/useStudyState";
import { actions } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

/** Records the visit and offers favourite / bookmark toggles in the lesson header. */
export function LessonActions({ lessonId, title }: { lessonId: string; title: string }) {
  const s = useStudyState();
  useEffect(() => actions.visit(lessonId), [lessonId]);
  const fav = s.favorites.includes(lessonId);
  const marked = s.bookmarks.some((b) => b.lessonId === lessonId && b.anchor === "");
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button
        size="sm"
        variant="secondary"
        onClick={() => actions.toggleFavorite(lessonId)}
        aria-pressed={fav}
        data-testid="fav-toggle"
      >
        <Star size={14} className={cn(fav && "fill-current text-[var(--c-analogy)]")} />
        {fav ? "Στα αγαπημένα" : "Αγαπημένο"}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => actions.toggleBookmark(lessonId, "", title)}
        aria-pressed={marked}
      >
        <Bookmark size={14} className={cn(marked && "text-accent fill-current")} />
        {marked ? "Σελιδοδείκτης ✓" : "Σελιδοδείκτης"}
      </Button>
    </div>
  );
}

/** Big "mark as complete" control at the end of a lesson. */
export function CompleteToggle({ lessonId }: { lessonId: string }) {
  const done = lessonId in useStudyState().completed;
  return (
    <Button
      variant={done ? "secondary" : "primary"}
      onClick={() => actions.toggleComplete(lessonId)}
      aria-pressed={done}
      data-testid="complete-toggle"
    >
      {done ? <CheckCircle2 size={16} className="text-[var(--viz-done)]" /> : <Circle size={16} />}
      {done ? "Ολοκληρώθηκε" : "Σήμανση ως ολοκληρωμένο"}
    </Button>
  );
}

"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStudyState } from "@/hooks/useStudyState";
import type { HighlightedSample } from "@/lib/code/types";
import { CODE_LANG_LABEL, CODE_LANGS, type CodeLang } from "@/lib/storage/schema";
import { actions } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

interface Props {
  sample: HighlightedSample;
  /** Marker label of the line to highlight (visualisation sync). */
  activeLabel?: string;
  title?: string;
  /** Spotlight a range of lines (marker labels); lines outside are dimmed. */
  focus?: { from: string; to: string } | null;
  /** Max height of the scroll area (CSS length). */
  maxHeight?: string;
  /** Let the code area grow to fill a flex parent instead of using maxHeight. */
  fill?: boolean;
  /** Narrow toolbar (short language names, icon-only copy) for side panels. */
  compact?: boolean;
  className?: string;
}

const SHORT_LABEL: Record<CodeLang, string> = {
  java: "Java",
  python: "Python",
  typescript: "TS",
  pseudocode: "Pseudo",
};

/**
 * Multi-language code viewer. The selected language is a global preference
 * (Java by default) so every code block on every page follows it.
 */
export function CodeView({
  sample,
  activeLabel,
  focus,
  title,
  maxHeight,
  fill,
  compact,
  className,
}: Props) {
  const { prefs } = useStudyState();
  const langs = CODE_LANGS.filter((l) => sample[l]);
  const lang: CodeLang = sample[prefs.codeLang] ? prefs.codeLang : langs[0];
  const code = sample[lang]!;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const activeLine = activeLabel ? code.labels[activeLabel] : undefined;
  const focusFrom = focus ? code.labels[focus.from] : undefined;
  const focusTo = focus ? code.labels[focus.to] : undefined;
  /** The caller manages spotlighting (null = nothing in focus → scroll back to the top). */
  const managed = focus !== undefined;

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const lines = Array.from(root.querySelectorAll<HTMLElement>(".line"));
    lines.forEach((el) => el.classList.remove("is-active", "is-dim", "is-focus"));
    let scrollTarget: HTMLElement | null = null;
    if (focusFrom && focusTo) {
      // Extend the range over a closing brace that ends the function.
      let to = focusTo;
      while (to < lines.length && /^\s*}\s*$/.test(lines[to]?.textContent ?? "")) to++;
      lines.forEach((el, i) =>
        el.classList.add(i + 1 >= focusFrom && i + 1 <= to ? "is-focus" : "is-dim"),
      );
      scrollTarget = lines[focusFrom - 1] ?? null;
    }
    if (activeLine) {
      const el = lines[activeLine - 1];
      if (el) {
        el.classList.add("is-active");
        scrollTarget = el;
      }
    }
    if (!scrollTarget) {
      if (managed) root.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    // Keep the focused/active line visible inside the panel without scrolling the page.
    const top = scrollTarget.offsetTop;
    if (top < root.scrollTop + 24 || top > root.scrollTop + root.clientHeight - 48) {
      root.scrollTo({
        top: Math.max(0, top - (activeLine ? root.clientHeight / 3 : 12)),
        behavior: "smooth",
      });
    } else {
      // Already visible: stop a smooth scroll still running toward an earlier line.
      root.scrollTo({ top: root.scrollTop, behavior: "instant" });
    }
  }, [activeLine, focusFrom, focusTo, managed, lang, code.html]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code.raw);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div
      className={cn(
        "not-prose border-border bg-code-bg overflow-hidden rounded-xl border",
        fill && "flex min-h-0 flex-col",
        className,
      )}
    >
      <div className="border-border bg-surface flex items-center gap-1 border-b px-2 py-1.5">
        {title && (
          <span className="text-muted mr-2 truncate pl-1 text-[12.5px] font-medium">{title}</span>
        )}
        <div role="tablist" aria-label="Γλώσσα προγραμματισμού" className="flex flex-wrap gap-0.5">
          {langs.map((l) => (
            <button
              key={l}
              role="tab"
              aria-selected={l === lang}
              onClick={() => actions.setPrefs({ codeLang: l })}
              className={cn(
                "h-7 rounded-md text-[12.5px] font-medium transition-colors",
                compact ? "px-2" : "px-2.5",
                l === lang
                  ? "bg-accent-soft text-accent-text"
                  : "text-muted hover:bg-surface-2 hover:text-text",
              )}
            >
              {compact ? SHORT_LABEL[l] : CODE_LANG_LABEL[l]}
            </button>
          ))}
        </div>
        <button
          onClick={copy}
          className="text-muted hover:bg-surface-2 hover:text-text ml-auto inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12.5px]"
          aria-label="Αντιγραφή κώδικα"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {!compact && (copied ? "Αντιγράφηκε" : "Αντιγραφή")}
        </button>
      </div>
      <div
        ref={scrollRef}
        className={cn("code-block numbered relative overflow-auto", fill && "min-h-0 flex-1")}
        style={fill ? undefined : { maxHeight }}
        dangerouslySetInnerHTML={{ __html: code.html }}
      />
    </div>
  );
}

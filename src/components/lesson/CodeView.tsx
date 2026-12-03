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
  /** Max height of the scroll area (CSS length). */
  maxHeight?: string;
  className?: string;
}

/**
 * Multi-language code viewer. The selected language is a global preference
 * (Java by default) so every code block on every page follows it.
 */
export function CodeView({ sample, activeLabel, title, maxHeight, className }: Props) {
  const { prefs } = useStudyState();
  const langs = CODE_LANGS.filter((l) => sample[l]);
  const lang: CodeLang = sample[prefs.codeLang] ? prefs.codeLang : langs[0];
  const code = sample[lang]!;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const activeLine = activeLabel ? code.labels[activeLabel] : undefined;

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    root.querySelectorAll(".line.is-active").forEach((el) => el.classList.remove("is-active"));
    if (!activeLine) return;
    const el = root.querySelector<HTMLElement>(`.line[data-line="${activeLine}"]`);
    if (!el) return;
    el.classList.add("is-active");
    // Keep the active line visible inside the panel without scrolling the page.
    const top = el.offsetTop;
    if (top < root.scrollTop + 24 || top > root.scrollTop + root.clientHeight - 48) {
      root.scrollTo({ top: Math.max(0, top - root.clientHeight / 3), behavior: "smooth" });
    }
  }, [activeLine, lang, code.html]);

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
    <div className={cn("not-prose overflow-hidden rounded-xl border border-border bg-code-bg", className)}>
      <div className="flex items-center gap-1 border-b border-border bg-surface px-2 py-1.5">
        {title && <span className="mr-2 truncate pl-1 text-[12.5px] font-medium text-muted">{title}</span>}
        <div role="tablist" aria-label="Γλώσσα προγραμματισμού" className="flex flex-wrap gap-0.5">
          {langs.map((l) => (
            <button
              key={l}
              role="tab"
              aria-selected={l === lang}
              onClick={() => actions.setPrefs({ codeLang: l })}
              className={cn(
                "h-7 rounded-md px-2.5 text-[12.5px] font-medium transition-colors",
                l === lang ? "bg-accent-soft text-accent-text" : "text-muted hover:bg-surface-2 hover:text-text",
              )}
            >
              {CODE_LANG_LABEL[l]}
            </button>
          ))}
        </div>
        <button
          onClick={copy}
          className="ml-auto inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12.5px] text-muted hover:bg-surface-2 hover:text-text"
          aria-label="Αντιγραφή κώδικα"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Αντιγράφηκε" : "Αντιγραφή"}
        </button>
      </div>
      <div
        ref={scrollRef}
        className="code-block numbered relative overflow-auto"
        style={{ maxHeight }}
        dangerouslySetInnerHTML={{ __html: code.html }}
      />
    </div>
  );
}

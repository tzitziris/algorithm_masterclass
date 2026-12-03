"use client";

import {
  Keyboard,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button, Kbd } from "@/components/ui/Button";
import { getNeighbors, lessonHref } from "@/curriculum/curriculum";
import { useStudyState } from "@/hooks/useStudyState";
import type { ThemePref } from "@/lib/storage/schema";
import { actions, getState } from "@/lib/storage/store";
import { cn } from "@/lib/utils";
import { SearchDialog } from "./SearchDialog";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { currentLessonId, Sidebar } from "./Sidebar";
import { ThemeSync } from "./ThemeSync";

const NEXT_THEME: Record<ThemePref, ThemePref> = { system: "light", light: "dark", dark: "system" };
const THEME_LABEL: Record<ThemePref, string> = {
  system: "Θέμα: σύστημα",
  light: "Θέμα: φωτεινό",
  dark: "Θέμα: σκοτεινό",
};

function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden className="text-accent">
      <rect x="2" y="14" width="4" height="8" rx="1.2" fill="currentColor" opacity="0.45" />
      <rect x="8" y="9" width="4" height="13" rx="1.2" fill="currentColor" opacity="0.7" />
      <rect x="14" y="4" width="4" height="18" rx="1.2" fill="currentColor" />
      <circle cx="21" cy="3.5" r="2" fill="var(--viz-done)" />
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const { theme, sidebarCollapsed } = useStudyState().prefs;
  const pathname = usePathname();
  const router = useRouter();

  // Global keyboard shortcuts.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      const typing = t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "/") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "?") {
        setHelpOpen(true);
      } else if (e.key === "\\") {
        actions.setPrefs({ sidebarCollapsed: !getState().prefs.sidebarCollapsed });
      } else if (e.key === "[" || e.key === "]") {
        const id = currentLessonId(window.location.pathname);
        if (!id) return;
        const { prev, next } = getNeighbors(id);
        const target = e.key === "[" ? prev : next;
        if (target) router.push(lessonHref(target.id));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const ThemeIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  return (
    <>
      <ThemeSync />
      <a
        href="#main"
        className="focus:bg-surface sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-2"
      >
        Μετάβαση στο περιεχόμενο
      </a>
      <header className="border-border bg-bg/85 sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-3 backdrop-blur-md sm:px-4">
        <Button
          size="icon"
          variant="ghost"
          className="lg:hidden"
          onClick={() => setNavOpen(true)}
          aria-label="Άνοιγμα ύλης"
        >
          <Menu size={19} />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="max-lg:hidden"
          onClick={() => actions.setPrefs({ sidebarCollapsed: !sidebarCollapsed })}
          aria-label={sidebarCollapsed ? "Εμφάνιση ύλης" : "Απόκρυψη ύλης"}
          aria-pressed={!sidebarCollapsed}
          title={sidebarCollapsed ? "Εμφάνιση ύλης (\\)" : "Απόκρυψη ύλης (\\)"}
          data-testid="sidebar-toggle"
        >
          {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </Button>
        <Link
          href="/"
          className="text-text flex items-center gap-2 rounded-md px-1 font-semibold tracking-tight"
        >
          <Logo />
          <span className="text-[15px] whitespace-nowrap max-[420px]:hidden">
            Algorithm Masterclass
          </span>
        </Link>
        <button
          onClick={() => setSearchOpen(true)}
          className="border-border bg-surface text-muted hover:border-border-strong ml-auto flex h-9 w-full max-w-[340px] items-center gap-2 rounded-lg border px-3 text-[13.5px] transition-colors sm:ml-6 lg:ml-10"
          aria-label="Αναζήτηση"
          data-testid="search-button"
        >
          <Search size={15} aria-hidden />
          <span className="hidden truncate sm:inline">Αναζήτηση…</span>
          <span className="ml-auto hidden gap-1 sm:flex">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
        <div className="ml-auto flex items-center gap-0.5">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setHelpOpen(true)}
            aria-label="Συντομεύσεις πληκτρολογίου"
            title="Συντομεύσεις (?)"
            className="max-sm:hidden"
          >
            <Keyboard size={18} />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => actions.setPrefs({ theme: NEXT_THEME[theme] })}
            aria-label={THEME_LABEL[theme]}
            title={THEME_LABEL[theme]}
            data-testid="theme-toggle"
          >
            <ThemeIcon size={18} />
          </Button>
          <Link
            href="/me/"
            className={cn(
              "text-text-2 hover:bg-surface-2 hover:text-text inline-flex h-9 w-9 items-center justify-center rounded-lg",
              pathname.startsWith("/me") && "bg-surface-2 text-text",
            )}
            aria-label="Η μελέτη μου: πρόοδος, σημειώσεις, ρυθμίσεις"
            title="Η μελέτη μου"
          >
            <UserRound size={18} />
          </Link>
        </div>
      </header>

      <div className="flex w-full">
        <aside
          className={cn(
            "border-border sticky top-14 hidden h-[calc(100dvh-56px)] w-[256px] shrink-0 border-r",
            !sidebarCollapsed && "lg:block",
          )}
          data-testid="sidebar"
        >
          <Sidebar />
        </aside>

        {navOpen && (
          <div
            className="fixed inset-0 z-40 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Ύλη"
          >
            <div className="absolute inset-0 bg-black/40" onClick={() => setNavOpen(false)} />
            <div className="bg-bg absolute inset-y-0 left-0 flex w-[min(320px,88vw)] flex-col shadow-xl">
              <div className="border-border flex h-14 items-center justify-between border-b px-3">
                <span className="font-semibold">Ύλη</span>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setNavOpen(false)}
                  aria-label="Κλείσιμο ύλης"
                >
                  <X size={18} />
                </Button>
              </div>
              <div className="min-h-0 flex-1">
                <Sidebar onNavigate={() => setNavOpen(false)} />
              </div>
            </div>
          </div>
        )}

        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}

"use client";

import { useEffect } from "react";
import { useStudyState } from "@/hooks/useStudyState";
import { getState } from "@/lib/storage/store";

/** Keeps <html class="dark"> in sync with the preference and, for "system", the OS. */
export function ThemeSync() {
  const { theme: hookTheme } = useStudyState().prefs;
  useEffect(() => {
    // Read the live store value: during the hydration pass the hook still returns
    // the server default, which would briefly override the user's choice.
    const theme = getState().prefs.theme;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      document.documentElement.classList.toggle("dark", dark);
    };
    apply();
    if (theme !== "system") return;
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [hookTheme]);
  return null;
}

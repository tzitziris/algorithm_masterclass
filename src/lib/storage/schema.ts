/**
 * Persisted study state. Pure functions only (no DOM access) so they are unit-testable.
 * Bump STATE_VERSION and add a migration in `migrate` when the shape changes.
 */
export const STATE_VERSION = 1;
export const STORAGE_KEY = "algo-masterclass:v1";

export type ThemePref = "system" | "light" | "dark";
export type CodeLang = "java" | "python" | "typescript" | "pseudocode";
export const CODE_LANGS: CodeLang[] = ["java", "python", "typescript", "pseudocode"];
export const CODE_LANG_LABEL: Record<CodeLang, string> = {
  java: "Java",
  python: "Python",
  typescript: "TypeScript",
  pseudocode: "Pseudocode",
};

export interface Bookmark {
  lessonId: string;
  /** Section anchor inside the lesson, or "" for the lesson itself. */
  anchor: string;
  label: string;
  createdAt: number;
}

export interface Prefs {
  theme: ThemePref;
  codeLang: CodeLang;
  /** Playback speed multiplier (0.25 – 4). */
  speed: number;
  /** Desktop curriculum sidebar collapsed (more room for the visualization stage). */
  sidebarCollapsed: boolean;
}

export interface StudyState {
  version: number;
  /** lessonId -> completion timestamp (ms). */
  completed: Record<string, number>;
  /** lessonId -> last visit timestamp (ms). */
  visited: Record<string, number>;
  lastLesson: string | null;
  /** lessonId -> last walkthrough step (0-based). */
  lastStep: Record<string, number>;
  favorites: string[];
  bookmarks: Bookmark[];
  /** lessonId -> personal note (plain text / light markdown). */
  notes: Record<string, string>;
  /** "lessonId/quizId" -> chosen option index. */
  answers: Record<string, number>;
  prefs: Prefs;
}

export const DEFAULT_PREFS: Prefs = {
  theme: "system",
  codeLang: "java",
  speed: 1,
  sidebarCollapsed: false,
};

export function defaultState(): StudyState {
  return {
    version: STATE_VERSION,
    completed: {},
    visited: {},
    lastLesson: null,
    lastStep: {},
    favorites: [],
    bookmarks: [],
    notes: {},
    answers: {},
    prefs: { ...DEFAULT_PREFS },
  };
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function numRecord(v: unknown): Record<string, number> {
  if (!isObj(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, x] of Object.entries(v))
    if (typeof x === "number" && Number.isFinite(x)) out[k] = x;
  return out;
}

function strRecord(v: unknown): Record<string, string> {
  if (!isObj(v)) return {};
  const out: Record<string, string> = {};
  for (const [k, x] of Object.entries(v)) if (typeof x === "string") out[k] = x;
  return out;
}

export function clampSpeed(s: unknown): number {
  const n = typeof s === "number" && Number.isFinite(s) ? s : 1;
  return Math.min(4, Math.max(0.25, n));
}

/**
 * Turn arbitrary (possibly corrupt or hand-edited) JSON into a valid StudyState.
 * Unknown fields are dropped; invalid fields fall back to defaults.
 */
export function sanitize(raw: unknown): StudyState {
  const d = defaultState();
  if (!isObj(raw)) return d;
  const prefs = isObj(raw.prefs) ? raw.prefs : {};
  const theme = prefs.theme === "light" || prefs.theme === "dark" ? prefs.theme : "system";
  const codeLang = (CODE_LANGS as unknown[]).includes(prefs.codeLang)
    ? (prefs.codeLang as CodeLang)
    : "java";
  const bookmarks = Array.isArray(raw.bookmarks)
    ? raw.bookmarks
        .filter(isObj)
        .filter((b) => typeof b.lessonId === "string")
        .map((b) => ({
          lessonId: b.lessonId as string,
          anchor: typeof b.anchor === "string" ? b.anchor : "",
          label: typeof b.label === "string" ? b.label : "",
          createdAt: typeof b.createdAt === "number" ? b.createdAt : 0,
        }))
    : [];
  return {
    version: STATE_VERSION,
    completed: numRecord(raw.completed),
    visited: numRecord(raw.visited),
    lastLesson: typeof raw.lastLesson === "string" ? raw.lastLesson : null,
    lastStep: numRecord(raw.lastStep),
    favorites: Array.isArray(raw.favorites)
      ? [...new Set(raw.favorites.filter((x): x is string => typeof x === "string"))]
      : [],
    bookmarks,
    notes: strRecord(raw.notes),
    answers: numRecord(raw.answers),
    prefs: {
      theme,
      codeLang,
      speed: clampSpeed(prefs.speed),
      sidebarCollapsed: prefs.sidebarCollapsed === true,
    },
  };
}

export interface ExportFile {
  app: "algorithm-masterclass";
  exportedAt: string;
  state: StudyState;
}

export function toExport(state: StudyState, now = new Date()): ExportFile {
  return { app: "algorithm-masterclass", exportedAt: now.toISOString(), state };
}

export type ImportResult = { ok: true; state: StudyState } | { ok: false; error: string };

/** Parse an exported JSON file. Rejects files from other apps or newer schema versions. */
export function parseImport(text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "Το αρχείο δεν είναι έγκυρο JSON." };
  }
  if (!isObj(data) || data.app !== "algorithm-masterclass" || !isObj(data.state)) {
    return { ok: false, error: "Το αρχείο δεν είναι export προόδου αυτής της εφαρμογής." };
  }
  const v = data.state.version;
  if (typeof v === "number" && v > STATE_VERSION) {
    return { ok: false, error: "Το αρχείο προέρχεται από νεότερη έκδοση της εφαρμογής." };
  }
  return { ok: true, state: sanitize(data.state) };
}

export interface ProgressSummary {
  done: number;
  total: number;
  percent: number;
}

/** Progress over a set of lesson ids (only counts ids present in `lessonIds`). */
export function progressOf(state: StudyState, lessonIds: string[]): ProgressSummary {
  const total = lessonIds.length;
  const done = lessonIds.filter((id) => id in state.completed).length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

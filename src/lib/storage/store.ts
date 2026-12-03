import { defaultState, sanitize, STORAGE_KEY, type StudyState } from "./schema";

/**
 * Tiny external store over localStorage, consumed through useSyncExternalStore.
 * - Server / first hydration render uses SERVER_STATE (avoids hydration mismatch).
 * - Writes are synchronous to memory and persisted immediately.
 * - Other tabs are kept in sync through the `storage` event.
 */
type Listener = () => void;

const SERVER_STATE: StudyState = defaultState();
let state: StudyState | null = null;
const listeners = new Set<Listener>();

function read(): StudyState {
  if (typeof window === "undefined") return SERVER_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

function persist(s: StudyState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* storage full or disabled (private mode): keep in memory only */
  }
}

function emit() {
  for (const l of listeners) l();
}

export function getState(): StudyState {
  if (state === null) state = read();
  return state;
}

export function getServerState(): StudyState {
  return SERVER_STATE;
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = read();
      emit();
    }
  };
  if (listeners.size === 1 && typeof window !== "undefined")
    window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined")
      window.removeEventListener("storage", onStorage);
  };
}

/** Immutable update: `fn` receives the current state and returns the next one. */
export function update(fn: (s: StudyState) => StudyState): void {
  const next = fn(getState());
  if (next === state) return;
  state = next;
  persist(next);
  emit();
}

export function replaceState(next: StudyState): void {
  update(() => sanitize(next));
}

export function resetState(): void {
  update(() => defaultState());
}

/* ---------- convenience actions ---------- */

export const actions = {
  visit(lessonId: string) {
    update((s) => ({
      ...s,
      lastLesson: lessonId,
      visited: { ...s.visited, [lessonId]: Date.now() },
    }));
  },
  setStep(lessonId: string, step: number) {
    update((s) =>
      s.lastStep[lessonId] === step ? s : { ...s, lastStep: { ...s.lastStep, [lessonId]: step } },
    );
  },
  toggleComplete(lessonId: string) {
    update((s) => {
      const completed = { ...s.completed };
      if (lessonId in completed) delete completed[lessonId];
      else completed[lessonId] = Date.now();
      return { ...s, completed };
    });
  },
  toggleFavorite(lessonId: string) {
    update((s) => ({
      ...s,
      favorites: s.favorites.includes(lessonId)
        ? s.favorites.filter((f) => f !== lessonId)
        : [...s.favorites, lessonId],
    }));
  },
  toggleBookmark(lessonId: string, anchor: string, label: string) {
    update((s) => {
      const exists = s.bookmarks.some((b) => b.lessonId === lessonId && b.anchor === anchor);
      return {
        ...s,
        bookmarks: exists
          ? s.bookmarks.filter((b) => !(b.lessonId === lessonId && b.anchor === anchor))
          : [...s.bookmarks, { lessonId, anchor, label, createdAt: Date.now() }],
      };
    });
  },
  setNote(lessonId: string, text: string) {
    update((s) => {
      const notes = { ...s.notes };
      if (text.trim() === "") delete notes[lessonId];
      else notes[lessonId] = text;
      return { ...s, notes };
    });
  },
  answer(key: string, option: number) {
    update((s) => ({ ...s, answers: { ...s.answers, [key]: option } }));
  },
  setPrefs(patch: Partial<StudyState["prefs"]>) {
    update((s) => ({ ...s, prefs: { ...s.prefs, ...patch } }));
  },
};

/** Test helper: forget the in-memory cache so the next read hits localStorage. */
export function __resetForTests() {
  state = null;
  listeners.clear();
}

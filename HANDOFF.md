# HANDOFF.md — Συνέχεια από το τελευταίο checkpoint

_Checkpoint: 2026-12-03 · commit «Chapter 1: Big-O Notation» · branch `main`._

## Πού βρισκόμαστε
- Foundation πλήρες και ελεγμένο. Κεφάλαιο 1 (`big-o`) ολοκληρωμένο, ελεγμένο, committed.
- **Επόμενη ενέργεια: Κεφάλαιο 2 — `memory` (Memory & Pointers)**, reference: `#/memory/1` του reference site.

## Πώς ξεκινάς (νέο session, Claude Code ή Codex)
1. Διάβασε `CLAUDE.md` (κανόνες), αυτό το αρχείο, `PLAN.md`, το entry του επόμενου μαθήματος στο `COVERAGE.md`.
2. `npm install` (αν χρειάζεται) · `npm run dev -- -p 3100` (ή preview config «dev» στο `.claude/launch.json`).
3. Εξερεύνησε **μόνο** το επόμενο κεφάλαιο στο reference site με Playwright MCP:
   - `location.hash = '#/<id>/<n>'` για n = 1..N· διάβασε το δεξί panel (`document.body.innerText` από «STEP n»), κάνε screenshot για την οπτικοποίηση.
4. Υλοποίησε με το ίδιο μοτίβο με το `big-o`:
   - `src/lib/algorithms/<topic>/*.ts` — καθαρές συναρτήσεις + `trace*` με `TraceRecorder`.
   - `src/content/code/<id>.ts` — `CodeSample` (java, python, typescript, pseudocode) με markers `//@label` που ταιριάζουν στα `step.line`.
   - `src/components/viz/<topic>/X.tsx` (server wrapper: `highlightSample`) + `XClient.tsx` (`VizPlayer` + `InputBar` + view).
   - `src/content/lessons/<id>.mdx` — `<Walkthrough>` με `<Step>` + ενότητες `##` (θεωρία, λειτουργία, complexity, engineering, λάθη, interview, εξάσκηση, ανακεφαλαίωση).
   - `curriculum.ts`: άλλαξε `status` σε `"ready"`.
   - Tests: `tests/unit/<id>.test.ts` (edge cases + randomized έναντι reference + trace ↔ υλοποίηση) και, αν υπάρχει νέα αλληλεπίδραση, e2e.
5. QA: `npm run typecheck && npm run lint && npm test`, έλεγχος στον browser (desktop/mobile, light/dark, console), `npm run build && npx playwright test`.
6. Checkpoint: PROGRESS, PLAN (τικ), HANDOFF (επόμενο κεφάλαιο), COVERAGE (νέο entry), QUALITY-AUDIT (ευρήματα) → `git commit`.

## Σημαντικές τεχνικές αποφάσεις
- **Static export** (`output: "export"`, `trailingSlash: true`). Το Next 16 απαιτεί `cacheComponents`/`partialPrefetching` off.
- **MDX** μέσω `@next/mdx` (remark-gfm ως string για Turbopack). Global components στο `src/mdx-components.tsx`.
- **Shiki** μόνο server-side (build time). Ενεργή γραμμή: `.line[data-line=n].is-active` από `CodeView`.
- **Κατάσταση** σε ένα external store (`useSyncExternalStore`), server snapshot = defaults → χωρίς hydration mismatch.
- **Αναζήτηση**: route handler `force-static` που παράγει `/search-index.json` στο build.
- **shadcn/ui δεν εγκαταστάθηκε**: τα λίγα primitives (Button, native `<dialog>`) γράφτηκαν στο ίδιο στυλ χωρίς Radix — δεν υπήρχε ουσιαστικό όφελος από επιπλέον dependencies. Αν ένα κεφάλαιο χρειαστεί σύνθετο widget (π.χ. popover/combobox), προτίμησε shadcn τότε.
- **Motion** εγκατεστημένο αλλά δεν χρειάστηκε ακόμη (CSS transitions αρκούν, σέβονται reduced-motion). Χρησιμοποίησέ το για layout animations (π.χ. swaps στο sorting, κόμβοι δέντρων).

## Ανοιχτά θέματα
- Κανένα blocker. Βλ. «Γνωστά προβλήματα» στο PROGRESS.md.

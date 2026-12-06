# HANDOFF.md — Συνέχεια από το τελευταίο checkpoint

_Checkpoint: 2026-12-03 · visual-first ανασχεδιασμός · branch `main` · οι commits γίνονται από τον χρήστη._

## Πού βρισκόμαστε
- Foundation + **Lesson Workspace** (visual-first) ολοκληρωμένα και ελεγμένα.
- Κεφάλαιο 1 (`big-o`) αναβαθμίστηκε πλήρως στο νέο πρότυπο.
- Ο χρήστης **ενέκρινε** τη νέα εμπειρία (2026-12-03).
- Κεφάλαια 2 (`memory`) και 3 (`recursion`) ολοκληρώθηκαν και ελέγχθηκαν (2026-12-03).
- Κεφάλαιο 4 (`divide-and-conquer`) **ξαναγράφτηκε** (2026-12-06) γιατί η εκδοχή του Codex δεν άρεσε στον χρήστη
  (μικροσκοπικοί ομοιόμορφοι κύβοι, δέντρο σε διαγώνιες λωρίδες, στριμωγμένος «πάγκος»). Νέα αρχιτεκτονική:
  `src/lib/algorithms/divide-and-conquer/mergesort.ts` (traces) → `SplitTree` (δέντρο σε πάτωμα 45°) → `DivideWorkspace`.
- **Μάθημα για επόμενους agents**: η ποιότητα του διαγράμματος κρίνεται οπτικά. Σύγκρινε screenshot με την αναφορά:
  πρέπει η δομή (π.χ. γονιός πάνω από παιδιά) να διαβάζεται με μια ματιά, οι ρόλοι (τρέχον/συγκρίνεται/τελείωσε) να
  ξεχωρίζουν χρωματικά ΚΑΙ σχηματικά, και τα labels να μην επικαλύπτονται. Για δέντρα σε isometric, το πάτωμα 45° του
  `SplitTree` (`floor(sb, sd)`) δίνει οριζόντιες σειρές· επαναχρησιμοποίησέ το για heaps/trees.
- **Επόμενο: Κεφάλαιο 5 — `arrays` (Arrays)**, reference `#/arrays/1…N`. Το `MemoryBoard` και τα `viz/iso`
  primitives είναι διαθέσιμα για τη σκηνή συνεχόμενων κελιών.
- Για Codex: δες `CODEX.md` (έτοιμο prompt).

## Πώς ξεκινάς (νέο session, Claude Code ή Codex)
1. Διάβασε `CLAUDE.md` (κανόνες: visual-first + 12-βηματος κύκλος), αυτό το αρχείο, `PLAN.md`, `COVERAGE.md`.
2. `npm install` · `npm run dev -- -p 3100` (ή preview config «dev» στο `.claude/launch.json`).
3. Εξερεύνηση **μόνο** του επόμενου μαθήματος με Playwright MCP, viewport 1440×900:
   `location.hash = '#/<id>/<n>'` για κάθε βήμα· screenshot ανά βήμα (`screenshots/ref-<id>-<n>.png`, εκτός git)·
   κατέγραψε γεωμετρία διαγράμματος, labels, τι αλλάζει ανά βήμα, ποιο στοιχείο τονίζεται.
4. Υλοποίηση με το μοτίβο του `big-o` / `memory` (το `memory` είναι το πιο καθαρό πρότυπο: μηχανή → trace → board →
   `useMicroRun` + `RunControls` → workspace):
   - `src/lib/algorithms/<topic>/*.ts` — καθαρές συναρτήσεις + `trace*` (TraceRecorder) + καθαρό layout της σκηνής.
   - `src/components/viz/<topic>/<Scene>.tsx` — SVG σκηνή με `viz/iso` primitives, camera fit, HTML labels.
   - `src/components/viz/<topic>/<Topic>Workspace.tsx` — συνδέει `useLessonStep` + `LessonWorkspace` +
     `VisualizationStage` + `StepExplanationPanel` + `CodeView` + `LiveStatePanel` + `LessonTimeline`.
   - `src/content/visual/<id>.ts` — βήματα (default input, focus, κείμενα ως συναρτήσεις του ctx) + search text.
   - `src/content/visual/<Name>Visual.tsx` + εγγραφή σε `registry.tsx` και `search.ts`.
   - `src/content/code/<id>.ts` — κώδικας 4 γλωσσών με markers ανά συνάρτηση (`fn-begin`, `fn-end`, `fn-<line>`).
   - `src/content/lessons/<id>/{theory,playground,practice}.mdx`.
   - `curriculum.ts`: `status: "ready"`.
   - Tests: unit (διάγραμμα ↔ traces, markers σε όλες τις γλώσσες, κείμενα για κάθε input) + e2e.
5. QA: `npm run validate`, `npm run e2e`, screenshots 1440×900 & mobile, light & dark, σύγκριση με reference.
6. Checkpoint docs (PROGRESS, PLAN, HANDOFF, COVERAGE, QUALITY-AUDIT) → ενημέρωσε τον χρήστη για commit.

## Gotchas
- Μετά το `status: "ready"` σε νέο μάθημα, ο **dev server θέλει επανεκκίνηση**· αλλιώς οι καρτέλες
  (`/learn/<id>/theory/` κ.λπ.) δίνουν 404 λόγω cache του `generateStaticParams` (στο build δεν υπάρχει πρόβλημα).
- Το unit test του registry αναζητά `id:` ή `"id":` στο `registry.tsx` (το prettier αφαιρεί τα περιττά εισαγωγικά).
- Σε MDX: string attributes με εισαγωγικά → `question={'…"…"…'}`.

## Σημαντικές τεχνικές αποφάσεις
- **Static export** με ξεχωριστά routes ανά καρτέλα (`/learn/<id>/`, `/theory/`, `/playground/`, `/practice/`, `/notes/`).
- **Μία πηγή αλήθειας** για το βήμα: `useLessonStep` (store `lastStep` + `#step-N`). Μόνο η ρητή πλοήγηση γράφει το hash
  (αποφυγή race με deep links σε Strict Mode).
- **Ισομετρική σκηνή**: γεωμετρία σε world units μέσα σε `<g>` με CSS transform (camera)· labels ως HTML overlay
  με την ίδια κάμερα και ίδιο transition (σταθερό μέγεθος γραμματοσειράς σε κάθε zoom). Hatch patterns
  αντισταθμίζουν το scale. Οι κύβοι είναι `memo` ώστε σε κάθε βήμα εκτέλεσης να ξαναζωγραφίζονται μόνο όσοι αλλάζουν.
- **Θεωρία ≠ μέτρηση**: οι κύβοι προκύπτουν από `STEP_COUNTERS` (αποδεδειγμένα ίσοι με τα traces)· το g(n) εμφανίζεται
  μόνο ως ξεχωριστή στήλη/κείμενο.
- shadcn/ui δεν χρειάστηκε· Motion εγκατεστημένο αλλά οι μεταβάσεις είναι CSS (σέβονται reduced-motion).

## Ανοιχτά θέματα
- Κανένα blocker.

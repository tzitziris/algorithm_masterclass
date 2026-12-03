# Algorithm Masterclass

Προσωπική, offline, ελληνόφωνη εφαρμογή οπτικής εκμάθησης Algorithms & Data Structures.
Κάθε μάθημα ανοίγει σε έναν **διαδραστικό χώρο οπτικοποίησης**: μεγάλο διάγραμμα, επεξήγηση βήματος,
συγχρονισμένος κώδικας (Java, Python, TypeScript, pseudocode), ζωντανοί μετρητές και timeline βημάτων.
Θεωρία, εργαστήριο, εξάσκηση και σημειώσεις βρίσκονται σε ξεχωριστές καρτέλες.

## Εκκίνηση
```bash
npm install
npm run dev -- -p 3100        # http://localhost:3100
```

## Offline χρήση (static export)
```bash
npm run build && npm run serve   # http://localhost:4173
```
Ο φάκελος `out/` σερβίρεται από οποιονδήποτε απλό static server· δεν χρειάζεται δίκτυο, backend ή API keys.

## Έλεγχοι
```bash
npm run validate   # typecheck + lint + unit tests + build
npm run e2e        # build + Playwright (desktop & mobile)
```

## Δομή
- `src/app/learn/[lesson]/` — οπτική εκμάθηση (`page.tsx`) και καρτέλες (`[tab]/page.tsx`)
- `src/components/workspace/` — επαναχρησιμοποιήσιμο Lesson Workspace
- `src/components/viz/` — οπτικοποιήσεις (`iso/` ισομετρικά primitives, φάκελοι ανά θέμα)
- `src/lib/algorithms/` — καθαροί αλγόριθμοι και execution traces
- `src/content/` — βήματα οπτικής εκμάθησης, κώδικας, MDX θεωρίας/εργαστηρίου/εξάσκησης
- Οδηγίες για agents: `CLAUDE.md`, `AGENTS.md` · κατάσταση: `PROGRESS.md`, `PLAN.md`, `HANDOFF.md`

Η πρόοδος, οι σημειώσεις και οι ρυθμίσεις αποθηκεύονται μόνο τοπικά (localStorage) και εξάγονται/εισάγονται ως JSON.

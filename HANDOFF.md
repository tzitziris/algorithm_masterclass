# HANDOFF.md — Συνέχεια από το τελευταίο checkpoint

_Checkpoint: 2026-12-19 · κεφάλαιο 48 (breadth-first-search) · branch `main` · οι commits γίνονται από τον χρήστη._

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
- Κεφάλαιο 5 (`arrays`) ολοκληρώθηκε (2026-12-06): `src/lib/algorithms/arrays/array.ts` (`runOp` για read/search/
  insert/remove/append) → `ArrayShelf` (μπλοκ κελιών, κύβοι που γλιστρούν με CSS transform, γείτονας μνήμης) →
  `ArraysWorkspace` (επιλογή ανά βήμα: i / θέση / x· τα προηγούμενα βήματα τροφοδοτούν τα επόμενα με τις default επιλογές).
  Το `ArrayShelf` μπορεί να ξαναχρησιμοποιηθεί για dynamic arrays, two pointers, sliding window, prefix sums.
- Κεφάλαιο 6 (`dynamic-arrays`) ολοκληρώθηκε (2026-12-06): `src/lib/algorithms/dynamic-arrays/dynamic.ts`
  (`traceAppends`, `costProfile`) → `GrowScene` (παλιό μπλοκ μπροστά, νέο πίσω, κύβοι με κλειδί τιμή#εμφάνιση που
  γλιστρούν ανάμεσα στα μπλοκ) και `CostTerrace` (στήλες στη διαγώνιο (1, −1) = οριζόντια στην οθόνη) → `DynamicWorkspace`.
  Τα βήματα 2–7 είναι φέτες (`slice`) ενός trace· ένα unit test ελέγχει ότι μαζί το καλύπτουν ακριβώς.
- Κεφάλαιο 7 (`two-pointers`) ολοκληρώθηκε (2026-12-06): `src/lib/algorithms/two-pointers/pointers.ts`
  (`tracePairSum`, `traceReverse`, `traceDedupe`) → `PointerShelf` (κύβοι ύψους ∝ τιμή, ονομασμένοι δείκτες, chip, όριο)
  και `PairGrid` (ισομετρικό + mini) → `TwoPointersWorkspace` (`shelfOf` μετατρέπει κάθε state σε ό,τι ζωγραφίζει η σκηνή).
- Κεφάλαιο 8 (`sliding-window`) ολοκληρώθηκε (2026-12-07): `src/lib/algorithms/sliding-window/window.ts`
  (`traceFixedWindow`, `traceLongestUnique`) → `WindowShelf` (κύβοι ∝ τιμή ή χαρακτήρες, γυάλινο πλαίσιο, δείκτες, chip)
  → `SlidingWindowWorkspace` (`sceneOf`, ράβδοι αθροισμάτων `SumBars` στο πάνελ).
- **Μάθημα**: δεύτερες σειρές στοιχείων μέσα στη σκηνή (π.χ. στήλες αθροισμάτων) συγκρούονται εύκολα με δείκτες/chips
  στο isometric· προτίμησε ένα κεντρικό διάγραμμα και μικρά γραφήματα στο πάνελ.
- Κεφάλαιο 9 (`prefix-sums`) ολοκληρώθηκε (2026-12-07): `src/lib/algorithms/prefix-sums/prefix.ts`
  (`traceNaiveSum`, `traceBuild`, `traceQuery`, `traceUpdate`, `traceCountK`) → `PrefixScene` (τιμές μπροστά, σκάλα
  συνόλων πίσω με φρουρό, φέτα διαφοράς, στάθμη) → `PrefixWorkspace` (επιλογή i/j και k).
- Κεφάλαιο 10 (`maximum-subarray`) ολοκληρώθηκε (2026-12-07): `src/lib/algorithms/maximum-subarray/kadane.ts`
  (`traceKadane`, `traceRise`) → `RunScene` (γενική σκηνή: τιμές μπροστά + στήλες πίσω με φέτα/λάκκο/στάθμη) →
  `MaxSubarrayWorkspace` (`sceneOf`). Το `RunScene` είναι επαναχρησιμοποιήσιμο για κάθε «πίνακας + πίνακας dp».
- Κεφάλαιο 11 (`merge-intervals`) ολοκληρώθηκε (2026-12-07): `src/lib/algorithms/merge-intervals/intervals.ts`
  (`traceMerge`, `traceRooms`) → `TimelineScene` (Gantt στο πάτωμα 45°: `W(t, row, z)`, σανίδες = top + front polygon,
  γραμμή σάρωσης) → `IntervalsWorkspace` (`sceneOf`). Το `TimelineScene` ταιριάζει σε κάθε μάθημα με χρονικό άξονα.
- Κεφάλαιο 12 (`pattern-matching`) ολοκληρώθηκε (2026-12-07): `src/lib/algorithms/pattern-matching/matching.ts`
  (`traceNaive`, `traceRabinKarp`, `traceKmp`, `prefixTable` — κοινό `MatchState` με `attempts`) → `MatchScene`
  (κείμενο πίσω, έλκηθρο μοτίβου που γλιστρά σε ράγα, υποδοχές θέσεων αρχής, τόξο μετακίνησης/άλματος) →
  `PatternWorkspace` (+ `AttemptLadder`: μία γραμμή ανά δοκιμή, ✓/✗/γνωστό). Το `traceKmp` και το `MatchScene`
  είναι έτοιμα για το επόμενο μάθημα.
- Κεφάλαιο 13 (`kmp`) ολοκληρώθηκε (2026-12-07): `src/lib/algorithms/kmp/kmp.ts` (`traceLps`, `lpsBrute`· η
  αναζήτηση είναι το κοινό `traceKmp`) → ξανά `MatchScene` με νέες επιλογές `names` (ονόματα chips/σειρών), `slots`
  (υποδοχές αρχής) και `table` (πλακάκια τιμών στο πάτωμα κάτω από τα γράμματα· η ράγα μετακινείται μπροστά) →
  `KmpWorkspace` (+ `LpsTable` στο πάνελ). Τα έγκυρα `Callout kind`: note, tip, warn, mistake, example, analogy, interview.
- Κεφάλαιο 14 (`matrices`) ολοκληρώθηκε (2026-12-07): `src/lib/algorithms/matrices/matrix.ts` (`traceAccess`,
  `traceWalk` με μοντέλο cache, `traceNeighbours`, `traceRotate`· κοινό `GridState` με κελιά που έχουν id και θέση) →
  `GridScene` (πάτωμα 45° με `P(t, d, z)`: στήλες οριζόντια, γραμμές σε βάθος· λωρίδα μνήμης από κάτω· κύβοι με CSS
  translate για κινήσεις) → `MatricesWorkspace`. Το `GridScene` ταιριάζει σε κάθε μάθημα πλέγματος (BFS σε grid, DP πίνακες).
- **Μάθημα**: σε καθαρό isometric, μια μακριά οριζόντια σειρά δίπλα σε πλέγμα δεν χωρά καλά. Το πάτωμα 45° κρατά
  τις «οριζόντιες» έννοιες (χρόνος, μνήμη, στήλες) οριζόντιες στην οθόνη.
- Η ενότητα **Arrays & Strings ολοκληρώθηκε**.
- Κεφάλαιο 15 (`linked-lists`) ολοκληρώθηκε (2026-12-07): `src/lib/algorithms/linked-lists/list.ts` (`traceGet`,
  `traceInsertAfter`, `traceDeleteAfter`, `tracePushFront`· κόμβοι με σταθερή διεύθυνση, κάθε εγγραφή δείκτη ένα βήμα) →
  `ListScene` (πάτωμα 45° με `Block` = πάνω + μπροστινή όψη· νέος κόμβος μπροστά, διαγραμμένος πίσω· heap από κάτω) →
  `ListWorkspace` (+ `MemoryTable`). Το `ListScene` είναι η βάση για doubly linked lists, reversal, merge, LRU.
- Κεφάλαιο 16 (`doubly-linked-lists`) ολοκληρώθηκε (2026-12-08): `src/lib/algorithms/doubly-linked-lists/dlist.ts`
  (`traceWalkBack`, `traceRemove`, `tracePushBack`, `tracePopBack`, `traceInsertAfter`· `forward`/`backward`/`consistent`·
  `wrote` με `field` next/prev) → `DListScene` (κόμβοι prev | τιμή | next, βέλη next ψηλά / prev χαμηλά, head/tail chips) →
  `DListWorkspace` (+ `DMemoryTable`, `Readings` = αναγνώσεις μπροστά/πίσω). Τα κοινά κομμάτια (`P`, `Block`, `HeapSlots`,
  `HeapLabels`) είναι στο `src/components/viz/linked-lists/floor.tsx` και τα χρησιμοποιούν και οι δύο σκηνές.
  Το `DListScene` είναι η βάση για το LRU Cache· το `ListScene` για fast/slow, reversal, merge.
- Κεφάλαιο 17 (`fast-slow`) ολοκληρώθηκε (2026-12-08): `src/lib/algorithms/fast-slow/floyd.ts` (`traceMiddle`,
  `traceCycle`, `traceEntry`· `shape` = μ/λ/αρχή, `gapOf` = απόσταση fast → slow μέσα στον κύκλο· ένας γύρος = ένα βήμα
  με `slowTrail`/`fastTrail` = οι δείκτες που ακολούθησε ο καθένας) → `FSScene` (πάτωμα 45° με τα `P`/`Block` του
  `floor.tsx`· `layoutOf`: σειρά όταν τελειώνει στο null, σχήμα ρ με δαχτυλίδι δύο σειρών όταν έχει κύκλο· πλάγια τόξα
  για τις ακμές μπρος-πίσω, μπούκλα για κόμβο που δείχνει στον εαυτό του) → `FSWorkspace` (+ `Cursors`, `RoundsTable`).
  Νέοι τόνοι στο `StageLabel`: `pointer` (τιρκουάζ) και `compare` (πορτοκαλί).
- Κεφάλαιο 18 (`reversing-a-list`) ολοκληρώθηκε (2026-12-10): `src/lib/algorithms/reversing-a-list/reverse.ts`
  (`traceReverse`, `traceReverseBroken` = χωρίς next με `lost`, `traceReverseBetween` με before/after· οι κόμβοι κρατούν
  τη σειρά τους στον πίνακα `nodes` = θέση στη σκηνή) → `RevScene` (σταθερές θέσεις, δείκτες μπρος ψηλά / πίσω από
  πάνω-πίσω, πλακίδια null, chips prev/cur/next, heap από κάτω) → `RevWorkspace` (+ `Halves`). Το `spline` μεταφέρθηκε
  στο `floor.tsx`.
- Κεφάλαιο 19 (`merge-sorted-lists`) ολοκληρώθηκε (2026-12-10): `src/lib/algorithms/merge-sorted-lists/merge.ts`
  (`traceMerge` με dummy/tail, `wrote.same` = εγγραφή χωρίς αλλαγή, `col` = στήλη κάθε κόμβου στην τελική σειρά, ids
  `a0…`/`b0…` ώστε να επιτρέπονται ίσες τιμές) → `MergeScene` (τρεις λωρίδες A / αποτέλεσμα / B, κύβοι μόνο με τιμή)
  → `MergeWorkspace` (+ `MergeMemory`, `MergeStatus`).
- Κεφάλαιο 20 (`lru-cache`) ολοκληρώθηκε (2026-12-10): `src/lib/algorithms/lru-cache/lru.ts` (`traceOp`/`traceOps`
  για get/put με βήματα lookup / unlink / front / evict / create / update, `bucketOf`, `modelLRU` για tests) →
  `LRUScene` (buckets του map πίσω, λίστα με sentinels μπροστά, κόμβος εκτός λίστας ακόμη πιο μπροστά) →
  `LRUWorkspace` (+ `CacheState`).
- Η ενότητα **Linked Lists ολοκληρώθηκε**.
- Κεφάλαιο 21 (`stacks`) ολοκληρώθηκε (2026-12-10): `src/lib/algorithms/stacks/stack.ts` (`traceStack` για σενάριο
  push/pop/peek πάνω σε πίνακα που διπλασιάζεται· οι γραμμές είναι πλήρεις ετικέτες κώδικα, π.χ. `ps-push`, και το
  workspace βγάζει το εύρος της συνάρτησης από το πρόθεμα· `run.before` = η αρχική κατάσταση για ομαλό παίξιμο) →
  `StackScene` (καθαρό isometric με `IsoBlock`/`faceTextMatrix`: βάθρο, πύργος, πλαίσιο-πίνακας με θέσεις, δίσκοι
  εισόδου/εξόδου) → `StackWorkspace` (+ `StackPanel`). Το `StackScene` ταιριάζει και για Balanced Brackets και Monotonic Stack.
- Κεφάλαιο 22 (`balanced-brackets`) ολοκληρώθηκε (2026-12-12): `src/lib/algorithms/balanced-brackets/brackets.ts`
  (`traceBrackets`: στοίβα με **θέσεις**, `pairs`, `verdict` ok/wrong/none/left, γράμματα προσπερνιούνται) → `BBScene`
  (πλάγια προβολή `P(t, d, z)` με τρεις ορατές όψεις: κείμενο οριζόντια μπροστά, πύργος πίσω· οι κύβοι κρατούν τη σειρά
  τους στο DOM ώστε να γλιστρούν· γραμμές ζευγαριών ανά επίπεδο φωλιάσματος) → `BBWorkspace` (+ `BBPanel`). Η σκηνή
  «σειρά εισόδου μπροστά + στοίβα πίσω» ταιριάζει και στο monotonic stack. Νέος τόνος `done` (πράσινο) στο `StageLabel`.
- Κεφάλαιο 23 (`queues`) ολοκληρώθηκε (2026-12-12): `src/lib/algorithms/queues/queue.ts` (`traceQueue` = συνδεδεμένη
  ουρά με front/rear, `traceArrayDequeue` = πίνακας με ολισθήσεις, `arrayMoves`) → `QueueScene` (τρία ράφια· κάθε στοιχείο
  κρατά τη στήλη του· το `shift(d)` αναιρεί την κλίση ώστε οι στήλες να είναι κατακόρυφες) → `QueueWorkspace`
  (+ `QueuePanel`). Η πλάγια προβολή (`P`, `Block`, `TONES`, `ON_SLAB`) μεταφέρθηκε στο `src/components/viz/iso/oblique.tsx`
  και τη χρησιμοποιεί και το `BBScene`.
- Κεφάλαιο 24 (`circular-buffer`) ολοκληρώθηκε (2026-12-12): `src/lib/algorithms/circular-buffer/ring.ts` (`traceRing` για
  enqueue / put / dequeue, `liveCells` = (head + i) mod cap, `headTurns`/`tailTurns` = συνολικά βήματα ώστε οι δείκτες να
  γυρίζουν μόνο μπροστά) → `RingScene` (δαχτυλίδι από `Wedge` με δική του ελλειπτική προβολή `RP(r, γωνία, z)` + σειρά
  μνήμης με την πλάγια προβολή του `oblique.tsx`) → `RingWorkspace` (+ `RingPanel`).
- Κεφάλαιο 25 (`deques`) ολοκληρώθηκε (2026-12-13): `src/lib/algorithms/deques/deque.ts` (`traceDeque`, `tracePalindrome`· κάθε
  state έχει και τα στοιχεία στη ράγα με σταθερή θέση `pos` και ένα `RingState` για τον πίνακα από κάτω) → `DequeScene`
  (ράγα, αποβάθρες, δίσκοι εξόδου) και ξανά `RingScene` (το `wrapped: "back"` ζωγραφίζει το άλμα προς τα πίσω) →
  `DequeWorkspace` (+ `DequePanel`).
- Κεφάλαιο 26 (`monotonic-stack`) ολοκληρώθηκε (2026-12-13): `src/lib/algorithms/monotonic-stack/monotonic.ts`
  (`traceNextGreater` με mode value/days, `traceScan`, `countComparisons` για μεγάλα n, `nearest` = ορισμός των 4 παραλλαγών)
  → `MSScene` (στήλες, πυραμίδα στοίβας πίσω, πλακίδια απαντήσεων μπροστά, βέλη στο ύψος της στήλης) → `MSWorkspace`.
- Κεφάλαιο 27 (`monotonic-queue`) ολοκληρώθηκε (2026-12-13): `src/lib/algorithms/monotonic-queue/window.ts` (`traceWindow` για
  max/min, `traceWindowScan`, `countWindowComparisons`) → `MQScene` (υποψήφιοι στην ίδια στήλη με τις τιμές, πλαίσιο
  παραθύρου· `expired` = έφυγε από μπροστά, `popped` = νικήθηκε από πίσω) → `MQWorkspace`.
- Η ενότητα **Stacks & Queues ολοκληρώθηκε** (κεφάλαια 21–27).
- Κεφάλαιο 28 (`hash-tables`) ολοκληρώθηκε (2026-12-13): `src/lib/algorithms/hash-tables/table.ts` (`traceTable` = σειρά
  πράξεων put/get/remove με έναν χώρο ανά κάδο, `spell` = ποιες πράξεις δείχνουν το hash γράμμα γράμμα, οι μετρητές
  μηδενίζουν σε κάθε πράξη· `traceListFind`, `hash` = `String.hashCode`, `bucketOf`, `HASHES`, `distribute`, `spread`) →
  `HTScene` (κάδοι πίσω, πλάκα HASH μπροστά, `route` = ορθογώνια διαδρομή) και `PilesScene` (πύργοι λέξεων) → `HTWorkspace`.
  Η σύγκρουση μόνο ανιχνεύεται (`clash`): η λύση της είναι το επόμενο κεφάλαιο.
- Το `CodeView` σταματά πλέον μια ομαλή κύλιση που τρέχει ακόμη όταν η νέα γραμμή είναι ήδη ορατή (αφορά όλα τα μαθήματα).
- Κεφάλαιο 29 (`collision-handling`) ολοκληρώθηκε (2026-12-13): `src/lib/algorithms/collision-handling/collisions.ts`
  (`traceChain`, `traceProbe` με `naive` = λάθος διαγραφή, `TOMB`, `trail` = όλοι οι κάδοι που κοιτάχτηκαν με τη σειρά,
  `lost` = το κλειδί υπάρχει αλλά δεν βρέθηκε· `randomKeys`, `loadProfile`, `longestRun`, `meanCosts`) → `CHScene`
  (λωρίδα κλειδιού, κάδοι, αλυσίδες μπροστά ή κύβοι μέσα) και `LoadScene` (μία στήλη ανά κάδο, δύο σειρές) → `CHWorkspace`.
- Κεφάλαιο 30 (`resizing`) ολοκληρώθηκε (2026-12-13): `src/lib/algorithms/resizing/resize.ts` (`traceTable` με
  `grow: rehash | copy | never`, `traceSlowGrowth` = σταδιακή μεταφορά, `movesPerPut`, `lowBits`) → `RSScene` (ένα μπλοκ ανά
  κλειδί για όλη τη ζωή του, με CSS transform, ώστε να ταξιδεύει από πίνακα σε πίνακα· `long` = ψηλότερα μπλοκ όταν οι
  κάδοι είναι πολλοί) και `CostScene` → `RSWorkspace`. Τα κλειδιά ζωγραφίζονται με τη σειρά άφιξης, που είναι και η
  σειρά της αλυσίδας· αν αλλάξει η σειρά των στοιχείων στο DOM, χάνεται η κίνηση.
- Νέο κοινό `src/components/viz/iso/BarRows.tsx`: σειρές από λεπτές στήλες σε κοινή κλίμακα, για μετρήσεις ανά θέση. Το
  χρησιμοποιούν τα `LoadScene` (collision-handling) και `CostScene`.
- Κεφάλαιο 31 (`sets-and-maps`) ολοκληρώθηκε (2026-12-14): `src/lib/algorithms/sets-and-maps/keyed.ts` (ένας πίνακας 8 κάδων με
  `mode: set | count | pair | group` και κοινό `recorder` για όλους τους βρόχους· `traceAsk`, `traceUnique`, `traceCommon`,
  `traceCount`, `tracePair`, `traceGroup`, `traceOrders`, `traceFloor`· ο μετρητής `list` = συγκρίσεις αν ήταν λίστα) →
  `SMScene` (είσοδος μπροστά, πίνακας πίσω, `fit` = κατάσταση που κρατά σταθερή την κάμερα), `OrderScene`, `TierScene`, με
  κοινά κομμάτια στο `viz/iso/shelf.tsx` (`Frame`, `Shelf`, `Piece`, `T_OFF`, `chainGap`) → `SMWorkspace`. Η ιστορία δίνει σε κάθε
  βήμα ένα `play` (σκηνή + trace).
- Κεφάλαιο 32 (`bloom-filters`) ολοκληρώθηκε (2026-12-14): `src/lib/algorithms/bloom-filters/bloom.ts` (`bitsOf` = (hashCode + i · fnv)
  mod m, `traceFilter` για add / check / ask / remove, `filterWith`, `measuredRate`, `theoryRate`, `bestK`, `bitsFor`) →
  `BFScene` (αιτήματα, φίλτρο, βάση· το κλειδί ταξιδεύει ως τη βάση μόνο στο «ίσως») και `RateScene` (πάνω στο `BarRows`) →
  `BFWorkspace`.
- Τα ράφια με μπλοκ που ταξιδεύουν μεταφέρθηκαν στο κοινό `src/components/viz/iso/shelf.tsx`· τα χρησιμοποιούν τα κεφάλαια 31 και 32.
- Η ενότητα **Hashing ολοκληρώθηκε** (κεφάλαια 28–32).
- Κεφάλαιο 33 (`binary-trees`) ολοκληρώθηκε (2026-12-14). **Κοινά για όλη την ενότητα Trees**:
  `src/lib/algorithms/trees/tree.ts` (`Tree` με σταθερά ids, `fromSlots`, `chain`, `attach`, `levels`, `under`, `heightOf`,
  ορισμοί σχημάτων, `slotLayout` = θέσεις perfect δέντρου ώστε οι κόμβοι να μη μετακινούνται, `inorderLayout` = μία στήλη ανά
  κόμβο για οποιοδήποτε σχήμα) και `src/components/viz/trees/TreeScene.tsx` (ένα ράφι ανά βάθος· ρόλοι, τονισμένες ακμές,
  σήματα, κενές θέσεις, null, ετικέτες, κλικ σε κόμβους και θέσεις).
  Του μαθήματος: `src/lib/algorithms/binary-trees/measure.ts` (`traceBuild`, `traceWalk`, `traceMeasure`, `traceGrow`,
  `traceShapes`, `minHeight`, `perLevel`) → `BTScene` (κατάσταση → ρόλοι) → `BTWorkspace`.
- Κεφάλαιο 34 (`tree-traversals`) ολοκληρώθηκε (2026-12-14): `src/lib/algorithms/tree-traversals/walks.ts` (`orderOf` = ορισμός κάθε
  σειράς, `traceAround`, `traceDepth`, `traceLoop` με queue ή stack, `traceEval`, `traceRebuild`, `peaks`) → `TTScene` →
  `TTWorkspace`. Το κοινό `TreeScene` απέκτησε `trays` (ράφια τιμών μπροστά από το δέντρο, `aligned` = κάτω από τη στήλη του
  κόμβου), το `tree.ts` τα `Slots`, `slotParent`, `withoutSlot`, και το `BarRows` το `every` (κάθε πόσες στήλες γράφεται νούμερο).
- Κεφάλαιο 35 (`lowest-common-ancestor`) ολοκληρώθηκε (2026-12-14): `src/lib/algorithms/lowest-common-ancestor/lca.ts` (`parentsOf`,
  `ancestorsOf`, `lcaOf` = ορισμός, `traceAncestors`, `traceFirstCommon`, `traceClimb`, `traceDown`, `traceReport` απλή ή safe,
  `traceSearchTree`, `searchTree(h)` = γεμάτο δέντρο αναζήτησης 1, 2, 3…, `costs`) → `LCAScene` (μία ετικέτα ανά κόμβο, p και q με
  όνομα) → `LCAWorkspace`. Το `badgeOf` του `TreeScene` δέχεται και `{ text, quiet }` για γκρι σήμα (null).
- Κεφάλαιο 36 (`binary-search-trees`) ολοκληρώθηκε (2026-12-14): `src/lib/algorithms/binary-search-trees/bst.ts` (οι τιμές είναι τα ids·
  `inOrder`, `isSearchTree`, `pathTo`, `withValue`, `fromOrder`, `averageReads`, `shuffled`, `swapValues`, `firstWrong`, και
  `traceRule`, `traceSearch`, `traceInsert`, `traceInOrder`, `traceFloor`, `traceRange`, `traceNaive`, `traceBounds`, `traceBuild`)
  → `BSTScene` (στήλη ανά τιμή, ταξινομημένο ράφι μπροστά· το `plan` κρατά θέση για κόμβο που δεν μπήκε ακόμη) →
  `BSTWorkspace`. Το κοινό `TreeScene` απέκτησε `hole` (μία κενή θέση με κόκκινο περίγραμμα). Η εστίαση από πληκτρολόγιο σε
  κόμβους δείχνει πιο χοντρές ακμές (`[data-press]` στο `globals.css`), γιατί ένα outline μεγεθύνεται μαζί με το SVG.
- Κεφάλαιο 37 (`bst-deletion`) ολοκληρώθηκε (2026-12-14): `src/lib/algorithms/bst-deletion/deletion.ts` (`without` = ορισμός,
  `traceDelete` με επόμενη ή προηγούμενη τιμή, `traceCut`, `traceCases`, `traceRoot`, `traceMark`, `fresh`, `averageLive`,
  `deletionCosts`) → `DelScene` → `DelWorkspace`. **Εδώ το id ενός κόμβου δεν είναι πάντα η τιμή του**: με δύο παιδιά ο κόμβος
  μένει και αλλάζει το `value`, όπως στον κώδικα. Το `layoutOf` κρατά τη στήλη του αρχικού δέντρου και το ράφι του τωρινού.
- Κοινές διορθώσεις στο ίδιο κεφάλαιο: κάτω από `lg` οι καρτέλες του `LessonHeader` έχουν δική τους σειρά· το `[data-press]:focus`
  (όχι μόνο `:focus-visible`) δεν έχει outline, γιατί ο Chrome το σχεδιάζει σε SVG και μετά από κλικ.
- Κεφάλαιο 38 (`balanced-trees`) ολοκληρώθηκε (2026-12-14): `src/lib/algorithms/balanced-trees/avl.ts` (`balanceOf` = δεξιά −
  αριστερά, `rotate`, `repairs`, `avlInsert`, `avlDelete`, `avlFrom`, `sparseAVL`, `minNodes`, `redBlackFrom`, `colorsHold`,
  `sortedHeights`, και `traceBalances`, `traceRotation`, `traceWrongTurn`, `traceInsert`, `traceDelete`, `traceBuild`, `traceColors`)
  → `BalScene` → `BalWorkspace`. Κάθε κατάσταση κρατά `cols`, `depth`, `rows`: στη μέση μιας περιστροφής κάποιοι κόμβοι δεν
  κρέμονται από πουθενά και μένουν στο ράφι τους. `stale` = κόμβοι με ύψος που δεν ξαναμετρήθηκε ακόμη.
  Το κοινό `TreeScene` απέκτησε ρόλο `black` και σήμα `bad` (κόκκινο).
- Κεφάλαιο 39 (`tries`) ολοκληρώθηκε (2026-12-14): `src/lib/algorithms/tries/trie.ts` (ένας κόμβος = τα γράμματα ως εκεί, άρα το
  trie είναι δύο λίστες, `nodes` και `ends`· `trieOf`, `childrenOf`, `below`, `trieLayout`, `fold`, `prefixCosts`, και `traceInsert`,
  `traceContains`, `traceComplete`, `traceLongest`, `traceDelete`, `traceSlots`) → `TrieScene` → `TrieWorkspace`. Το κοινό `TreeScene`
  δέχεται `parents` (παιδί → γονιός, για δέντρα με πολλά παιδιά) και πολλές κενές θέσεις στο `hole`.
- Μέσα σε MDX, οι λίστες `ul`/`ol` ενός εργαστηρίου παίρνουν τελείες από το στυλ του κειμένου: χρησιμοποίησε `div`.
- Κεφάλαιο 40 (`segment-trees`) ολοκληρώθηκε (2026-12-15): `src/lib/algorithms/segment-trees/segtree.ts` (id κόμβου = `lo-hi`,
  `shapeOf` με θέσεις 2i και 2i + 1, `valuesOf`, `direct`, `segLayout`, `queryVisits`, `updateVisits`, `visitsPerLevel`, `mixedCosts`,
  και `tracePrefixUpdate`, `traceBuild`, `traceQuery`, `traceUpdate`, `traceStorage`, `traceRangeAdd`, `traceLazyQuery`) → `SegScene`
  → `SegWorkspace`. Το κοινό `TreeScene` δέχεται `spanOf` (αγκύλη με κείμενο στο μπροστινό μέρος του ραφιού, κάτω από τον κόμβο)
  και `shelfLabel`. Η ενότητα Trees είναι πλήρης.
- Κεφάλαιο 41 (`binary-heaps`) ολοκληρώθηκε (2026-12-15): `src/lib/algorithms/binary-heaps/heap.ts` (στοιχεία με σταθερό id ώστε
  να φαίνονται οι ανταλλαγές· `itemsOf` με id από τη θέση και `freshId`, **όχι** γενικό μετρητή, γιατί αλλάζει ανάμεσα σε server
  και browser· `heapLayout`, `plainHeap`, `mixedCosts`, και `traceRule`, `traceFind`, `traceSlots`, `traceInsert`, `traceInserts`,
  `traceExtract` (με `wrong` για το λάθος παιδί), `traceRemove`) → `HeapScene` (το κοινό `TreeScene` με τον πίνακα ως ράφι)
  → `HeapWorkspace`. Η τρύπα της ρίζας είναι το στοιχείο `HOLE`.
- Κεφάλαιο 42 (`building-a-heap`) ολοκληρώθηκε (2026-12-15): `src/lib/algorithms/building-a-heap/build.ts` (`traceAudit`,
  `traceLeaves`, `traceBuild` με `from`/`to`/`start` για φάσεις και `topDown` για τη λάθος σειρά, `traceBudget`, `budget` =
  n − άσσοι του n, `insertBudget`, `floyd`, `buildCosts`) πάνω στα `recorder`/`siftDown` του `heap.ts` (εξάγονται πλέον) →
  ίδιο `HeapScene` (νέα πεδία `broken`, `badges`, `done`) → `BuildWorkspace`.
- Κεφάλαιο 43 (`priority-queues`) ολοκληρώθηκε (2026-12-15): `src/lib/algorithms/priority-queues/pq.ts` (εγγραφές με όνομα,
  προτεραιότητα, αύξοντα αριθμό και `stale`· `first(a, b, fair)`, `plainQueue` με χάρτη θέσεων, `mixedCosts`, και `tracePush`,
  `tracePop`, `traceChange`, `traceLazyChange`, `traceEvents`) → `PQScene` (κοινό `TreeScene`, όνομα στη γωνία, ράφια αναμονής και
  εξυπηρέτησης) → `PQWorkspace`. Τα βήματα που αδειάζουν την ουρά δείχνουν πριν από την εκτέλεση την αρχική κατάσταση (`BEFORE`).
- Κεφάλαιο 44 (`top-k`) ολοκληρώθηκε (2026-12-15): `src/lib/algorithms/top-k/topk.ts` (`traceTopK` για min ή max, `traceAnswer`,
  `traceWrong`, `traceFrequent`, `traceAll`, `topK`, `topCosts`) πάνω στα `recorder`/`pushOne`/`siftDown` του `heap.ts`, με
  `relabel` που δίνει στις γραμμές των βοηθητικών τη γραμμή της κλήσης (π.χ. `tk-replace`). Το `HeapState` απέκτησε `stream`,
  `at`, `fate`, `result`, `left`· το `HeapScene` δέχεται `shelves` και `tagOf`. → `TopKScene` → `TopKWorkspace`.
- Κεφάλαιο 45 (`median-of-a-stream`) ολοκληρώθηκε (2026-12-16): `src/lib/algorithms/median-of-a-stream/median.ts`
  (`MedianState` με δύο `HeapState`, `low` και `high`· `sideRec` κάνει κάθε μισό να μοιάζει με heap, ώστε να δουλεύουν τα
  `pushOne`/`siftUp`/`siftDown` του `heap.ts`· `traceMedian`, `traceWrongLow`, `traceNoBalance`, `tracePercentile`, `fixLevels`,
  `runningMedians`, `runningPercentile`, `inversions`, `medianCosts`) → `MedianScene` (κοινό `TreeScene`: η διάμεσος ως ρίζα,
  το κάτω μισό στο αριστερό υποδέντρο, το πάνω στο δεξί, ράφια ροής και «σε σειρά») → `MedianWorkspace`.
- Κεφάλαιο 46 (`heap-sort`) ολοκληρώθηκε (2026-12-17): `src/lib/algorithms/heap-sort/heapsort.ts` (`traceHeapSort` με
  `kind`, `rounds` για τα k μεγαλύτερα, `noFence` για την παγίδα, `built`· γραμμές `hs-*`, `tk-*`, `nf-*` και τα `dn-*` του
  κοινού `siftDown`, που απέκτησε προαιρετικό όριο `size`· `heapSort`, `mergeSortCompares`, `insertionCompares`, `staleOf`,
  `keepsOrder`, `sortCosts`). Το `HeapState` απέκτησε `end`, `stale`, `round`. Το `Tray` του `TreeScene` απέκτησε `fence`
  (τοίχος πριν από μια θέση). → `SortScene` (ταξινομημένα στο δέντρο ξεθωριασμένα με ✓ και κομμένο δείκτη· με `leaky` οι
  δείκτες μένουν) → `SortWorkspace`. Τα βήματα 1–5 είναι φέτες μίας εκτέλεσης· ένα unit test ελέγχει ότι μαζί την καλύπτουν.
- Η ενότητα **Heaps ολοκληρώθηκε**.
- Κεφάλαιο 47 (`graph-representation`) ολοκληρώθηκε (2026-12-18). **Κοινά για όλη την ενότητα Graphs**:
  `src/lib/algorithms/graphs/graph.ts` (`Graph` = κόμβοι με όνομα, ακμές `{u, v, w?}`, `directed`· `edgeKey`/`keyOf` = ίδιο κλειδί
  και για τις δύο φορές χωρίς κατεύθυνση, `listOf`, `matrixOf`, `neighboursOf`, `hasEdge`, `cellsOf`, `readsOf`, `GraphLayout` με
  θέσεις `{t, d}` στο πάτωμα, `zigzagLayout` για γράφους που γράφει ο χρήστης, `randomGraph`, `seeded`, `parseGraph` για «A-B, A>B,
  A-B:4») και `src/components/viz/graphs/GraphScene.tsx` (ο γράφος σε πλάκα πίσω· κόμβοι-κύβοι, ακμές στο πάτωμα, βέλη και βάρη
  ζωγραφίζονται πάνω από τους κόμβους στο σημείο που η ακμή βγαίνει από το περίγραμμά τους· `edgeTone` hot/dim/bad· `fresh` = η
  ακμή σχεδιάζεται· `table` = ράφια μπροστά, ένα ανά κόμβο, λίστα ή γραμμή πίνακα με κεφαλίδα στηλών· chips σε κόμβους ή κελιά).
  Του μαθήματος: `src/lib/algorithms/graph-representation/represent.ts` (`RepState` με `op` build/read, `list` = τι κρατά η
  αποθήκευση, `missing` για την παγίδα, `cell`/`seen`/`found`/`best`· `traceNodes`, `traceEdges` με `oneWay` ή directed,
  `traceNeighbours`, `traceHasEdgeList`, `traceHasEdgeMatrix`, `traceRow`, `traceCheapest`, `chain`, `spaceCosts`, `scanCosts` με
  typed arrays, `cellsFor`) → `RepScene` → `RepWorkspace`. **Προσοχή στη διάταξη**: σε γειτονικές σειρές d οι κύβοι επικαλύπτονται
  αν η απόσταση είναι κάτω από ND + NH / KD· το `GY = 2.35` το αποφεύγει.
- Κεφάλαιο 48 (`breadth-first-search`) ολοκληρώθηκε (2026-12-19). **Νέα κοινά για την ενότητα Graphs**: το `GraphScene` δέχεται
  τώρα `shelves` αντί για `table` (ράφια `GraphShelf`: ουρά, στοίβα, ένας πίνακας με μία θέση ανά κόμβο· ίδιο `id` = ίδιος
  κύβος που γλιστρά), `bands` (λωρίδες στο πάτωμα ανά απόσταση), `badgeOf` (αριθμός πάνω στον κόμβο· τότε τα chips κρέμονται
  από την πίσω ακμή του), `edgeTone` "now"/"good", και chips με `slot: [ράφι, θέση]`. Με `table` η σκηνή μένει όπως ήταν.
  `src/components/viz/graphs/GridScene.tsx` = πλέγμα από πλακάκια, προαιρετικά με κουμπιά (`onCell`).
  Του μαθήματος: `src/lib/algorithms/breadth-first-search/bfs.ts` (`BfsState.mode` queue/stack/late/waves/path/weights·
  `traceBfs(g, starts, mode)`, `traceWaves`, `tracePath`, `traceWeights`, `traceGrid`, `parseGrid`, `distances`, `ringsOf`,
  `ringLayout` = στήλη ανά απόσταση για γράφους του χρήστη, `bandsOf`, `lateOnGrid`, `bfsCosts`, `ringSizes` με typed arrays)
  → `BfsScene` / `WaveGrid` → `BfsWorkspace`. Τα βήματα 2–5 είναι φέτες μίας εκτέλεσης· ένα unit test το ελέγχει.
- **Επόμενο: Κεφάλαιο 49 — `depth-first-search`** (Depth-First Search), reference `#/depth-first-search/1…N`. Ξαναχρησιμοποίησε
  `GraphScene` με `shelves` (η στοίβα ή οι κλήσεις ως ράφι) και τον ίδιο γράφο A–F. Η στοίβα του βήματος 8 (σημάδι στην
  είσοδο) **δεν** είναι η σειρά του αναδρομικού DFS· πες το ρητά εκεί.
- Σημείωση: όταν ένα μάθημα γίνεται «ready», ο dev server μπορεί να δίνει 404 στις καρτέλες του μέχρι να γίνει
  επανεκκίνηση (cache των static params).
- Σημείωση: στο dev (StrictMode) τα κουμπιά «Προηγούμενη/Επόμενη πράξη» μπορεί να φαίνονται να κάνουν διπλό βήμα· στο
  build δεν συμβαίνει.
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

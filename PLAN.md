# PLAN.md — Συνολικό πλάνο υλοποίησης

## Στόχος
Αυτόνομη, offline, ελληνόφωνη Next.js εφαρμογή για Algorithms & Data Structures με πραγματικές
προσομοιώσεις (execution traces), συγχρονισμό κώδικα, ασκήσεις και τοπική πρόοδο.

## Φάσεις
1. ✅ Επιθεώρηση του προηγούμενου project (System Design handbook) — read-only.
2. ✅ Σύντομη καταγραφή του curriculum (14 ενότητες, 86 μαθήματα) — μόνο τίτλοι/σειρά.
3. ✅ Next.js foundation: static export, design system, shell (sidebar/topbar/TOC), αναζήτηση, πρόοδος,
   σημειώσεις, σελιδοδείκτες, export/import/reset, θέμα, συντομεύσεις, viz engine (trace + playback), tests.
4. ✅ Visual-first ανασχεδιασμός (2026-12-03): Lesson Workspace, study-mode tabs, ισομετρικά primitives, Big-O. Εγκρίθηκε από τον χρήστη.
5. 🔄 Κεφάλαια ένα-ένα με τον 12-βηματο κύκλο του CLAUDE.md (4/86).
6. ⏳ Τελικός έλεγχος ποιότητας: πλήρες validation, a11y, offline, οπτική επιθεώρηση.

## Επαναχρησιμοποιήσιμα components
Υπάρχουν: `LessonWorkspace`, `RunControls`, `useMicroRun`, `CubeIcon`, `MemoryBoard` (κελιά μνήμης + βέλη δεικτών), `CallStackTower` (ισομετρική στοίβα frames), `CallTree` (δέντρο κλήσεων, επαναχρησιμοποιήσιμο για DP/backtracking), `SplitTree` (δέντρο σε ισομετρικό πάτωμα 45°, κύβοι ∝ τιμή), `VisualizationStage`, `LessonTimeline`, `StepExplanationPanel`, `LiveStatePanel`,
`useLessonStep`, `CodeView` (focus range + active line), `IsoBlock`, `IsoSocket`, `IsoDefs`, `StageLabel`,
`fitCamera`/`toScreen`, `ArrayView`, `VizPlayer` (Εργαστήριο), `InputBar`.
Θα χρειαστούν (δημιουργούνται όταν τα ζητήσει ένα κεφάλαιο): `AnimatedConnector`/βέλη δεικτών (linked lists), `BarsView` με swaps
(sorting), `TreeView`, `GraphView`, `DPTable`, `HashTableView`, `GridView`.

## Checklist κεφαλαίων

### Foundations (`foundations`)

- [x] `big-o` — Big-O Notation — ✅ visual-first workspace (9 βήματα, ισομετρικά βάθρα, εκτέλεση traces) + θεωρία/εργαστήριο/εξάσκηση (2026-12-03) 
- [x] `memory` — Memory & Pointers — ✅ μηχανή μνήμης (12 κελιά × 4 bytes), 9 βήματα, δείκτες/aliasing/null/a[i]/NPE, εργαστήριο δεικτών (2026-12-03)
- [x] `recursion` — Recursion — ✅ στοίβα κλήσεων (ισομετρικός πύργος frames), βάση, ξετύλιγμα, overflow, βρόχος, δέντρο κλήσεων fib + εργαστήριο memoization (2026-12-03)
- [x] `divide-and-conquer` — Divide & Conquer — ✅ δέντρο αναδρομής σε ισομετρικό πάτωμα 45°, πραγματική εκτέλεση Merge Sort, κόστος ανά επίπεδο, Binary Search, DivideLab (2026-12-06, ξαναγράφτηκε)

### Arrays & Strings (`arrays-strings`)

- [x] `arrays` — Arrays — ✅ ισομετρικό μπλοκ 7 κελιών με index + διεύθυνση, άλμα a[i], γραμμική αναζήτηση, μετακινήσεις εισαγωγής/διαγραφής, append, γείτονας μνήμης όταν γεμίσει, ArrayLab (2026-12-06)
- [x] `dynamic-arrays` — Dynamic Arrays — ✅ μία εκτέλεση σε 7 βήματα (γεμάτο μπλοκ, νέο μπλοκ @200, αντιγραφή, αλλαγή δείκτη), σκαλοπάτια κόστους ×2 / ×1.5 / +1, DynamicLab (2026-12-06)
- [x] `two-pointers` — Two Pointers — ✅ σκάλα κύβων (ύψος ∝ τιμή), ματιές pair sum ως φέτες μίας εκτέλεσης, πλέγμα ζευγών (γραμμή/στήλη ανά ματιά), αντιστροφή, αφαίρεση διπλοτύπων, TwoPointerLab (2026-12-06)
- [x] `sliding-window` — Sliding Window — ✅ γυάλινο πλαίσιο παραθύρου πάνω σε σκάλα κύβων, φεύγει/μπαίνει, ράβδοι αθροισμάτων, επιλογή k με σύγκριση πράξεων, μεταβλητό παράθυρο χωρίς επανάληψη, SlidingLab (2026-12-07)
- [x] `prefix-sums` — Prefix Sums — ✅ σκάλα συνόλων πίσω από τις τιμές, άθροισμα = πράσινη φέτα (διαφορά υψών), φρουρός 0, επιλογή i/j, ενημέρωση O(n), κομμάτια με άθροισμα k (HashMap), PrefixLab (2026-12-07)
- [x] `maximum-subarray` — Maximum Subarray — ✅ στήλες dp (καλύτερο run ως εδώ) με κόκκινους λάκκους χρέους, Kadane σε φέτες μίας εκτέλεσης, all-negative παγίδα, ίδια απάντηση ως μέγιστη άνοδος της σκάλας prefix, MaxLab (2026-12-07)
- [x] `merge-intervals` — Merge Intervals — ✅ Gantt στο πάτωμα 45° (χρόνος οριζόντια), σανίδες, γραμμή σάρωσης στο τέλος του τμήματος, επικάλυψη/κενό/άγγιγμα σε φέτες μίας εκτέλεσης, αίθουσες με σάρωση γεγονότων, IntervalsLab (2026-12-07)
- [x] `pattern-matching` — Pattern Matching — ✅ κείμενο πίσω, μοτίβο σε έλκηθρο που γλιστρά σε ράγα με μία υποδοχή ανά θέση αρχής (0…n − m), σύγκριση/αποτυχία/μετακίνηση/ταίριασμα σε φέτες μίας naive εκτέλεσης, χειρότερη περίπτωση (n − m + 1)·m, Rabin–Karp με κυλιόμενο hash, άλμα KMP, σκάλα δοκιμών στο πάνελ, PatternLab (2026-12-07)
- [x] `kmp` — KMP Search — ✅ ίδια σκηνή με το Pattern Matching (κείμενο + έλκηθρο), αποτυχία, άλμα με «ήδη γνωστούς» κύβους, αλυσίδα πτώσεων, χτίσιμο του lps ως «το μοτίβο μέσα στον εαυτό του» με πλακάκια τιμών κάτω από τα γράμματα, απόδειξη 2n στο χειρότερο σενάριο της naive, πίνακας lps στο πάνελ, KmpLab (2026-12-07)
- [x] `matrices` — 2D Arrays — ✅ πλέγμα στο πάτωμα 45° (στήλες οριζόντια, γραμμές προς τα εσένα) + λωρίδα μνήμης row-major από κάτω με ζώνες ανά γραμμή, σύνδεσμος κελί → k, διάσχιση ανά γραμμή/στήλη με τόξα stride και μοντέλο γραμμής cache (4 έναντι 15), γείτονες και κελιά-φαντάσματα εκτός ορίων, περιστροφή 90° (ανάστροφος + αντιστροφή) με χρώμα αρχικής γραμμής, MatrixLab (2026-12-07)

### Linked Lists (`linked-lists`)

- [x] `linked-lists` — Singly Linked Lists — ✅ κόμβοι-κουτιά (τιμή + δείκτης με τη διεύθυνση που κρατά) στο πάτωμα 45°, βέλη δεικτών, heap από κάτω με σύνδεσμο κόμβος → διεύθυνση, διάσχιση με cur, εισαγωγή σε τρεις εγγραφές (νέος κόμβος μπροστά από τη λίστα), διαγραφή με παράκαμψη (κόμβος πίσω από τη λίστα), push front, πίνακας μνήμης και κόστους στο πάνελ, ListLab (2026-12-07)
- [x] `doubly-linked-lists` — Doubly Linked Lists — ✅ κόμβοι τριών μερών (prev | τιμή | next, με διευθύνσεις) στο πάτωμα 45°, βέλη next ψηλά / prev χαμηλά (τιρκουάζ), head + tail chips, null και στις δύο άκρες, heap από κάτω (κοινό `floor.tsx` με το `ListScene`), διάσχιση ανάποδα, κόμβος που κρατάς, αφαίρεση σε δύο εγγραφές με ενδιάμεση ασυνέπεια, push/pop back, εισαγωγή στη μέση με 4 εγγραφές, αναγνώσεις μπροστά/πίσω στο πάνελ, DListLab (2026-12-08)
- [x] `fast-slow` — Fast & Slow Pointers — ✅ κόμβοι-κουτιά στο πάτωμα 45°, slow (τιρκουάζ) και fast (πορτοκαλί) ως chips, τα βέλη κάθε γύρου στο χρώμα του δρομέα (ένα για τον slow, δύο για τον fast), πλακίδιο null όπου πέφτει ο fast, λίστα με κύκλο σε σχήμα ρ (ουρά + δαχτυλίδι δύο σειρών, πλάγια τόξα), απόσταση fast → slow στο κέντρο του δαχτυλιδιού, μέσο (μονό/ζυγό πλήθος), συνάντηση, δεύτερη φάση για την αρχή του κύκλου, πίνακας γύρων, FSLab (2026-12-08)
- [x] `reversing-a-list` — Reversing a List — ✅ κόμβοι (τιμή + μπλοκ δείκτη με διεύθυνση) σε σταθερές θέσεις στο πάτωμα 45°, heap από κάτω, δείκτες προς τα μπρος ψηλά και γυρισμένοι δείκτες από πάνω-πίσω (τιρκουάζ) πάνω στον κόμβο-στόχο, chips prev/cur/next κάτω από τους κόμβους, πλακίδια null στις δύο άκρες, μία εγγραφή ανά βήμα (κράτα, γύρνα, προχώρα), νέο head, το λάθος χωρίς next με χαμένους κόμβους, «δύο κομμάτια» στο πάνελ, RevLab με reverse(l, r) (2026-12-10)
- [x] `merge-sorted-lists` — Merging Sorted Lists — ✅ τρεις λωρίδες στο πάτωμα 45° (A πίσω, αποτέλεσμα στη μέση, B μπροστά), κάθε κόμβος στη στήλη της τελικής του θέσης ώστε να μπαίνει με μία ευθεία κίνηση και κάθε δείκτης να πηγαίνει δεξιά, χρώμα ανά λίστα (μπλε/μωβ «φερμουάρ»), dummy + tail, a/b chips, σύγκριση, εγγραφή που αλλάζει δείκτη (μπλε) ή όχι (πράσινη), υπόλοιπο με μία εγγραφή, πίνακας μνήμης, MergeLab με ισοπαλίες και κενές λίστες (2026-12-10)
- [x] `lru-cache` — LRU Cache — ✅ hash map ως σειρά 8 buckets πίσω (κλειδί + διεύθυνση κόμβου, bucket = hash mod 8), διπλά συνδεδεμένη λίστα με sentinels HEAD/TAIL μπροστά (πιο πρόσφατος αριστερά), γραμμές map → κόμβος, αναζήτηση, ξεκρέμασμα (ο κόμβος βγαίνει μπροστά με τους παλιούς δείκτες διακεκομμένους), στην αρχή, εκδίωξη TAIL.prev με σβήσιμο από τον map, αστοχία, ενημέρωση τιμής, πίνακες map και σειράς χρήσης, LRULab με σενάριο get/put (2026-12-10)

### Stacks & Queues (`stacks-queues`)

- [x] `stacks` — Stacks — ✅ πύργος κύβων σε βάθρο (καθαρό isometric) μέσα σε διακεκομμένο πλαίσιο = ο πίνακας από κάτω με τους αριθμούς θέσεων [0]…, δίσκος εισόδου με την επόμενη push και δίσκος εξόδου με τα δύο τελευταία pop, chips top/peek/pop/size, push, peek, pop με αντίστροφη σειρά, pop σε άδεια στοίβα (σφάλμα), διπλασιασμός του πίνακα με αντιγραφές, call stack main → render → draw, πάνελ με τις θέσεις του πίνακα, StackLab με σενάριο (2026-12-10)
- [x] `balanced-brackets` — Balanced Brackets — ✅ το κείμενο ως σειρά κύβων μπροστά και η στοίβα ως πύργος πίσω (πλάγια προβολή με τρεις ορατές όψεις), αποτυπώματα για όσες περιμένουν, βέλος ελέγχου προς την κορυφή, πράσινες γραμμές ζευγαριών που δεν διασταυρώνονται, οι τρεις αποτυχίες, κείμενο με γράμματα, μνήμη = βάθος, BBLab (2026-12-12)
- [x] `queues` — Queues — ✅ τρία ράφια με κοινές στήλες (είσοδος, ουρά, έξοδος), συνδεδεμένη ουρά με δείκτες front/rear όπου κανείς δεν μετακινείται, άδεια ουρά, ουρά σε απλό πίνακα με πραγματικές μετακινήσεις, σύγκριση με στοίβα, δουλειές εκτυπωτή, QueueLab (2026-12-12)
- [x] `circular-buffer` — Circular Buffer — ✅ ο πίνακας ως δαχτυλίδι με δείκτες ρολογιού head/tail και ταυτόχρονα ως ευθεία μνήμη, αναδίπλωση με mod, επαναχρησιμοποίηση κελιών, άδειος έναντι γεμάτου, put που σβήνει το παλιότερο, RingLab (2026-12-12)
- [x] `deques` — Deques — ✅ ράγα ανοιχτή και στις δύο άκρες με αποβάθρες και δίσκους εξόδου, addFirst/addLast/removeFirst/removeLast, στοίβα και ουρά από την ίδια δομή, κυκλικός πίνακας με head που κινείται πίσω, παλίνδρομα από τις άκρες προς τη μέση, DequeLab με δύο όψεις (2026-12-13)
- [x] `monotonic-stack` — Monotonic Stack — ✅ στήλες τιμών, στοίβα ως πυραμίδα (πλάτος ∝ τιμή), γραμμή απαντήσεων και οριζόντια βέλη θέας, απλή σάρωση έναντι ενός περάσματος με πραγματικές μετρήσεις, θερμοκρασίες σε μέρες, τέσσερις παραλλαγές, MSLab (2026-12-13)
- [x] `monotonic-queue` — Monotonic Queue — ✅ στήλες τιμών με πλαίσιο παραθύρου, υποψήφιοι σε deque πίσω στις ίδιες στήλες, έξοδος από πίσω (αξία) και από μπροστά (λήξη), απλή σάρωση έναντι deque με πραγματικές μετρήσεις, ελάχιστο, MQLab (2026-12-13)

### Hashing (`hashing`)

- [x] `hash-tables` — Hash Tables — ✅ κάδοι και πλάκα HASH με διαδρομή προς έναν κάδο, πραγματικό πολυωνυμικό hash γράμμα γράμμα, put / get / remove, κλειδί που λείπει σε άδειο και σε γεμάτο κάδο, σύγκρουση, σύγκριση τεσσάρων hash functions με μετρήσεις, HTLab και SpreadLab (2026-12-13)
- [x] `collision-handling` — Collision Handling — ✅ αλυσίδες μπροστά από τους κάδους, linear probing με λωρίδα και αριθμημένες ματιές, αναδίπλωση, λάθος διαγραφή και ταφόπλακα, κόστος ανά πληρότητα με πραγματικές μετρήσεις, CHLab και LoadLab (2026-12-13)
- [x] `resizing` — Resizing & Rehashing — ✅ παλιός πίνακας μπροστά και νέος πίσω με ίδιες στήλες, κλειδιά που ταξιδεύουν στον νέο τους κάδο, λάθος αντιγραφή, κανόνας «μένει ή +m» με bit, κόστος ανά εισαγωγή με διπλασιασμό και +4 κάδους, σταδιακή μεταφορά, RSLab και CostLab (2026-12-13)
- [x] `sets-and-maps` — Sets & Maps — ✅ είσοδος μπροστά και πίνακας 8 κάδων πίσω, κάθε στοιχείο στέκεται πάνω από τον έναν κάδο του, τιμή ως βιολετί μπλοκ πάνω στο κλειδί, μοναδικά, κοινά, μέτρηση, Two Sum, αναγραμματισμοί, τρεις σειρές διάσχισης, σκάλα εκπτώσεων με floor, SMLab, OrderLab και TierLab (2026-12-14)
- [x] `bloom-filters` — Bloom Filters — ✅ τρεις σειρές (αιτήματα, φίλτρο 12 bit, βάση), μία γραμμή ανά hash function, σίγουρο όχι, ίσως, ψευδώς θετικό με το ποιος άναψε τα bit, 8 αιτήματα με 2 ερωτήσεις στη βάση, λάθος διαγραφή, μετρημένα ποσοστά λάθους ανά πληρότητα και ανά k, BFLab και RateLab (2026-12-14)

### Trees (`trees`)

- [x] `binary-trees` — Binary Trees — ✅ κάθε βάθος ένα ράφι, κόμβοι με δείκτες και null, φύλλα, δρόμος και βάθος, αναδρομικό μέγεθος υποδέντρου και ύψος με ό,τι επέστρεψε κάθε κλήση, 15 κόμβοι ανά επίπεδο, αραιό δέντρο, αλυσίδα, full / complete / perfect / balanced, ύψος log n έναντι n, BTLab με κλικ και LevelLab (2026-12-14)
- [x] `tree-traversals` — Tree Traversals — ✅ ένας περίπατος με τρία περάσματα ανά κόμβο, pre / in / post με ράφι εξόδου (το in-order ως σκιά του δέντρου), και οι τρεις μαζί, level-order με ουρά, ο ίδιος βρόχος με στοίβα, μνήμη ουράς και στοίβας, υπολογισμός έκφρασης, ανακατασκευή από δύο σειρές, TTLab και RebuildLab (2026-12-14)
- [x] `lowest-common-ancestor` — Lowest Common Ancestor — ✅ πρόγονοι, πρώτος κοινός με σύνολο, δύο δείκτες που ανεβαίνουν μαζί, κάθοδος ως το σημείο που χωρίζουν, μία αναδρομή που αναφέρει προς τα πάνω, ο ένας πάνω από τον άλλο, κόμβος που λείπει και ασφαλής εκδοχή, δέντρο αναζήτησης, κόστος, LCALab και SplitLab (2026-12-14)
- [x] `binary-search-trees` — Binary Search Trees — ✅ ο κανόνας σε ολόκληρα υποδέντρα, αναζήτηση ως binary search (ταξινομημένο ράφι μπροστά), τιμή που λείπει και η κενή θέση της, εισαγωγή, in-order = ταξινομημένα, floor, διάστημα, ο έλεγχος που δεν αρκεί και ο έλεγχος με όρια, αλυσίδα από ταξινομημένη άφιξη, κόστος ανά σειρά άφιξης, BSTLab και RuleLab (2026-12-14)
- [x] `bst-deletion` — BST Deletion — ✅ το κόψιμο που χάνει υποδέντρο, τρεις περιπτώσεις, φύλλο, ένα παιδί που ανεβαίνει, ο γείτονας στη σειρά ως αντικαταστάτης, αντιγραφή και εύκολη διαγραφή, αντικαταστάτης που είναι το ίδιο το παιδί, predecessor, η ρίζα που αλλάζει, lazy deletion, κόστος μετά από πολλές διαγραφές, DelLab και MarkLab (2026-12-14)
- [x] `balanced-trees` — Balanced Trees — ✅ διαφορά υψών σε κάθε κόμβο, περιστροφή δείκτη δείκτη, ο κανόνας AVL στο πιο αραιό δέντρο, εισαγωγή με έλεγχο στην επιστροφή, υποδέντρο που αλλάζει πλευρά, απλή περιστροφή που δεν φτάνει και διπλή, διαγραφή με διαδοχικές διορθώσεις, red-black, ταξινομημένη άφιξη, ύψος με και χωρίς διόρθωση, AvlLab, RotateLab και ColorLab (2026-12-14)
- [x] `tries` — Tries — ✅ ένα γράμμα ανά κόμβο με σημάδι τέλους, κοινές αρχές, λέξη μέσα σε λέξη, αναζήτηση, πρόθεμα που δεν είναι λέξη, πρόωρο «όχι», λέξεις με πρόθεμα, μακρύτερο πρόθεμα, διαγραφή με κλάδεμα, πίνακας 24 θέσεων ανά κόμβο, κόστος έναντι HashSet, TrieLab και TypeLab (2026-12-14)
- [x] `segment-trees` — Segment Trees — ✅ αλλαγή που ξαναγράφει τα προθέματα, κατασκευή από κάτω προς τα πάνω με αγκύλη κάτω από κάθε κόμβο, μέσα / έξω / μισός, ερώτηση σε κομμάτια, ενημέρωση φύλλου και δρόμου, ελάχιστο με combine και ID, αποθήκευση σε πίνακα με θέσεις 2i και 2i + 1, n που δεν είναι δύναμη του 2 (θέση 13, γιατί 4n), πρόσθεση σε εύρος με σημάδια και push, κόστος μικτού φόρτου έναντι πίνακα και προθεμάτων, SegLab και ScaleLab (2026-12-15)

### Heaps (`heaps`)

- [x] `binary-heaps` — Binary Heaps — ✅ ο κανόνας σε κάθε ακμή, αναζήτηση που κόβει υποδέντρα αλλά μένει O(n), θέσεις πίνακα με αριθμό στη γωνία, εισαγωγή στο τέλος και sift up, ανάβαση ως τη ρίζα, pop με το τελευταίο στην κορυφή και sift down, το λάθος παιδί, αφαίρεση από τη μέση που ανεβαίνει, max-heap με comparator, φθίνουσα άφιξη χωρίς αλλαγή σχήματος, κόστος έναντι ταξινομημένου και αταξινόμητου πίνακα, HeapLab και RuleLab (2026-12-15)
- [x] `building-a-heap` — Building a Heap — ✅ κάθε πίνακας είναι δέντρο (όλες οι ακμές που σπάνε), τα φύλλα είναι ήδη heaps, sift down από τον τελευταίο γονιό, προς τα πίσω, η ρίζα όσο χρειάζεται, 15 φθίνουσες τιμές: 11 ανταλλαγές έναντι 34 με εισαγωγές, η λάθος σειρά από τη ρίζα, το ύψος κάθε κόμβου ως όριο (n − άσσοι του n), max-heap, βήματα ανά στοιχείο, BuildLab και RaceLab (2026-12-15)
- [x] `priority-queues` — Priority Queues — ✅ ο πιο επείγων πρώτα με όνομα στη γωνία και ράφια αναμονής και εξυπηρέτησης, συνηθισμένη άφιξη, επείγον που φτάνει μπροστά, pop, ισοπαλία χωρίς σειρά άφιξης (ο Γ πριν από τον Α) και με αύξοντα αριθμό, αλλαγή προτεραιότητας με χάρτη θέσεων, lazy νέα εγγραφή, εξυπηρέτηση όλων με παλιά εγγραφή που πετιέται, γεγονότα στον χρόνο, κόστος με push/pop/change, TriageLab και FairLab (2026-12-15)
- [x] `top-k` — Top-K Problems — ✅ min-heap μεγέθους k με τον πιο αδύναμο στην κορυφή και ράφι ροής με τη μοίρα κάθε τιμής, αντικατάσταση, απόρριψη με μία σύγκριση, η απάντηση ως τώρα και με σειρά, ροή 16 τιμών, η παγίδα του max-heap μεγέθους k, τα k μικρότερα, οι k συχνότερες λέξεις, heap όλων και k pop, κόστος ανά τιμή, StreamLab και BigStreamLab (2026-12-15)
- [ ] `median-of-a-stream` — Median of a Stream
- [ ] `heap-sort` — Heap Sort

### Graphs (`graphs`)

- [ ] `graph-representation` — Graph Representation
- [ ] `breadth-first-search` — Breadth-First Search
- [ ] `depth-first-search` — Depth-First Search
- [ ] `connected-components` — Connected Components
- [ ] `cycle-detection` — Cycle Detection
- [ ] `topological-sort` — Topological Sort
- [ ] `strongly-connected-components` — Strongly Connected Components
- [ ] `shortest-paths` — Shortest Paths
- [ ] `bellman-ford` — Bellman–Ford
- [ ] `floyd-warshall` — Floyd–Warshall
- [ ] `union-find` — Union-Find
- [ ] `minimum-spanning-trees` — Minimum Spanning Trees
- [ ] `prims-algorithm` — Prim’s Algorithm

### Searching & Sorting (`searching-sorting`)

- [ ] `binary-search` — Binary Search
- [ ] `binary-search-on-answer` — Binary Search on the Answer
- [ ] `simple-sorts` — Simple Sorts
- [ ] `merge-sort` — Merge Sort
- [ ] `quick-sort` — Quick Sort
- [ ] `quickselect` — Quickselect
- [ ] `counting-radix-sort` — Counting & Radix Sort
- [ ] `stability-and-limits` — Stability & the Sorting Limit

### Greedy Algorithms (`greedy`)

- [ ] `interval-scheduling` — Interval Scheduling
- [ ] `huffman-coding` — Huffman Coding
- [ ] `when-greedy-fails` — When Greedy Fails

### Backtracking (`backtracking`)

- [ ] `subsets` — Subsets
- [ ] `permutations` — Permutations
- [ ] `n-queens` — N-Queens
- [ ] `maze` — Solving a Maze

### Dynamic Programming (`dynamic-programming`)

- [ ] `memoization` — Memoization
- [ ] `tabulation` — Tabulation
- [ ] `grid-paths` — Grid Paths
- [ ] `knapsack` — Knapsack
- [ ] `coin-change` — Coin Change
- [ ] `longest-increasing-subsequence` — Longest Increasing Subsequence
- [ ] `sequences` — Sequences
- [ ] `edit-distance` — Edit Distance

### Bit Manipulation (`bit-manipulation`)

- [ ] `bits-and-masks` — Bits & Masks
- [ ] `bit-tricks` — Bit Tricks
- [ ] `bitsets` — Bitsets

### Complexity Theory (`complexity-theory`)

- [ ] `p-vs-np` — P vs NP
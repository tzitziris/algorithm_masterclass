import type { LessonMeta, LessonRef, SectionMeta } from "./types";

/**
 * The single source of truth for the course structure.
 * Order of sections and lessons = recommended study order.
 * A lesson becomes routable only when `status: "ready"` and its MDX exists
 * in `src/content/lessons/<id>.mdx` (enforced by a unit test).
 */
const L = (
  id: string,
  title: string,
  summary: string,
  keywords: string[] = [],
  status: LessonMeta["status"] = "planned",
): LessonMeta => ({ id, title, summary, keywords, status });

export const SECTIONS: SectionMeta[] = [
  {
    id: "foundations",
    title: "Foundations",
    subtitle: "Τα θεμέλια: κόστος, μνήμη, αναδρομή",
    lessons: [
      L(
        "big-o",
        "Big-O Notation",
        "Πώς μετράμε πόσο «κλιμακώνεται» ένας αλγόριθμος καθώς μεγαλώνει η είσοδος.",
        [
          "πολυπλοκότητα",
          "complexity",
          "time complexity",
          "space complexity",
          "ασυμπτωτική",
          "O(n)",
          "O(1)",
          "O(log n)",
        ],
        "ready",
      ),
      L(
        "memory",
        "Memory & Pointers",
        "Πώς βρίσκονται τα δεδομένα στη μνήμη και τι είναι ένας pointer.",
        [
          "μνήμη",
          "δείκτης",
          "διεύθυνση",
          "pointer",
          "reference",
          "αναφορά",
          "null",
          "aliasing",
          "heap",
          "stack",
          "NullPointerException",
        ],
        "ready",
      ),
      L(
        "recursion",
        "Recursion",
        "Συναρτήσεις που καλούν τον εαυτό τους και το call stack.",
        [
          "αναδρομή",
          "call stack",
          "στοίβα κλήσεων",
          "base case",
          "βάση",
          "frame",
          "stack overflow",
          "fibonacci",
          "παραγοντικό",
        ],
        "ready",
      ),
      L(
        "divide-and-conquer",
        "Divide & Conquer",
        "Σπάσε το πρόβλημα σε μικρότερα, λύσε τα και συνδύασε.",
        ["διαίρει και βασίλευε", "master theorem", "merge sort", "συγχώνευση", "δέντρο αναδρομής"],
        "ready",
      ),
    ],
  },
  {
    id: "arrays-strings",
    title: "Arrays & Strings",
    subtitle: "Συνεχόμενη μνήμη και τεχνικές πάνω της",
    lessons: [
      L(
        "arrays",
        "Arrays",
        "Στοιχεία σε συνεχόμενες θέσεις μνήμης με πρόσβαση O(1) μέσω index.",
        ["πίνακας", "πίνακες", "index", "μετακίνηση", "capacity", "random access"],
        "ready",
      ),
      L(
        "dynamic-arrays",
        "Dynamic Arrays",
        "Πίνακες που μεγαλώνουν: ArrayList και amortized ανάλυση.",
        ["ArrayList", "amortized", "resize", "δυναμικός πίνακας", "capacity", "διπλασιασμός"],
        "ready",
      ),
      L(
        "two-pointers",
        "Two Pointers",
        "Δύο δείκτες που κινούνται συντονισμένα για να αποφύγουν το O(n²).",
        ["δύο δείκτες", "pair sum", "αντιστροφή", "διπλότυπα", "παλίνδρομο", "fast slow"],
        "ready",
      ),
      L(
        "sliding-window",
        "Sliding Window",
        "Ένα «παράθυρο» που γλιστρά πάνω στον πίνακα.",
        ["κυλιόμενο παράθυρο", "συρόμενο παράθυρο", "υποσυμβολοσειρά", "k διαδοχικά"],
        "ready",
      ),
      L(
        "prefix-sums",
        "Prefix Sums",
        "Προϋπολογισμένα αθροίσματα για ερωτήματα εύρους σε O(1).",
        ["αθροίσματα προθέματος", "range sum", "τρέχον σύνολο", "subarray sum equals k"],
        "ready",
      ),
      L(
        "maximum-subarray",
        "Maximum Subarray",
        "Ο αλγόριθμος του Kadane.",
        ["Kadane", "μέγιστο υποπίνακα", "μέγιστο άθροισμα", "dynamic programming"],
        "ready",
      ),
      L(
        "merge-intervals",
        "Merge Intervals",
        "Ταξινόμηση και συγχώνευση επικαλυπτόμενων διαστημάτων.",
        ["διαστήματα", "συγχώνευση", "επικάλυψη", "meeting rooms", "sweep line"],
        "ready",
      ),
      L(
        "pattern-matching",
        "Pattern Matching",
        "Αναζήτηση μοτίβου σε κείμενο: naive και Rabin–Karp.",
        ["αναζήτηση συμβολοσειράς", "Rabin-Karp", "string search", "κυλιόμενο hash", "indexOf"],
        "ready",
      ),
      L(
        "kmp",
        "KMP Search",
        "Αναζήτηση μοτίβου σε γραμμικό χρόνο με τον πίνακα αποτυχίας.",
        ["Knuth-Morris-Pratt", "failure function", "LPS", "πίνακας πτώσης", "prefix function"],
        "ready",
      ),
      L(
        "matrices",
        "2D Arrays",
        "Πίνακες δύο διαστάσεων, διάσχιση και περιστροφή.",
        ["μήτρα", "matrix", "grid", "row-major", "πλέγμα", "rotate image"],
        "ready",
      ),
    ],
  },
  {
    id: "linked-lists",
    title: "Linked Lists",
    subtitle: "Κόμβοι συνδεδεμένοι με pointers",
    lessons: [
      L(
        "linked-lists",
        "Singly Linked Lists",
        "Κόμβοι με τιμή και pointer στον επόμενο.",
        ["συνδεδεμένη λίστα", "LinkedList", "node", "κόμβος", "head", "next"],
        "ready",
      ),
      L(
        "doubly-linked-lists",
        "Doubly Linked Lists",
        "Κόμβοι με pointers και προς τις δύο κατευθύνσεις.",
        ["διπλά συνδεδεμένη", "prev", "tail", "deque", "LinkedList"],
        "ready",
      ),
      L(
        "fast-slow",
        "Fast & Slow Pointers",
        "Ο αλγόριθμος του Floyd για κύκλους και μέσο λίστας.",
        ["Floyd", "χελώνα και λαγός", "cycle", "κύκλος", "μέσο λίστας", "tortoise and hare"],
        "ready",
      ),
      L(
        "reversing-a-list",
        "Reversing a List",
        "Αντιστροφή λίστας επί τόπου με τρεις pointers.",
        ["αντιστροφή", "reverse", "prev cur next", "επί τόπου", "Reverse Linked List II"],
        "ready",
      ),
      L(
        "merge-sorted-lists",
        "Merging Sorted Lists",
        "Συγχώνευση δύο ταξινομημένων λιστών.",
        ["συγχώνευση", "merge", "dummy κόμβος", "Merge Two Sorted Lists", "merge sort"],
        "ready",
      ),
      L(
        "lru-cache",
        "LRU Cache",
        "Hash map + doubly linked list για O(1) cache.",
        ["cache", "LinkedHashMap", "eviction", "εκδίωξη", "sentinel", "least recently used"],
        "ready",
      ),
    ],
  },
  {
    id: "stacks-queues",
    title: "Stacks & Queues",
    subtitle: "LIFO, FIFO και οι παραλλαγές τους",
    lessons: [
      L(
        "stacks",
        "Stacks",
        "Last-In-First-Out: push, pop, peek.",
        ["στοίβα", "LIFO", "Deque", "ArrayDeque", "call stack", "push", "pop"],
        "ready",
      ),
      L(
        "balanced-brackets",
        "Balanced Brackets",
        "Έλεγχος παρενθέσεων με stack.",
        ["παρενθέσεις", "brackets", "valid parentheses", "αγκύλες", "φώλιασμα", "parser"],
        "ready",
      ),
      L(
        "queues",
        "Queues",
        "First-In-First-Out: enqueue, dequeue.",
        [
          "ουρά",
          "FIFO",
          "enqueue",
          "dequeue",
          "offer",
          "poll",
          "BlockingQueue",
          "παραγωγός καταναλωτής",
        ],
        "ready",
      ),
      L(
        "circular-buffer",
        "Circular Buffer",
        "Ουρά σε πίνακα σταθερού μεγέθους που «τυλίγεται».",
        ["ring buffer", "κυκλικός", "κυκλική ουρά", "mod", "head", "tail", "ArrayDeque"],
        "ready",
      ),
      L(
        "deques",
        "Deques",
        "Εισαγωγή και αφαίρεση και από τα δύο άκρα.",
        ["ArrayDeque", "double-ended queue", "addFirst", "removeLast", "παλίνδρομο", "palindrome"],
        "ready",
      ),
      L(
        "monotonic-stack",
        "Monotonic Stack",
        "Stack που διατηρεί μονότονη σειρά: next greater element.",
        ["μονότονη στοίβα", "next greater", "daily temperatures", "ιστόγραμμα", "stock span"],
        "ready",
      ),
      L(
        "monotonic-queue",
        "Monotonic Queue",
        "Μέγιστο κυλιόμενου παραθύρου σε O(n).",
        ["μονότονη ουρά", "sliding window maximum", "μέγιστο παραθύρου", "deque"],
        "ready",
      ),
    ],
  },
  {
    id: "hashing",
    title: "Hashing",
    subtitle: "Αναζήτηση σε σταθερό χρόνο",
    lessons: [
      L(
        "hash-tables",
        "Hash Tables",
        "Hash functions και buckets για O(1) αναζήτηση κατά μέσο όρο.",
        ["πίνακας κατακερματισμού", "HashMap", "hash function", "κάδος", "hashCode"],
        "ready",
      ),
      L(
        "collision-handling",
        "Collision Handling",
        "Chaining και open addressing.",
        ["συγκρούσεις", "chaining", "linear probing", "tombstone", "load factor"],
        "ready",
      ),
      L(
        "resizing",
        "Resizing & Rehashing",
        "Load factor και αναδιάταξη όταν γεμίζει ο πίνακας.",
        ["load factor", "rehash", "resize", "amortized", "incremental rehashing"],
        "ready",
      ),
      L(
        "sets-and-maps",
        "Sets & Maps",
        "HashSet, HashMap, TreeMap στην πράξη.",
        ["σύνολο", "λεξικό", "διπλότυπα", "μέτρηση", "Two Sum", "ομαδοποίηση", "TreeMap"],
        "ready",
      ),
      L(
        "bloom-filters",
        "Bloom Filters",
        "Πιθανοτική δομή: «σίγουρα όχι» ή «ίσως».",
        ["πιθανοτική", "false positive", "ψευδώς θετικό", "bit", "cache penetration"],
        "ready",
      ),
    ],
  },
  {
    id: "trees",
    title: "Trees",
    subtitle: "Ιεραρχικές δομές",
    lessons: [
      L(
        "binary-trees",
        "Binary Trees",
        "Κόμβοι με έως δύο παιδιά, ύψος και βάθος.",
        ["δυαδικό δέντρο", "δέντρα", "ρίζα", "φύλλο", "ύψος", "βάθος", "υποδέντρο"],
        "ready",
      ),
      L(
        "tree-traversals",
        "Tree Traversals",
        "Preorder, inorder, postorder, level-order.",
        ["διάσχιση", "BFS", "DFS", "preorder", "inorder", "postorder", "ουρά", "στοίβα"],
        "ready",
      ),
      L(
        "lowest-common-ancestor",
        "Lowest Common Ancestor",
        "Ο χαμηλότερος κοινός πρόγονος δύο κόμβων.",
        ["LCA", "κοινός πρόγονος", "πρόγονοι", "γονιός", "δέντρα"],
        "ready",
      ),
      L(
        "binary-search-trees",
        "Binary Search Trees",
        "Ταξινομημένα δέντρα: αναζήτηση, εισαγωγή.",
        ["BST", "δυαδικό δέντρο αναζήτησης", "floor", "ceiling", "range query", "TreeMap"],
        "ready",
      ),
      L(
        "bst-deletion",
        "BST Deletion",
        "Οι τρεις περιπτώσεις διαγραφής και ο inorder successor.",
        ["διαγραφή", "BST", "successor", "predecessor", "lazy deletion", "tombstone"],
        "ready",
      ),
      L(
        "balanced-trees",
        "Balanced Trees",
        "AVL και Red-Black: περιστροφές για ύψος O(log n).",
        ["AVL", "red-black", "rotation", "περιστροφή", "ισορροπημένα", "TreeMap", "B-tree"],
        "ready",
      ),
      L(
        "tries",
        "Tries",
        "Prefix trees για λέξεις και autocomplete.",
        ["trie", "prefix tree", "πρόθεμα", "autocomplete", "λεξικό", "longest prefix match"],
        "ready",
      ),
      L(
        "segment-trees",
        "Segment Trees",
        "Ερωτήματα και ενημερώσεις εύρους σε O(log n).",
        [
          "δέντρο τμημάτων",
          "range query",
          "range sum",
          "range minimum",
          "lazy propagation",
          "άθροισμα εύρους",
          "Fenwick",
        ],
        "ready",
      ),
    ],
  },
  {
    id: "heaps",
    title: "Heaps",
    subtitle: "Γρήγορη πρόσβαση στο ελάχιστο ή μέγιστο",
    lessons: [
      L(
        "binary-heaps",
        "Binary Heaps",
        "Πλήρες δέντρο σε πίνακα με την ιδιότητα του heap.",
        ["σωρός", "min-heap", "max-heap", "sift up", "sift down", "PriorityQueue", "binary heap"],
        "ready",
      ),
      L(
        "building-a-heap",
        "Building a Heap",
        "Heapify σε O(n) — γιατί όχι O(n log n).",
        ["heapify", "build heap", "Floyd", "κατασκευή heap", "sift down", "O(n)"],
        "ready",
      ),
      L(
        "priority-queues",
        "Priority Queues",
        "Ουρές προτεραιότητας και PriorityQueue της Java.",
        [
          "ουρά προτεραιότητας",
          "PriorityQueue",
          "decrease-key",
          "lazy deletion",
          "σταθερότητα",
          "προσομοίωση γεγονότων",
          "comparator",
        ],
        "ready",
      ),
      L(
        "top-k",
        "Top-K Problems",
        "Τα k μεγαλύτερα με heap μεγέθους k.",
        [
          "k μεγαλύτερα",
          "top k",
          "k-οστό μεγαλύτερο",
          "συχνότερα στοιχεία",
          "ροή δεδομένων",
          "heapq.nlargest",
        ],
        "ready",
      ),
      L(
        "median-of-a-stream",
        "Median of a Stream",
        "Διάμεσος με δύο heaps.",
        [
          "διάμεσος",
          "median",
          "δύο heaps",
          "running median",
          "εκατοστημόριο",
          "p99",
          "εξισορρόπηση",
        ],
        "ready",
      ),
      L(
        "heap-sort",
        "Heap Sort",
        "Ταξινόμηση O(n log n) επί τόπου.",
        [
          "ταξινόμηση σωρού",
          "heapsort",
          "φράχτης",
          "επί τόπου",
          "σταθερή ταξινόμηση",
          "stable",
          "introsort",
        ],
        "ready",
      ),
    ],
  },
  {
    id: "graphs",
    title: "Graphs",
    subtitle: "Κόμβοι, ακμές και διαδρομές",
    lessons: [
      L(
        "graph-representation",
        "Graph Representation",
        "Adjacency list και adjacency matrix.",
        [
          "γράφος",
          "γράφοι",
          "λίστα γειτνίασης",
          "πίνακας γειτνίασης",
          "adjacency list",
          "adjacency matrix",
          "κόμβοι",
          "ακμές",
          "γείτονες",
          "βαθμός",
          "κατευθυνόμενος",
          "βάρη",
        ],
        "ready",
      ),
      L(
        "breadth-first-search",
        "Breadth-First Search",
        "Διάσχιση κατά επίπεδα με queue.",
        [
          "BFS",
          "κατά πλάτος",
          "αναζήτηση κατά πλάτος",
          "ουρά",
          "απόσταση",
          "συντομότερη διαδρομή χωρίς βάρη",
          "γονιός",
          "πλέγμα",
          "λαβύρινθος",
          "multi-source BFS",
        ],
        "ready",
      ),
      L("depth-first-search", "Depth-First Search", "Διάσχιση σε βάθος με stack ή αναδρομή.", [
        "DFS",
        "κατά βάθος",
      ]),
      L(
        "connected-components",
        "Connected Components",
        "Εύρεση των ανεξάρτητων «νησιών» ενός γράφου.",
        ["συνεκτικές συνιστώσες"],
      ),
      L("cycle-detection", "Cycle Detection", "Κύκλοι σε directed και undirected γράφους.", [
        "ανίχνευση κύκλων",
      ]),
      L("topological-sort", "Topological Sort", "Γραμμική διάταξη DAG: Kahn και DFS.", [
        "τοπολογική ταξινόμηση",
        "DAG",
        "Kahn",
      ]),
      L(
        "strongly-connected-components",
        "Strongly Connected Components",
        "Αλγόριθμοι Kosaraju και Tarjan.",
        ["SCC", "Kosaraju", "Tarjan"],
      ),
      L("shortest-paths", "Shortest Paths", "Ο αλγόριθμος του Dijkstra.", [
        "συντομότερη διαδρομή",
        "Dijkstra",
      ]),
      L("bellman-ford", "Bellman–Ford", "Συντομότερες διαδρομές με αρνητικά βάρη.", [
        "αρνητικά βάρη",
        "Bellman Ford",
      ]),
      L("floyd-warshall", "Floyd–Warshall", "Συντομότερες διαδρομές για όλα τα ζεύγη.", [
        "all pairs",
        "Floyd Warshall",
      ]),
      L("union-find", "Union-Find", "Disjoint sets με path compression.", ["DSU", "disjoint set"]),
      L("minimum-spanning-trees", "Minimum Spanning Trees", "Ο αλγόριθμος του Kruskal.", [
        "MST",
        "Kruskal",
        "ελάχιστο συνδετικό δέντρο",
      ]),
      L("prims-algorithm", "Prim’s Algorithm", "MST που μεγαλώνει από έναν κόμβο.", ["Prim"]),
    ],
  },
  {
    id: "searching-sorting",
    title: "Searching & Sorting",
    subtitle: "Αναζήτηση και ταξινόμηση",
    lessons: [
      L(
        "binary-search",
        "Binary Search",
        "Υποδιπλασιασμός του χώρου αναζήτησης σε ταξινομημένα δεδομένα.",
        ["δυαδική αναζήτηση"],
      ),
      L(
        "binary-search-on-answer",
        "Binary Search on the Answer",
        "Δυαδική αναζήτηση πάνω στο εύρος της απάντησης.",
        ["monotonic predicate"],
      ),
      L("simple-sorts", "Simple Sorts", "Bubble, selection και insertion sort.", [
        "bubble sort",
        "selection sort",
        "insertion sort",
        "ταξινόμηση",
      ]),
      L("merge-sort", "Merge Sort", "Ταξινόμηση divide & conquer σε O(n log n).", [
        "ταξινόμηση συγχώνευσης",
      ]),
      L("quick-sort", "Quick Sort", "Partitioning γύρω από ένα pivot.", [
        "γρήγορη ταξινόμηση",
        "partition",
        "pivot",
      ]),
      L("quickselect", "Quickselect", "Το k-οστό στοιχείο σε μέσο χρόνο O(n).", ["k-th element"]),
      L("counting-radix-sort", "Counting & Radix Sort", "Ταξινόμηση χωρίς συγκρίσεις.", [
        "counting sort",
        "radix sort",
      ]),
      L(
        "stability-and-limits",
        "Stability & the Sorting Limit",
        "Σταθερότητα και το κάτω φράγμα Ω(n log n).",
        ["σταθερότητα", "lower bound"],
      ),
    ],
  },
  {
    id: "greedy",
    title: "Greedy Algorithms",
    subtitle: "Η τοπικά καλύτερη επιλογή",
    lessons: [
      L(
        "interval-scheduling",
        "Interval Scheduling",
        "Μέγιστος αριθμός μη επικαλυπτόμενων διαστημάτων.",
        ["άπληστοι", "greedy", "χρονοπρογραμματισμός"],
      ),
      L("huffman-coding", "Huffman Coding", "Βέλτιστη συμπίεση προθεμάτων.", [
        "Huffman",
        "συμπίεση",
      ]),
      L("when-greedy-fails", "When Greedy Fails", "Πότε η άπληστη επιλογή δεν είναι βέλτιστη.", [
        "αντιπαράδειγμα",
      ]),
    ],
  },
  {
    id: "backtracking",
    title: "Backtracking",
    subtitle: "Συστηματική εξερεύνηση επιλογών",
    lessons: [
      L("subsets", "Subsets", "Όλα τα υποσύνολα: επιλέγω ή όχι κάθε στοιχείο.", [
        "υποσύνολα",
        "power set",
        "οπισθοδρόμηση",
      ]),
      L("permutations", "Permutations", "Όλες οι διατάξεις με swap ή used-array.", ["μεταθέσεις"]),
      L("n-queens", "N-Queens", "Τοποθέτηση βασιλισσών με pruning.", ["βασίλισσες", "pruning"]),
      L("maze", "Solving a Maze", "Εύρεση διαδρομής σε λαβύρινθο.", ["λαβύρινθος"]),
    ],
  },
  {
    id: "dynamic-programming",
    title: "Dynamic Programming",
    subtitle: "Επαναχρησιμοποίηση υπο-λύσεων",
    lessons: [
      L("memoization", "Memoization", "Top-down DP: αναδρομή με cache.", [
        "δυναμικός προγραμματισμός",
        "DP",
        "top-down",
      ]),
      L("tabulation", "Tabulation", "Bottom-up DP: γεμίζοντας πίνακα.", ["bottom-up"]),
      L("grid-paths", "Grid Paths", "Μετρώντας διαδρομές σε πλέγμα.", ["μονοπάτια πλέγματος"]),
      L("knapsack", "Knapsack", "0/1 Knapsack και ανακατασκευή λύσης.", ["σακίδιο"]),
      L("coin-change", "Coin Change", "Ελάχιστα κέρματα και πλήθος τρόπων.", ["κέρματα"]),
      L(
        "longest-increasing-subsequence",
        "Longest Increasing Subsequence",
        "LIS σε O(n²) και O(n log n).",
        ["LIS", "αύξουσα υπακολουθία"],
      ),
      L("sequences", "Sequences", "Longest Common Subsequence.", ["LCS", "κοινή υπακολουθία"]),
      L("edit-distance", "Edit Distance", "Απόσταση Levenshtein.", [
        "Levenshtein",
        "απόσταση επεξεργασίας",
      ]),
    ],
  },
  {
    id: "bit-manipulation",
    title: "Bit Manipulation",
    subtitle: "Δουλεύοντας με bits",
    lessons: [
      L("bits-and-masks", "Bits & Masks", "Δυαδική αναπαράσταση, AND, OR, XOR, shifts.", [
        "bits",
        "bitwise",
        "μάσκες",
      ]),
      L("bit-tricks", "Bit Tricks", "Κλασικά κόλπα: power of two, lowest set bit.", ["κόλπα"]),
      L("bitsets", "Bitsets", "Σύνολα ως bits και DP με bitmasks.", ["BitSet", "bitmask DP"]),
    ],
  },
  {
    id: "complexity-theory",
    title: "Complexity Theory",
    subtitle: "Τα όρια του υπολογίσιμου σε λογικό χρόνο",
    lessons: [
      L("p-vs-np", "P vs NP", "P, NP, NP-complete και τι σημαίνουν στην πράξη.", [
        "NP-complete",
        "NP-hard",
        "θεωρία πολυπλοκότητας",
      ]),
    ],
  },
];

/** Flattened lessons in study order, each with a back-reference to its section. */
export const LESSONS: LessonRef[] = SECTIONS.flatMap((section) =>
  section.lessons.map((l) => ({ ...l, section })),
).map((l, index) => ({ ...l, index }));

const byId = new Map(LESSONS.map((l) => [l.id, l]));

export function getLesson(id: string): LessonRef | undefined {
  return byId.get(id);
}

export const READY_LESSONS = LESSONS.filter((l) => l.status === "ready");

/** Previous / next *ready* lesson in study order. */
export function getNeighbors(id: string): { prev?: LessonRef; next?: LessonRef } {
  const i = READY_LESSONS.findIndex((l) => l.id === id);
  if (i < 0) return {};
  return { prev: READY_LESSONS[i - 1], next: READY_LESSONS[i + 1] };
}

/** Study modes of a lesson. "" is the default visual workspace at /learn/<id>/. */
export const LESSON_TABS = [
  { id: "", label: "Οπτική εκμάθηση", short: "Οπτική" },
  { id: "theory", label: "Αναλυτική θεωρία", short: "Θεωρία" },
  { id: "playground", label: "Εργαστήριο", short: "Εργαστήριο" },
  { id: "practice", label: "Εξάσκηση", short: "Εξάσκηση" },
  { id: "notes", label: "Σημειώσεις μου", short: "Σημειώσεις" },
] as const;

export type LessonTab = (typeof LESSON_TABS)[number]["id"];
/** Tabs whose content is an MDX file in src/content/lessons/<id>/<tab>.mdx. */
export const CONTENT_TABS = ["theory", "playground", "practice"] as const;
export type ContentTab = (typeof CONTENT_TABS)[number];

/**
 * URL of a lesson location.
 * - ""/undefined → visual workspace; "step-3" → visual workspace at step 3
 * - "notes" → notes tab; "theory", "playground", "practice" → that tab
 * - "theory/some-heading" → heading inside a tab
 * - a bare heading slug (older bookmarks) → the theory tab
 */
export function lessonHref(id: string, anchor?: string): string {
  const base = `/learn/${id}/`;
  if (!anchor) return base;
  if (/^step-\d+$/.test(anchor)) return `${base}#${anchor}`;
  if (anchor === "notes" || (CONTENT_TABS as readonly string[]).includes(anchor))
    return `${base}${anchor}/`;
  const slash = anchor.indexOf("/");
  if (slash > 0) return `${base}${anchor.slice(0, slash)}/#${anchor.slice(slash + 1)}`;
  return `${base}theory/#${anchor}`;
}

import type { CodeSample } from "@/lib/code/types";

/**
 * Merge intervals and meeting rooms. Markers: mg-* (merge), rm-* (rooms sweep).
 */
export const intervalsCode: CodeSample = {
  java: `
// Συγχώνευση κλειστών διαστημάτων: O(n log n)
static List<int[]> merge(int[][] in) { //@mg-begin
    Arrays.sort(in, Comparator.comparingInt(a -> a[0]));  // κατά αρχή //@mg-sort
    List<int[]> out = new ArrayList<>();
    int[] run = in[0].clone();                            // τρέχον τμήμα //@mg-start
    for (int k = 1; k < in.length; k++) {
        if (in[k][0] <= run[1]) {                         // επικάλυψη (ή ακουμπά)
            run[1] = Math.max(run[1], in[k][1]);          // τέντωσε //@mg-overlap
        } else {
            out.add(run);                                 // κενό: κλείσε το τμήμα
            run = in[k].clone();                          // και ξεκίνα νέο //@mg-gap
        }
    }
    out.add(run);                                         // το τελευταίο τμήμα //@mg-done
    return out;
} //@mg-end

// Πόσες αίθουσες: σάρωση γεγονότων (τέλη πριν από αρχές)
static int rooms(int[][] in) { //@rm-begin
    int n = in.length, open = 0, max = 0;
    int[] starts = new int[n], ends = new int[n];
    for (int k = 0; k < n; k++) { starts[k] = in[k][0]; ends[k] = in[k][1]; }
    Arrays.sort(starts); Arrays.sort(ends);
    for (int i = 0, j = 0; i < n; ) {
        if (starts[i] < ends[j]) {                        // ξεκινά συνάντηση
            open++; i++; //@rm-open
            max = Math.max(max, open); //@rm-peak
        } else { open--; j++; }                           // τελειώνει συνάντηση //@rm-close
    }
    return max;
} //@rm-end`,
  python: `
# Συγχώνευση κλειστών διαστημάτων: O(n log n)
def merge(intervals):  #@mg-begin
    intervals = sorted(intervals)  # κατά αρχή  #@mg-sort
    out = []
    run = list(intervals[0])  #@mg-start
    for s, e in intervals[1:]:
        if s <= run[1]:
            run[1] = max(run[1], e)  #@mg-overlap
        else:
            out.append(run)
            run = [s, e]  #@mg-gap
    out.append(run)  #@mg-done
    return out  #@mg-end

# Πόσες αίθουσες: σάρωση γεγονότων
def rooms(intervals):  #@rm-begin
    events = sorted([(s, 1) for s, _ in intervals] + [(e, -1) for _, e in intervals])
    open_ = best = 0
    for t, d in events:  # στην ίδια στιγμή, το -1 έρχεται πρώτο
        open_ += d  #@rm-open,rm-close
        best = max(best, open_)  #@rm-peak
    return best  #@rm-end`,
  typescript: `
// Συγχώνευση κλειστών διαστημάτων: O(n log n)
function merge(input: [number, number][]): [number, number][] { //@mg-begin
  const xs = [...input].sort((a, b) => a[0] - b[0]); //@mg-sort
  const out: [number, number][] = [];
  let run: [number, number] = [...xs[0]]; //@mg-start
  for (const [s, e] of xs.slice(1)) {
    if (s <= run[1]) run[1] = Math.max(run[1], e); //@mg-overlap
    else { out.push(run); run = [s, e]; } //@mg-gap
  }
  out.push(run); //@mg-done
  return out;
} //@mg-end

// Πόσες αίθουσες: σάρωση γεγονότων
function rooms(input: [number, number][]): number { //@rm-begin
  const ev = input.flatMap(([s, e]) => [[s, 1], [e, -1]] as [number, number][])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]); // τέλη πριν από αρχές
  let open = 0, best = 0;
  for (const [, d] of ev) {
    open += d; //@rm-open,rm-close
    best = Math.max(best, open); //@rm-peak
  }
  return best;
} //@rm-end`,
  pseudocode: `
merge(I): //@mg-begin
    ταξινόμησε το I κατά αρχή //@mg-sort
    run ← I[0] //@mg-start
    για κάθε [s, e] από το I[1] και μετά:
        αν s ≤ run.end: run.end ← max(run.end, e) //@mg-overlap
        αλλιώς: κράτα το run· run ← [s, e] //@mg-gap
    κράτα το τελευταίο run //@mg-done,mg-end

rooms(I): //@rm-begin
    γεγονότα: (s, +1) και (e, −1), ταξινομημένα κατά χρόνο, τα −1 πρώτα
    open ← 0;  max ← 0
    για κάθε γεγονός:
        open ← open + δ //@rm-open,rm-close
        max ← max(max, open) //@rm-peak
    επίστρεψε max //@rm-end`,
};

/**
 * Growth functions for the common complexity classes, plus helpers to compare them.
 * All functions are defined for n ≥ 1. log means log₂ (the base only changes a constant factor).
 */
export type GrowthId = "1" | "logn" | "n" | "nlogn" | "n2" | "2n" | "nfact";

export interface GrowthClass {
  id: GrowthId;
  label: string;
  name: string;
  /** Exact value (may be Infinity for huge n). */
  f(n: number): number;
  /** log₁₀ of f(n): finite even when f(n) overflows (used for log-scale charts). */
  log10f(n: number): number;
  example: string;
}

const LOG10_2 = Math.log10(2);

/** log₁₀(n!) via summation (exact enough and never overflows). */
export function log10Factorial(n: number): number {
  let s = 0;
  for (let k = 2; k <= n; k++) s += Math.log10(k);
  return s;
}

export function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0)
    throw new RangeError("factorial: n must be a non-negative integer");
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r; // becomes Infinity past 170!
}

export const GROWTH: GrowthClass[] = [
  {
    id: "1",
    label: "O(1)",
    name: "constant",
    f: () => 1,
    log10f: () => 0,
    example: "Πρόσβαση σε a[i], push σε stack, get σε HashMap (κατά μέσο όρο)",
  },
  {
    id: "logn",
    label: "O(log n)",
    name: "logarithmic",
    f: (n) => Math.log2(n),
    log10f: (n) => (n <= 1 ? -Infinity : Math.log10(Math.log2(n))),
    example: "Binary search, αναζήτηση σε ισορροπημένο BST / TreeMap",
  },
  {
    id: "n",
    label: "O(n)",
    name: "linear",
    f: (n) => n,
    log10f: (n) => Math.log10(n),
    example: "Άθροισμα πίνακα, γραμμική αναζήτηση, ArrayList.contains",
  },
  {
    id: "nlogn",
    label: "O(n log n)",
    name: "linearithmic",
    f: (n) => n * Math.log2(n),
    log10f: (n) => (n <= 1 ? -Infinity : Math.log10(n) + Math.log10(Math.log2(n))),
    example: "Merge sort, heap sort, Collections.sort / Arrays.sort σε αντικείμενα",
  },
  {
    id: "n2",
    label: "O(n²)",
    name: "quadratic",
    f: (n) => n * n,
    log10f: (n) => 2 * Math.log10(n),
    example: "Διπλό loop σε όλα τα ζεύγη, bubble/insertion sort",
  },
  {
    id: "2n",
    label: "O(2ⁿ)",
    name: "exponential",
    f: (n) => 2 ** n,
    log10f: (n) => n * LOG10_2,
    example: "Όλα τα υποσύνολα, αφελής αναδρομική Fibonacci",
  },
  {
    id: "nfact",
    label: "O(n!)",
    name: "factorial",
    f: (n) => factorial(Math.round(n)),
    log10f: (n) => log10Factorial(Math.round(n)),
    example: "Όλες οι μεταθέσεις, brute-force Travelling Salesman",
  },
];

export function growthById(id: GrowthId): GrowthClass {
  const g = GROWTH.find((x) => x.id === id);
  if (!g) throw new Error(`unknown growth id ${id}`);
  return g;
}

const SUP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "-": "⁻",
};

/** Human-friendly number: 1 234 / 1,2 × 10⁹ / ≈ 10^(1234). Greek decimal comma. */
export function formatCount(v: number, log10?: number): string {
  const l = log10 ?? (v > 0 ? Math.log10(v) : 0);
  if (!Number.isFinite(l) || l < 0)
    return v <= 0 || !Number.isFinite(v) ? "0" : v.toFixed(2).replace(".", ",");
  if (l < 6) {
    const rounded = Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : Math.round(v * 10) / 10;
    return rounded.toLocaleString("el-GR");
  }
  const exp = Math.floor(l);
  const mant = 10 ** (l - exp);
  const expStr = String(exp)
    .split("")
    .map((c) => SUP[c])
    .join("");
  return `${mant.toFixed(1).replace(".", ",")} × 10${expStr}`;
}

/**
 * Rough wall-clock estimate assuming ~10⁸ simple operations per second
 * (a common rule of thumb for compiled code, deliberately approximate).
 */
export const OPS_PER_SECOND = 1e8;

export function formatDuration(log10Ops: number): string {
  const log10Sec = log10Ops - Math.log10(OPS_PER_SECOND);
  if (!Number.isFinite(log10Sec)) return "—";
  const sec = 10 ** log10Sec;
  if (log10Sec < -6) return "< 1 μs";
  if (sec < 1e-3) return `${Math.round(sec * 1e6)} μs`;
  if (sec < 1) return `${Math.round(sec * 1e3)} ms`;
  if (sec < 60) return `${sec.toFixed(1).replace(".", ",")} s`;
  if (sec < 3600) return `${Math.round(sec / 60)} λεπτά`;
  if (sec < 86400) return `${Math.round(sec / 3600)} ώρες`;
  const years = log10Sec - Math.log10(31_557_600);
  if (years < 0) return `${Math.round(sec / 86400)} ημέρες`;
  if (years < 4) return `${Math.round(10 ** years)} χρόνια`;
  // Age of the universe ≈ 1.38 × 10¹⁰ years.
  return years > 10.14
    ? "περισσότερο από την ηλικία του σύμπαντος"
    : `${formatCount(10 ** years, years)} χρόνια`;
}

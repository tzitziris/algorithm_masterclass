import { arraysSearchText } from "./arrays";
import { bigOSearchText } from "./big-o";
import { dcSearchText } from "./divide-and-conquer";
import { dynSearchText } from "./dynamic-arrays";
import { msSearchText } from "./maximum-subarray";
import { kmpSearchText } from "./kmp";
import { dlSearchText } from "./doubly-linked-lists";
import { fsSearchText } from "./fast-slow";
import { revSearchText } from "./reversing-a-list";
import { mergeSearchText } from "./merge-sorted-lists";
import { lruSearchText } from "./lru-cache";
import { stackSearchText } from "./stacks";
import { bbSearchText } from "./balanced-brackets";
import { queueSearchText } from "./queues";
import { rbSearchText } from "./circular-buffer";
import { dequeSearchText } from "./deques";
import { monotonicStackSearchText } from "./monotonic-stack";
import { mqSearchText } from "./monotonic-queue";
import { rsSearchText } from "./resizing";
import { bstSearchText } from "./binary-search-trees";
import { deletionSearchText } from "./bst-deletion";
import { balancedSearchText } from "./balanced-trees";
import { trieSearchText } from "./tries";
import { segSearchText } from "./segment-trees";
import { heapSearchText } from "./binary-heaps";
import { buildSearchText } from "./building-a-heap";
import { pqSearchText } from "./priority-queues";
import { medianSearchText } from "./median-of-a-stream";
import { sortSearchText } from "./heap-sort";
import { repSearchText } from "./graph-representation";
import { bfsSearchText } from "./breadth-first-search";
import { topkSearchText } from "./top-k";
import { lcaSearchText } from "./lowest-common-ancestor";
import { ttSearchText } from "./tree-traversals";
import { btSearchText } from "./binary-trees";
import { bfSearchText } from "./bloom-filters";
import { smSearchText } from "./sets-and-maps";
import { chSearchText } from "./collision-handling";
import { htSearchText } from "./hash-tables";
import { llSearchText } from "./linked-lists";
import { mxSearchText } from "./matrices";
import { miSearchText } from "./merge-intervals";
import { pmSearchText } from "./pattern-matching";
import { memorySearchText } from "./memory";
import { psSearchText } from "./prefix-sums";
import { recursionSearchText } from "./recursion";
import { swSearchText } from "./sliding-window";
import { tpSearchText } from "./two-pointers";

/** Plain text of each lesson's visual steps (for the offline search index). */
export const VISUAL_SEARCH: Record<string, () => { title: string; text: string }[]> = {
  "big-o": bigOSearchText,
  memory: memorySearchText,
  recursion: recursionSearchText,
  "divide-and-conquer": dcSearchText,
  arrays: arraysSearchText,
  "dynamic-arrays": dynSearchText,
  "two-pointers": tpSearchText,
  "sliding-window": swSearchText,
  "prefix-sums": psSearchText,
  "maximum-subarray": msSearchText,
  "merge-intervals": miSearchText,
  "pattern-matching": pmSearchText,
  kmp: kmpSearchText,
  matrices: mxSearchText,
  "linked-lists": llSearchText,
  "doubly-linked-lists": dlSearchText,
  "fast-slow": fsSearchText,
  "reversing-a-list": revSearchText,
  "merge-sorted-lists": mergeSearchText,
  "lru-cache": lruSearchText,
  stacks: stackSearchText,
  "balanced-brackets": bbSearchText,
  queues: queueSearchText,
  "circular-buffer": rbSearchText,
  deques: dequeSearchText,
  "monotonic-stack": monotonicStackSearchText,
  "monotonic-queue": mqSearchText,
  "hash-tables": htSearchText,
  "collision-handling": chSearchText,
  resizing: rsSearchText,
  "sets-and-maps": smSearchText,
  "bloom-filters": bfSearchText,
  "binary-trees": btSearchText,
  "tree-traversals": ttSearchText,
  "lowest-common-ancestor": lcaSearchText,
  "binary-search-trees": bstSearchText,
  "bst-deletion": deletionSearchText,
  "balanced-trees": balancedSearchText,
  tries: trieSearchText,
  "segment-trees": segSearchText,
  "binary-heaps": heapSearchText,
  "building-a-heap": buildSearchText,
  "priority-queues": pqSearchText,
  "top-k": topkSearchText,
  "median-of-a-stream": medianSearchText,
  "heap-sort": sortSearchText,
  "graph-representation": repSearchText,
  "breadth-first-search": bfsSearchText,
};

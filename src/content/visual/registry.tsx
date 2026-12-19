import type { ComponentType } from "react";
import { ArraysVisual } from "./ArraysVisual";
import { BigOVisual } from "./BigOVisual";
import { DivideVisual } from "./DivideVisual";
import { DynamicVisual } from "./DynamicVisual";
import { FastSlowVisual } from "./FastSlowVisual";
import { IntervalsVisual } from "./IntervalsVisual";
import { ResizingVisual } from "./ResizingVisual";
import { BinaryTreesVisual } from "./BinaryTreesVisual";
import { BloomVisual } from "./BloomVisual";
import { SetsMapsVisual } from "./SetsMapsVisual";
import { BstVisual } from "./BstVisual";
import { DeletionVisual } from "./DeletionVisual";
import { BalancedVisual } from "./BalancedVisual";
import { TrieVisual } from "./TrieVisual";
import { SegVisual } from "./SegVisual";
import { HeapVisual } from "./HeapVisual";
import { BuildVisual } from "./BuildVisual";
import { PQVisual } from "./PQVisual";
import { MedianVisual } from "./MedianVisual";
import { SortVisual } from "./SortVisual";
import { RepVisual } from "./RepVisual";
import { BfsVisual } from "./BfsVisual";
import { TopKVisual } from "./TopKVisual";
import { LcaVisual } from "./LcaVisual";
import { TraversalsVisual } from "./TraversalsVisual";
import { CollisionVisual } from "./CollisionVisual";
import { HashTablesVisual } from "./HashTablesVisual";
import { KmpVisual } from "./KmpVisual";
import { DListVisual } from "./DListVisual";
import { ListVisual } from "./ListVisual";
import { LRUVisual } from "./LRUVisual";
import { MatricesVisual } from "./MatricesVisual";
import { MaxSubarrayVisual } from "./MaxSubarrayVisual";
import { MemoryVisual } from "./MemoryVisual";
import { MergeListsVisual } from "./MergeListsVisual";
import { PatternVisual } from "./PatternVisual";
import { PrefixVisual } from "./PrefixVisual";
import { RecursionVisual } from "./RecursionVisual";
import { ReverseVisual } from "./ReverseVisual";
import { SlidingWindowVisual } from "./SlidingWindowVisual";
import { StacksVisual } from "./StacksVisual";
import { BracketsVisual } from "./BracketsVisual";
import { QueuesVisual } from "./QueuesVisual";
import { RingVisual } from "./RingVisual";
import { DequesVisual } from "./DequesVisual";
import { MonotonicStackVisual } from "./MonotonicStackVisual";
import { MonotonicQueueVisual } from "./MonotonicQueueVisual";
import { TwoPointersVisual } from "./TwoPointersVisual";

/**
 * Visual workspace of each lesson (the default "Οπτική εκμάθηση" tab).
 * Every ready lesson must register one (a unit test enforces it).
 */
export const VISUALS: Record<string, ComponentType> = {
  "big-o": BigOVisual,
  memory: MemoryVisual,
  recursion: RecursionVisual,
  "divide-and-conquer": DivideVisual,
  arrays: ArraysVisual,
  "dynamic-arrays": DynamicVisual,
  "two-pointers": TwoPointersVisual,
  "sliding-window": SlidingWindowVisual,
  "prefix-sums": PrefixVisual,
  "maximum-subarray": MaxSubarrayVisual,
  "merge-intervals": IntervalsVisual,
  "pattern-matching": PatternVisual,
  kmp: KmpVisual,
  matrices: MatricesVisual,
  "linked-lists": ListVisual,
  "doubly-linked-lists": DListVisual,
  "fast-slow": FastSlowVisual,
  "reversing-a-list": ReverseVisual,
  "merge-sorted-lists": MergeListsVisual,
  "lru-cache": LRUVisual,
  stacks: StacksVisual,
  "balanced-brackets": BracketsVisual,
  queues: QueuesVisual,
  "circular-buffer": RingVisual,
  deques: DequesVisual,
  "monotonic-stack": MonotonicStackVisual,
  "monotonic-queue": MonotonicQueueVisual,
  "hash-tables": HashTablesVisual,
  "collision-handling": CollisionVisual,
  resizing: ResizingVisual,
  "sets-and-maps": SetsMapsVisual,
  "bloom-filters": BloomVisual,
  "binary-trees": BinaryTreesVisual,
  "tree-traversals": TraversalsVisual,
  "lowest-common-ancestor": LcaVisual,
  "binary-search-trees": BstVisual,
  "bst-deletion": DeletionVisual,
  "balanced-trees": BalancedVisual,
  tries: TrieVisual,
  "segment-trees": SegVisual,
  "binary-heaps": HeapVisual,
  "building-a-heap": BuildVisual,
  "priority-queues": PQVisual,
  "top-k": TopKVisual,
  "median-of-a-stream": MedianVisual,
  "heap-sort": SortVisual,
  "graph-representation": RepVisual,
  "breadth-first-search": BfsVisual,
};

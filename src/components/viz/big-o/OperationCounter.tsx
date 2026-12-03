import { binarySearchCode, duplicatePairCode, firstCode, sumCode } from "@/content/code/big-o";
import { highlightSample } from "@/lib/code/highlight";
import { OperationCounterClient, type AlgoKey } from "./OperationCounterClient";

/** Server wrapper: highlights the four implementations at build time. */
export async function OperationCounter({ initial, only }: { initial?: AlgoKey; only?: AlgoKey[] }) {
  const [first, binary, sum, pairs] = await Promise.all([
    highlightSample(firstCode),
    highlightSample(binarySearchCode),
    highlightSample(sumCode),
    highlightSample(duplicatePairCode),
  ]);
  return (
    <OperationCounterClient code={{ first, binary, sum, pairs }} initial={initial} only={only} />
  );
}

"use client";

import { BarRows } from "@/components/viz/iso/BarRows";
import type { LoadProfile } from "@/lib/algorithms/collision-handling/collisions";

/**
 * LoadScene: one column per bucket, as tall as an unsuccessful search that
 * starts there. Probing behind, chains in front, same keys and same scale.
 */
export function LoadScene({
  profile,
  testId = "load-scene",
}: {
  profile: LoadProfile;
  testId?: string;
}) {
  const m = profile.probe.length;
  const pMax = Math.max(...profile.probe);
  const cMax = Math.max(...profile.chain);
  const pAt = profile.probe.indexOf(pMax);
  const cAt = profile.chain.indexOf(cMax);
  const keys = profile.taken.filter(Boolean).length;
  return (
    <BarRows
      testId={testId}
      data={{ "data-keys": keys, "data-probe-max": pMax, "data-chain-max": cMax }}
      scale={m}
      front={4.3}
      label={`${keys} κλειδιά σε ${m} κάδους. Αποτυχημένη αναζήτηση: έως ${pMax} ματιές με probing, έως ${cMax} κόμβοι με αλυσίδες.`}
      rows={[
        {
          caption: "PROBING",
          values: profile.probe,
          roleOf: (k) => (k === pAt ? "over" : profile.taken[k] ? "read" : "plain"),
          tip: `${pMax} ματιές`,
          tipId: "probe-chip",
        },
        {
          caption: "ΑΛΥΣΙΔΕΣ",
          values: profile.chain,
          roleOf: (k) => (k === cAt ? "over" : "read"),
          tip: `${cMax} ${cMax === 1 ? "κόμβος" : "κόμβοι"}`,
          tipId: "chain-chip",
        },
      ]}
    />
  );
}

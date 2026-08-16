"use client";

import type { Insight } from "@/lib/insight";
import { fmtT, storiesFor } from "@/lib/insight";

/**
 * The spectrum, translated into two sentences — one per question, because
 * "hits harder" splits into force (A) and drift (D). Every number here is
 * read out of the computed spectrum; the sentences are templates around them.
 */
export function DemandVerdict({ insight }: { insight: Insight }) {
  const f = insight.force;
  const d = insight.drift;

  return (
    <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
      <p>
        <span className="font-medium text-foreground">
          Hits hardest in force
        </span>{" "}
        at Tn ≈ {fmtT(f.peakT)} s (~{storiesFor(f.peakT)} stories): A ={" "}
        {f.peak.toFixed(2)} g, {insight.forceAmp.toFixed(1)}× the ground&apos;s
        own peak acceleration. Top band Tn {fmtT(f.lo)}–{fmtT(f.hi)} s (~
        {storiesFor(f.lo)}–{storiesFor(f.hi)} stories).
      </p>
      {d.edgeLimited ? (
        <p>
          <span className="font-medium text-foreground">Drift</span> keeps
          growing with flexibility across the whole range — D reaches{" "}
          {insight.dEnd.toFixed(0)} cm by Tn = {insight.maxT.toFixed(0)} s.
          That is not a danger band: very flexible buildings approach the
          ground&apos;s own peak displacement while their forces fall away
          (Chopra §6.8).
        </p>
      ) : (
        <p>
          <span className="font-medium text-foreground">
            Hits hardest in drift
          </span>{" "}
          at Tn {fmtT(d.lo)}–{fmtT(d.hi)} s (~{storiesFor(d.lo)}–
          {storiesFor(d.hi)} stories): D up to {d.peak.toFixed(0)} cm — the
          demand concentrates there instead of growing with height.
        </p>
      )}
    </div>
  );
}

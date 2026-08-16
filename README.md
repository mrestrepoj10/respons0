# Response Spectrum Lab

Interactive companion to Chopra, *Dynamics of Structures* (5th ed. SI), chapter 6 —
how one ground motion strikes buildings of different natural periods differently,
and how the earthquake **response spectrum** summarizes the peak response of every
possible building in a single curve.

```
pnpm install
pnpm dev        # http://localhost:3000
```

## What it shows

Three instruments, stacked in the order the concept is built (Chopra Fig. 6.6.1):

1. **Ground acceleration üg(t)** — playable/scrubbable record.
2. **Five SDF buildings** (Tn = 0.2 … 3 s) swaying with their *computed*
   deformation response u(t). Click to select, slider to retune.
3. **Response spectrum** (D / V / A tabs) with the five buildings as dots, and
   the selected building's full history u(t) whose peak *is* its spectrum point.

Ground motions: **El Centro 1940** (real record), a **soft-soil harmonic** in the
manner of Mexico City 1985 / SCT (resonance at the 2 s site period), and a
**near-fault pulse** in the manner of Northridge 1994 / Rinaldi.

## Which buildings does it hit hardest?

The spectrum answers this, but only if you read it correctly — so the app states
the answer in three places, all computed from the spectrum arrays
(`src/lib/insight.ts`), never asserted:

- a **verdict line** per motion, under the record;
- a **shaded band** on the spectrum;
- a **badge** on each building ("peak force demand", "barely responds", …).

"Hits harder" is deliberately two questions (Chopra §6.8). Force demand is read
from **A** (base shear = (A/g)·w) and drift demand from **D**, reported
separately — a single score built from D alone would name every quake a
skyscraper-killer, since D grows with period for almost any motion. Bands are
extracted from a lightly smoothed spectrum (the reason design spectra are smooth,
§6.9) while the number shown stays the raw maximum; a band that runs to the edge
of the computed period range is flagged `edgeLimited` and never painted as a
danger zone — for D that region is the displacement-sensitive plateau where the
structure approaches the ground's own displacement, not a hazard.

These are relative demand comparisons across building classes for the same quake
— what a spectrum encodes, assuming similar strength per unit weight — **not**
damage predictions, which would need capacity, yielding and real inventory.

## Physics & validation

- Model: linear elastic SDF, `ü + 2ζωn·u̇ + ωn²·u = −üg(t)` (Chopra Eq. 6.2.1).
  Response depends only on (Tn, ζ) — that fact is the entire data model.
- Solver: piecewise-exact method (Chopra §5.2, Table 5.2.1) — exact for linear
  systems at any Δt, unconditionally stable. `src/lib/sdof.ts`.
- Record: the exact El Centro digitization tabulated in Chopra Appendix 6
  (1559 ordinates, Δt = 0.02 s, peak 0.31882g). `src/lib/elcentro.ts`.
- Validation: reproduces the book's Fig. 6.6.1 values — D = 6.79 / 15.15 /
  18.96 cm at Tn = 0.5 / 1 / 2 s, ζ = 2% — to the last digit, and the analytic
  resonance amplification Rd = 1/2ζ for harmonic excitation.

## Scope (deliberate)

Linear elastic response only: no yielding (Chopra ch. 7), no MDOF modal analysis
(ch. 13), no soil–structure interaction. Story counts are the Tn ≈ 0.1N rule of
thumb, for the cartoon only. Pseudo-acceleration A (= ωn²D) is used throughout;
A/g is the base shear coefficient.

## Stack

Next.js (App Router) · Tailwind v4 · shadcn/ui (Base UI) · hand-rolled SVG
charts · next-themes. No chart library, no math library — the solver is ~40
lines and the charts are polylines.

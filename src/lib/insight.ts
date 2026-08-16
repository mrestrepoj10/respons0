/**
 * Turning the spectrum into a verdict — carefully.
 *
 * Everything here is *derived from the computed spectrum arrays*, never
 * asserted: peak locations by argmax, bands by a threshold walk, and
 * amplification as a ratio of computed ordinates. Two honesty rules:
 *
 * 1. "Hits harder" is two different questions (Chopra §6.8). Force demand is
 *    read from the pseudo-acceleration A (base shear = (A/g)·w); drift demand
 *    from the deformation D. A single score built from D alone would name
 *    every quake a skyscraper-killer, because D grows with period for almost
 *    any motion. So the insight is always two-sided: a force band and a drift
 *    band, reported separately.
 *
 * 2. D's growth means its "peak" can simply be the edge of the computed
 *    period range rather than a real concentration of demand. When the band
 *    runs into the domain edge (`edgeLimited`), the UI must not paint a
 *    danger band — the theory-true statement there is that D approaches the
 *    peak ground displacement as Tn → ∞ (§6.8), not that tall buildings are
 *    doomed.
 *
 * The 70% threshold is a presentation choice ("within 30% of the spectral
 * peak"), not a code or textbook definition — labeled as such in the UI.
 */

import type { Spectrum } from "./sdof";

export const BAND_FRAC = 0.7;

export interface Band {
  lo: number;
  hi: number;
  peakT: number;
  /** Peak spectral ordinate, in the quantity's own unit (cm, cm/s, or g). */
  peak: number;
  /**
   * True when the band runs into the long-period edge of the computed range —
   * i.e. demand is still high at the last computed period, so the "band" is
   * an artifact of where we stopped computing, not a real concentration.
   */
  edgeLimited: boolean;
}

/** Centered moving average — light smoothing on the log-spaced grid. */
function smooth(ys: Float64Array, window: number): Float64Array {
  const half = window >> 1;
  const out = new Float64Array(ys.length);
  for (let i = 0; i < ys.length; i++) {
    let sum = 0;
    let n = 0;
    for (let j = Math.max(0, i - half); j <= Math.min(ys.length - 1, i + half); j++) {
      sum += ys[j];
      n++;
    }
    out[i] = sum / n;
  }
  return out;
}

/**
 * Top-demand band: the hull of periods where the *lightly smoothed* spectrum
 * is ≥ frac·(smoothed max).
 *
 * Two deliberate choices, both taken from how the chapter itself handles the
 * same problems:
 *
 * - Smoothing before extraction: the raw spectrum's jaggedness is a property
 *   of one excitation, not of the demand pattern (§6.9 — the reason design
 *   spectra are smooth). Without it, a single-point spike names a band like
 *   "Tn 0.15–0.20 s" while A is within 30% of peak across half a decade.
 *   The reported `peak` is still the raw maximum within the hull — smoothing
 *   picks the band, it never manufactures or shaves the number shown.
 *
 * - Hull, not contiguous walk: a jagged dip below threshold inside an
 *   obviously-hot region should not split the verdict in two.
 *
 * `edgeLimited` guards the D-grows-with-period trap: a band is only a real
 * concentration if demand has clearly fallen off before the end of the
 * computed range. Bands that reach past 70% of the longest period (≈ the
 * last stretch of a log axis) are flagged and must not be painted as danger
 * zones — for D that region is the displacement-sensitive plateau where the
 * building approaches the ground's own displacement (§6.8).
 */
export function topBand(
  periods: Float64Array,
  ys: Float64Array,
  frac = BAND_FRAC,
): Band {
  const s = smooth(ys, 5);
  let im = 0;
  for (let i = 1; i < s.length; i++) if (s[i] > s[im]) im = i;
  const thr = s[im] * frac;
  let a = 0;
  while (a < s.length - 1 && s[a] < thr) a++;
  let b = s.length - 1;
  while (b > 0 && s[b] < thr) b--;
  let peak = 0;
  for (let i = a; i <= b; i++) if (ys[i] > peak) peak = ys[i];
  const maxT = periods[periods.length - 1];
  return {
    lo: periods[a],
    hi: periods[b],
    peakT: periods[im],
    peak,
    edgeLimited: b >= s.length - 1 || periods[b] > 0.7 * maxT,
  };
}

export interface Insight {
  force: Band; // from A — what cracks short, stiff buildings
  drift: Band; // from D — what wrecks tall, flexible ones
  velocity: Band; // from V — strain-energy proxy
  /** Peak A over the ground's own peak acceleration: dynamic amplification. */
  forceAmp: number;
  /** D at the longest computed period, cm — for the edge-limited sentence. */
  dEnd: number;
  /** Longest computed period, s. */
  maxT: number;
}

export function computeInsight(s: Spectrum, pga: number): Insight {
  const force = topBand(s.periods, s.A);
  const drift = topBand(s.periods, s.D);
  const velocity = topBand(s.periods, s.V);
  return {
    force,
    drift,
    velocity,
    forceAmp: force.peak / pga,
    dEnd: s.D[s.D.length - 1],
    maxT: s.periods[s.periods.length - 1],
  };
}

/** Rough rule of thumb, cartoon only: Tn ≈ 0.1·N stories. */
export function storiesFor(Tn: number): number {
  return Math.max(1, Math.round(Tn * 10));
}

export function fmtT(t: number): string {
  return t < 1 ? t.toFixed(2) : t.toFixed(1);
}

/* ── Per-building badge ──────────────────────────────────────────── */

export type BuildingBadge =
  | { kind: "peak"; label: string } // inside a top-demand band
  | { kind: "amplified"; label: string } // A well above the ground's own peak
  | { kind: "low"; label: string }; // far below both spectral peaks

/**
 * One badge per building, or none — computed, never asserted. Thresholds are
 * presentation choices; the red "peak" badge is reserved for buildings inside
 * a top-demand band (and drift bands only when they are real concentrations,
 * not edge artifacts).
 */
export function buildingBadge(
  Tn: number,
  A: number,
  D: number,
  insight: Insight,
  pga: number,
): BuildingBadge | null {
  const inForce = Tn >= insight.force.lo && Tn <= insight.force.hi;
  const inDrift =
    !insight.drift.edgeLimited &&
    Tn >= insight.drift.lo &&
    Tn <= insight.drift.hi;

  if (inForce && inDrift) return { kind: "peak", label: "peak force + drift" };
  if (inForce) return { kind: "peak", label: "peak force demand" };
  if (inDrift) return { kind: "peak", label: "peak drift demand" };

  const ampl = A / pga;
  if (ampl >= 1.5)
    return { kind: "amplified", label: `force ×${ampl.toFixed(1)} vs ground` };

  if (A <= 0.4 * insight.force.peak && D <= 0.2 * insight.drift.peak)
    return { kind: "low", label: "barely responds" };

  return null;
}

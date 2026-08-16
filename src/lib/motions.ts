/**
 * The three ground motions of the lab.
 *
 * El Centro 1940 is the real record (Chopra Appendix 6). The other two are
 * clean synthetics built to make the two lessons of Chopra §6.8 visible:
 *
 * - "Soft soil" mimics the SCT record from Mexico City 1985 (Fig. 6.1.3):
 *   lakebed clay filtered the shaking into a nearly harmonic motion at ~2 s
 *   period. Buildings whose Tn sits near the site period resonate; the
 *   spectrum collapses to a single towering peak. Modest PGA, devastating
 *   for one class of buildings — which is why ~10–20-story frames collapsed
 *   while shorter and taller ones stood.
 *
 * - "Near-fault pulse" mimics a forward-directivity fault-normal motion
 *   (Fig. 6.8.6a, Rinaldi/Northridge): one coherent long-period velocity
 *   pulse instead of broadband shaking. High PGA, short duration, and a
 *   demand concentrated on longer-period structures.
 */

import { EL_CENTRO_DT, EL_CENTRO_G } from "./elcentro";

export interface GroundMotion {
  id: string;
  /** Short label for the motion switcher. */
  label: string;
  /** One-line provenance / character note. */
  detail: string;
  /** Ground acceleration ordinates, units of g. */
  accG: readonly number[];
  /** Time step, seconds. */
  dt: number;
  /** Peak ground acceleration, g (precomputed). */
  pga: number;
  /** Dominant period of the motion, seconds — null for broadband. */
  dominantPeriod: number | null;
}

function pgaOf(a: readonly number[]): number {
  let m = 0;
  for (const v of a) {
    const s = Math.abs(v);
    if (s > m) m = s;
  }
  return m;
}

/** Nearly harmonic soft-soil motion: sin at Tg, sin²-windowed, 40 s. */
function softSoil(Tg: number, amp: number, dur: number, dt: number): number[] {
  const n = Math.round(dur / dt) + 1;
  const a: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const t = i * dt;
    const w = Math.sin((Math.PI * t) / dur) ** 2; // smooth build-up and decay
    a[i] = amp * w * Math.sin((2 * Math.PI * t) / Tg);
  }
  return a;
}

/**
 * Near-fault pulse: one full acceleration sine cycle at Tp (a fault-normal
 * velocity pulse) over a quiet 12 s window, with a touch of low-amplitude
 * broadband shaking so the trace reads as a quake, not a test signal.
 */
function nearFaultPulse(
  Tp: number,
  amp: number,
  dur: number,
  dt: number,
): number[] {
  const n = Math.round(dur / dt) + 1;
  const t0 = 2.5;
  const a: number[] = new Array(n);
  // deterministic pseudo-noise (no Math.random: keep renders reproducible)
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296 - 0.5;
  };
  for (let i = 0; i < n; i++) {
    const t = i * dt;
    const inPulse = t >= t0 && t <= t0 + Tp;
    const pulse = inPulse ? amp * Math.sin((2 * Math.PI * (t - t0)) / Tp) : 0;
    const env = Math.exp(-0.5 * ((t - t0 - Tp / 2) / 2.5) ** 2);
    a[i] = pulse + 0.045 * env * rand();
  }
  return a;
}

export const MOTIONS: readonly GroundMotion[] = [
  {
    id: "elcentro",
    label: "El Centro 1940",
    detail:
      "Imperial Valley earthquake, N–S component — the exact record tabulated in Chopra, Appendix 6. Broadband: it excites short periods hardest.",
    accG: EL_CENTRO_G,
    dt: EL_CENTRO_DT,
    pga: pgaOf(EL_CENTRO_G),
    dominantPeriod: null,
  },
  {
    id: "softsoil",
    label: "Soft soil, 2 s",
    detail:
      "Synthetic lakebed motion in the manner of Mexico City 1985 (SCT): nearly harmonic at a 2 s site period. Modest PGA — but buildings near Tn = 2 s resonate.",
    accG: softSoil(2.0, 0.17, 40, 0.02),
    dt: 0.02,
    pga: pgaOf(softSoil(2.0, 0.17, 40, 0.02)),
    dominantPeriod: 2.0,
  },
  {
    id: "pulse",
    label: "Near-fault pulse",
    detail:
      "Synthetic forward-directivity pulse in the manner of Northridge 1994 (Rinaldi): one 1 s velocity pulse. High PGA, short duration, long-period demand.",
    accG: nearFaultPulse(1.0, 0.5, 12, 0.02),
    dt: 0.02,
    pga: pgaOf(nearFaultPulse(1.0, 0.5, 12, 0.02)),
    dominantPeriod: 1.0,
  },
];

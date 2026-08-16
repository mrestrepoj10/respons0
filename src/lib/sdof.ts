/**
 * Linear SDF (single-degree-of-freedom) earthquake response.
 *
 * Everything here rests on one fact (Chopra 5e SI, Eq. 6.2.1): for a given
 * ground acceleration üg(t), the deformation response u(t) of a linear SDF
 * system,
 *
 *    ü + 2ζωn·u̇ + ωn²·u = −üg(t)
 *
 * depends only on the natural period Tn and damping ratio ζ. Mass and
 * stiffness drop out. A "building" in this app is therefore just (Tn, ζ).
 *
 * The solver is the piecewise-exact method (Chopra §5.2, Table 5.2.1):
 * the excitation is interpolated linearly over each step and the ODE is
 * solved in closed form within the step. For a linear system this is exact
 * regardless of Δt and unconditionally stable — the same method Chopra used
 * for every response history and spectrum figure in Chapter 6. Validated
 * against the book: El Centro, ζ = 2% → D = 6.79 / 15.15 / 18.96 cm at
 * Tn = 0.5 / 1 / 2 s (Fig. 6.6.1), and against the analytic resonance
 * amplification Rd = 1/2ζ for harmonic excitation.
 */

export const G = 9.81; // m/s²

/** Recurrence coefficients for one (Tn, ζ, Δt) — Chopra Table 5.2.1. */
function coefficients(wn: number, z: number, dt: number) {
  const sq = Math.sqrt(1 - z * z);
  const wd = wn * sq;
  const e = Math.exp(-z * wn * dt);
  const s = Math.sin(wd * dt);
  const c = Math.cos(wd * dt);
  const k = wn * wn; // stiffness per unit mass

  const A = e * ((z / sq) * s + c);
  const B = (e * s) / wd;
  const C =
    (1 / k) *
    ((2 * z) / (wn * dt) +
      e *
        (((1 - 2 * z * z) / (wd * dt) - z / sq) * s -
          (1 + (2 * z) / (wn * dt)) * c));
  const D =
    (1 / k) *
    (1 -
      (2 * z) / (wn * dt) +
      e * (((2 * z * z - 1) / (wd * dt)) * s + ((2 * z) / (wn * dt)) * c));
  const A1 = -e * (wn / sq) * s;
  const B1 = e * (c - (z / sq) * s);
  const C1 =
    (1 / k) * (-1 / dt + e * ((wn / sq + z / (dt * sq)) * s + c / dt));
  const D1 = (1 / (k * dt)) * (1 - e * ((z / sq) * s + c));

  return { A, B, C, D, A1, B1, C1, D1 };
}

export interface ResponseHistory {
  /** Relative deformation u(t) of the mass w.r.t. the ground, meters. */
  u: Float64Array;
  /** Peak |u|, meters. */
  peak: number;
  /** Index of the peak in `u` (peak time = index · dt). */
  peakIndex: number;
}

/**
 * Deformation response history of an SDF system.
 *
 * @param accG ground acceleration ordinates in units of g
 * @param dt   time step, seconds
 * @param Tn   natural period, seconds
 * @param zeta damping ratio (0 ≤ ζ < 1; ζ = 0 is legal)
 */
export function responseHistory(
  accG: readonly number[],
  dt: number,
  Tn: number,
  zeta: number,
): ResponseHistory {
  const wn = (2 * Math.PI) / Tn;
  const { A, B, C, D, A1, B1, C1, D1 } = coefficients(wn, zeta, dt);

  const n = accG.length;
  const u = new Float64Array(n);
  let ui = 0;
  let vi = 0;
  let peak = 0;
  let peakIndex = 0;

  for (let i = 0; i < n - 1; i++) {
    const p0 = -accG[i] * G;
    const p1 = -accG[i + 1] * G;
    const un = A * ui + B * vi + C * p0 + D * p1;
    vi = A1 * ui + B1 * vi + C1 * p0 + D1 * p1;
    ui = un;
    u[i + 1] = ui;
    const a = Math.abs(ui);
    if (a > peak) {
      peak = a;
      peakIndex = i + 1;
    }
  }

  return { u, peak, peakIndex };
}

export interface Spectrum {
  /** Natural periods, seconds (log-spaced). */
  periods: Float64Array;
  /** Deformation spectrum D = uₒ, centimeters. */
  D: Float64Array;
  /** Pseudo-velocity spectrum V = ωn·D, cm/s. */
  V: Float64Array;
  /** Pseudo-acceleration spectrum A = ωn²·D, in g (≡ base shear coefficient A/g · w). */
  A: Float64Array;
}

export function logspace(min: number, max: number, n: number): Float64Array {
  const out = new Float64Array(n);
  const lmin = Math.log(min);
  const step = (Math.log(max) - lmin) / (n - 1);
  for (let i = 0; i < n; i++) out[i] = Math.exp(lmin + i * step);
  return out;
}

/**
 * Response spectrum by direct construction (Chopra §6.6.5): one full
 * response-history analysis per period, peak plotted against Tn. ~120
 * periods × ~1,600 steps is well under a millisecond of arithmetic, so the
 * spectrum recomputes live as ζ or the ground motion changes.
 */
export function computeSpectrum(
  accG: readonly number[],
  dt: number,
  periods: Float64Array,
  zeta: number,
): Spectrum {
  const n = periods.length;
  const D = new Float64Array(n);
  const V = new Float64Array(n);
  const A = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const Tn = periods[i];
    const wn = (2 * Math.PI) / Tn;
    const { peak } = responseHistory(accG, dt, Tn, zeta);
    D[i] = peak * 100; // m → cm
    V[i] = wn * peak * 100; // cm/s
    A[i] = (wn * wn * peak) / G; // g
  }
  return { periods, D, V, A };
}

/** Spectral ordinates for a single period (for building markers). */
export function spectralPoint(
  accG: readonly number[],
  dt: number,
  Tn: number,
  zeta: number,
): { D: number; V: number; A: number } {
  const wn = (2 * Math.PI) / Tn;
  const { peak } = responseHistory(accG, dt, Tn, zeta);
  return { D: peak * 100, V: wn * peak * 100, A: (wn * wn * peak) / G };
}

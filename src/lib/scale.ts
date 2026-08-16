/** Tiny scale/path helpers for the hand-rolled SVG charts. */

export interface Scale {
  (v: number): number;
  invert(px: number): number;
}

export function linScale(d0: number, d1: number, r0: number, r1: number): Scale {
  const f = ((v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)) as Scale;
  f.invert = (px: number) => d0 + ((px - r0) / (r1 - r0)) * (d1 - d0);
  return f;
}

export function logScale(d0: number, d1: number, r0: number, r1: number): Scale {
  const l0 = Math.log(d0);
  const l1 = Math.log(d1);
  const f = ((v: number) =>
    r0 + ((Math.log(v) - l0) / (l1 - l0)) * (r1 - r0)) as Scale;
  f.invert = (px: number) =>
    Math.exp(l0 + ((px - r0) / (r1 - r0)) * (l1 - l0));
  return f;
}

/** Round a data maximum up to a pleasant axis maximum (1/2/2.5/5 × 10ⁿ). */
export function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.floor(Math.log10(v));
  const base = Math.pow(10, exp);
  const m = v / base;
  const step = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10;
  return step * base;
}

/** Polyline path for (xs[i], ys[i]) with both already in pixel space. */
export function linePath(xs: ArrayLike<number>, ys: ArrayLike<number>): string {
  const n = xs.length;
  if (n === 0) return "";
  let d = `M${xs[0].toFixed(2)},${ys[0].toFixed(2)}`;
  for (let i = 1; i < n; i++) d += `L${xs[i].toFixed(2)},${ys[i].toFixed(2)}`;
  return d;
}

/** Linear interpolation of y(x) on a sorted x grid. */
export function interp(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  x: number,
): number {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid;
    else hi = mid;
  }
  const t = (x - xs[lo]) / (xs[hi] - xs[lo]);
  return ys[lo] + t * (ys[hi] - ys[lo]);
}

export function formatSeconds(t: number): string {
  return `${t.toFixed(2)} s`;
}

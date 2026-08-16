"use client";

import * as React from "react";
import { linePath, linScale, niceMax } from "@/lib/scale";
import type { ResponseHistory } from "@/lib/sdof";

interface Props {
  history: ResponseHistory;
  dt: number;
  Tn: number;
  marker: { D: number; V: number; A: number };
  t: number;
}

const W = 420;
const H = 170;
const PAD = { l: 44, r: 8, t: 8, b: 20 };

export function HistoryChart({ history, dt, Tn, marker, t }: Props) {
  const duration = (history.u.length - 1) * dt;

  const { path, x, y, yMax } = React.useMemo(() => {
    const x = linScale(0, duration, PAD.l, W - PAD.r);
    const yMax = niceMax(Math.max(0.5, history.peak * 100 * 1.1));
    const y = linScale(-yMax, yMax, H - PAD.b, PAD.t);
    const xs = new Float64Array(history.u.length);
    const ys = new Float64Array(history.u.length);
    for (let i = 0; i < history.u.length; i++) {
      xs[i] = x(i * dt);
      ys[i] = y(history.u[i] * 100);
    }
    return { path: linePath(xs, ys), x, y, yMax };
  }, [history, dt, duration]);

  const peakT = history.peakIndex * dt;
  const peakU = history.u[history.peakIndex] * 100;
  const playheadX = x(Math.min(t, duration));

  return (
    <div className="flex flex-col gap-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full select-none"
        aria-label={`Deformation history of the selected building, peak ${marker.D.toFixed(1)} centimeters at ${peakT.toFixed(1)} seconds`}
      >
        <line
          x1={PAD.l}
          x2={W - PAD.r}
          y1={y(0)}
          y2={y(0)}
          strokeWidth={1}
          className="stroke-border"
        />
        <text
          x={PAD.l - 6}
          y={PAD.t + 6}
          textAnchor="end"
          className="fill-muted-foreground font-mono text-[9px] tabular-nums"
        >
          +{yMax.toFixed(0)} cm
        </text>
        <text
          x={PAD.l - 6}
          y={H - PAD.b}
          textAnchor="end"
          className="fill-muted-foreground font-mono text-[9px] tabular-nums"
        >
          −{yMax.toFixed(0)}
        </text>
        <text
          x={(PAD.l + W - PAD.r) / 2}
          y={H - 4}
          textAnchor="middle"
          className="fill-muted-foreground text-[9px]"
        >
          t, s
        </text>

        <path
          d={path}
          fill="none"
          strokeWidth={1.25}
          className="stroke-highlight"
        />

        {/* peak marker — the one number that survives onto the spectrum */}
        <circle
          cx={x(peakT)}
          cy={y(peakU)}
          r={3.5}
          fill="none"
          strokeWidth={1.5}
          className="stroke-foreground"
        />
        <text
          x={Math.min(x(peakT) + 7, W - 60)}
          y={peakU < 0 ? y(peakU) + 13 : y(peakU) - 7}
          className="fill-foreground font-mono text-[10px] tabular-nums"
        >
          {marker.D.toFixed(1)} cm
        </text>

        {/* playhead */}
        <line
          x1={playheadX}
          x2={playheadX}
          y1={PAD.t}
          y2={H - PAD.b}
          strokeWidth={1}
          className="stroke-muted-foreground/40"
        />
      </svg>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-xs tabular-nums">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">D peak deformation</dt>
          <dd>{marker.D.toFixed(2)} cm</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">V pseudo-velocity</dt>
          <dd>{marker.V.toFixed(1)} cm/s</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">A pseudo-acceleration</dt>
          <dd>{marker.A.toFixed(3)} g</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">Base shear Vb</dt>
          <dd>{(marker.A * 100).toFixed(1)}% of weight</dd>
        </div>
      </dl>
      <p className="text-[11px] text-muted-foreground">
        Peak at t = {peakT.toFixed(2)} s. Repeat this for every possible Tn and
        you have drawn the response spectrum — that is all a spectrum is
        (Chopra §6.6.5). Vibration period ≈ Tn = {Tn.toFixed(2)} s throughout:
        the building responds at its own period, not the ground&apos;s.
      </p>
    </div>
  );
}

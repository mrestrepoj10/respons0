"use client";

import * as React from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { interp, linePath, linScale, logScale, niceMax } from "@/lib/scale";
import type { Insight } from "@/lib/insight";
import type { Spectrum } from "@/lib/sdof";

interface Marker {
  Tn: number;
  D: number;
  V: number;
  A: number;
}

interface Props {
  spectrum: Spectrum;
  markers: Marker[];
  insight: Insight;
  selected: number;
  onSelect: (i: number) => void;
}

type Quantity = "D" | "V" | "A";

const META: Record<
  Quantity,
  { label: string; unit: string; describe: string }
> = {
  D: {
    label: "Deformation D",
    unit: "cm",
    describe: "peak relative displacement uₒ — what drift the building suffers",
  },
  V: {
    label: "Pseudo-velocity V",
    unit: "cm/s",
    describe: "ωn·D — proportional to peak strain energy stored",
  },
  A: {
    label: "Pseudo-acceleration A",
    unit: "g",
    describe: "ωn²·D — A/g is the base shear coefficient: Vb = (A/g)·w",
  },
};

const W = 640;
const H = 330;
const PAD = { l: 52, r: 16, t: 12, b: 34 };
const T_MIN = 0.05;
const T_MAX = 10;
const X_TICKS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];

export function SpectrumChart({
  spectrum,
  markers,
  insight,
  selected,
  onSelect,
}: Props) {
  const [quantity, setQuantity] = React.useState<Quantity>("D");
  const [hoverT, setHoverT] = React.useState<number | null>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);

  const ys = spectrum[quantity];
  const x = logScale(T_MIN, T_MAX, PAD.l, W - PAD.r);

  const { path, y, yMax } = React.useMemo(() => {
    let m = 0;
    for (let i = 0; i < ys.length; i++) if (ys[i] > m) m = ys[i];
    for (const mk of markers) if (mk[quantity] > m) m = mk[quantity];
    const yMax = niceMax(m * 1.05);
    const y = linScale(0, yMax, H - PAD.b, PAD.t);
    const xs = new Float64Array(ys.length);
    const yy = new Float64Array(ys.length);
    for (let i = 0; i < ys.length; i++) {
      xs[i] = x(spectrum.periods[i]);
      yy[i] = y(ys[i]);
    }
    return { path: linePath(xs, yy), y, yMax };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spectrum, quantity, markers]);

  const yTicks = React.useMemo(() => {
    const step = yMax / 4;
    return [0, 1, 2, 3, 4].map((k) => k * step);
  }, [yMax]);

  const hover =
    hoverT === null
      ? null
      : {
          T: hoverT,
          v: interp(spectrum.periods, ys, hoverT),
        };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    if (px < PAD.l || px > W - PAD.r) {
      setHoverT(null);
      return;
    }
    setHoverT(x.invert(px));
  };

  const meta = META[quantity];
  const fmt = (v: number) =>
    quantity === "A" ? v.toFixed(3) : v.toFixed(1);

  return (
    <div className="flex flex-col gap-2">
      <Tabs
        value={quantity}
        onValueChange={(v) => setQuantity(v as Quantity)}
      >
        <TabsList className="h-8">
          {(Object.keys(META) as Quantity[]).map((q) => (
            <TabsTrigger key={q} value={q} className="px-3 text-xs">
              {META[q].label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none select-none"
        aria-label={`${meta.label} response spectrum. ${markers
          .map(
            (m, i) =>
              `Building ${i + 1}, period ${m.Tn.toFixed(2)} seconds: ${fmt(m[quantity])} ${meta.unit}`,
          )
          .join(". ")}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHoverT(null)}
      >
        {/* grid + axes */}
        {yTicks.map((v) => (
          <g key={v}>
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={y(v)}
              y2={y(v)}
              strokeWidth={1}
              className={v === 0 ? "stroke-border" : "stroke-border/60"}
            />
            <text
              x={PAD.l - 8}
              y={y(v) + 3}
              textAnchor="end"
              className="fill-muted-foreground font-mono text-[10px] tabular-nums"
            >
              {quantity === "A" ? v.toFixed(2) : v.toFixed(0)}
            </text>
          </g>
        ))}
        {X_TICKS.map((v) => (
          <g key={v}>
            <line
              x1={x(v)}
              x2={x(v)}
              y1={H - PAD.b}
              y2={H - PAD.b + 4}
              strokeWidth={1}
              className="stroke-border"
            />
            <text
              x={x(v)}
              y={H - PAD.b + 16}
              textAnchor="middle"
              className="fill-muted-foreground font-mono text-[10px] tabular-nums"
            >
              {v}
            </text>
          </g>
        ))}
        <text
          x={(PAD.l + W - PAD.r) / 2}
          y={H - 2}
          textAnchor="middle"
          className="fill-muted-foreground text-[10px]"
        >
          Natural vibration period Tn, s (log scale)
        </text>
        <text
          x={12}
          y={PAD.t + 2}
          className="fill-muted-foreground font-mono text-[10px]"
        >
          {meta.unit}
        </text>

        {/*
         * Top-demand band: periods within 30% of the spectral peak (a
         * presentation threshold, labeled as such below the chart). Never
         * drawn when the band runs into the domain edge — there the "peak"
         * is where we stopped computing, not a real concentration (the
         * D-grows-with-period trap, Chopra §6.8).
         */}
        {(() => {
          const band =
            quantity === "A"
              ? insight.force
              : quantity === "D"
                ? insight.drift
                : insight.velocity;
          if (band.edgeLimited) return null;
          const x0 = x(Math.max(band.lo, T_MIN));
          const x1 = x(Math.min(band.hi, T_MAX));
          return (
            <g className="pointer-events-none">
              <rect
                x={x0}
                y={PAD.t}
                width={Math.max(1, x1 - x0)}
                height={H - PAD.t - PAD.b}
                className="fill-destructive/8"
              />
              <line
                x1={x0}
                x2={x0}
                y1={PAD.t}
                y2={H - PAD.b}
                strokeDasharray="3 3"
                strokeWidth={1}
                className="stroke-destructive/40"
              />
              <line
                x1={x1}
                x2={x1}
                y1={PAD.t}
                y2={H - PAD.b}
                strokeDasharray="3 3"
                strokeWidth={1}
                className="stroke-destructive/40"
              />
              <text
                x={(x0 + x1) / 2}
                y={H - PAD.b - 6}
                textAnchor="middle"
                className="fill-destructive text-[9px]"
              >
                top demand band
              </text>
            </g>
          );
        })()}

        {/* spectrum curve */}
        <path
          d={path}
          fill="none"
          strokeWidth={1.5}
          className="stroke-foreground"
        />

        {/* crosshair */}
        {hover && (
          <g className="pointer-events-none">
            <line
              x1={x(hover.T)}
              x2={x(hover.T)}
              y1={PAD.t}
              y2={H - PAD.b}
              strokeWidth={1}
              className="stroke-muted-foreground/40"
            />
            <circle
              cx={x(hover.T)}
              cy={y(hover.v)}
              r={3.5}
              className="fill-background stroke-foreground"
              strokeWidth={1.5}
            />
            <g
              transform={`translate(${
                x(hover.T) > W - 150 ? x(hover.T) - 138 : x(hover.T) + 10
              }, ${PAD.t + 4})`}
            >
              <rect
                width={128}
                height={34}
                rx={4}
                className="fill-popover stroke-border"
                strokeWidth={1}
              />
              <text
                x={8}
                y={14}
                className="fill-foreground font-mono text-[10px] tabular-nums"
              >
                Tn {hover.T.toFixed(2)} s · ~{Math.max(1, Math.round(hover.T * 10))} st
              </text>
              <text
                x={8}
                y={27}
                className="fill-muted-foreground font-mono text-[10px] tabular-nums"
              >
                {quantity} = {fmt(hover.v)} {meta.unit}
              </text>
            </g>
          </g>
        )}

        {/* building markers */}
        {markers.map((m, i) => {
          const active = i === selected;
          return (
            <g
              key={i}
              className="cursor-pointer"
              onClick={() => onSelect(i)}
              role="button"
              aria-label={`Select building ${i + 1}, period ${m.Tn.toFixed(2)} seconds`}
            >
              {/* generous invisible hit target */}
              <circle cx={x(m.Tn)} cy={y(m[quantity])} r={14} fill="transparent" />
              <circle
                cx={x(m.Tn)}
                cy={y(m[quantity])}
                r={active ? 5 : 4}
                strokeWidth={1.5}
                className={
                  active
                    ? "fill-highlight stroke-background"
                    : "fill-background stroke-muted-foreground"
                }
              />
              {active && (
                <text
                  x={x(m.Tn)}
                  y={y(m[quantity]) - 10}
                  textAnchor="middle"
                  className="fill-highlight font-mono text-[10px] tabular-nums"
                >
                  {fmt(m[quantity])}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <p className="text-[11px] text-muted-foreground">
        {meta.describe}.{" "}
        {(quantity === "A"
          ? insight.force
          : quantity === "D"
            ? insight.drift
            : insight.velocity
        ).edgeLimited
          ? "No band shaded: demand is still rising at the edge of the computed range, not concentrating — for D that is the expected drift toward the peak ground displacement, not a danger zone."
          : "Shaded band: periods within 30% of the peak of a lightly smoothed spectrum — smoothed for the same reason design spectra are (§6.9); a presentation threshold, not a code definition."}
      </p>
    </div>
  );
}

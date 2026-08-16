"use client";

import * as React from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { buildingBadge, storiesFor, type Insight } from "@/lib/insight";
import type { ResponseHistory } from "@/lib/sdof";

interface Props {
  periods: number[];
  histories: ResponseHistory[];
  markers: { Tn: number; D: number; V: number; A: number }[];
  insight: Insight;
  pga: number;
  selected: number;
  onSelect: (i: number) => void;
  t: number;
  dt: number;
  pxPerMeter: number;
  onSelectedPeriodChange: (Tn: number) => void;
  onResetPeriods: () => void;
  presetsDirty: boolean;
}

const SVG_H = 268;
const GROUND_Y = 244;
const SVG_W = 128;
const CX = SVG_W / 2;

function Building({
  Tn,
  drift,
  active,
  peakCm,
}: {
  Tn: number;
  drift: number; // px, signed
  active: boolean;
  peakCm: number;
}) {
  const s = storiesFor(Tn);
  const h = Math.min(224, 14 + s * 7);
  const topY = GROUND_Y - h;
  const tipX = CX + drift;

  // First-mode-ish cantilever curve: stiff at the base, swinging at the tip.
  const col = `M${CX},${GROUND_Y} C${CX},${GROUND_Y - h * 0.45} ${
    CX + drift * 0.35
  },${GROUND_Y - h * 0.8} ${tipX},${topY}`;

  // Floor ticks along the deflected shape ψ(ξ) = 1 − cos(πξ/2).
  const ticks: React.ReactNode[] = [];
  const tickEvery = s > 16 ? 2 : 1;
  for (let j = 1; j <= s; j += tickEvery) {
    const xi = j / s;
    const xj = CX + drift * (1 - Math.cos((Math.PI * xi) / 2));
    const yj = GROUND_Y - h * xi;
    ticks.push(
      <line
        key={j}
        x1={xj - 7}
        x2={xj + 7}
        y1={yj}
        y2={yj}
        strokeWidth={1}
        className={active ? "stroke-highlight/50" : "stroke-muted-foreground/30"}
      />,
    );
  }

  const stroke = active ? "stroke-highlight" : "stroke-muted-foreground/70";
  const fill = active ? "fill-highlight" : "fill-muted-foreground/70";

  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      className="w-full"
      aria-label={`Building with natural period ${Tn.toFixed(2)} seconds, about ${s} stories, peak deformation ${peakCm.toFixed(1)} centimeters`}
    >
      {/* ground */}
      <line
        x1={8}
        x2={SVG_W - 8}
        y1={GROUND_Y}
        y2={GROUND_Y}
        strokeWidth={1.5}
        className="stroke-foreground/60"
      />
      {Array.from({ length: 7 }, (_, k) => (
        <line
          key={k}
          x1={16 + k * 16}
          x2={8 + k * 16}
          y1={GROUND_Y}
          y2={GROUND_Y + 8}
          strokeWidth={1}
          className="stroke-foreground/30"
        />
      ))}

      {/* undeformed axis, faint */}
      <line
        x1={CX}
        x2={CX}
        y1={GROUND_Y}
        y2={topY}
        strokeWidth={1}
        strokeDasharray="2 4"
        className="stroke-muted-foreground/25"
      />

      {ticks}

      {/* column + lumped mass */}
      <path d={col} fill="none" strokeWidth={2.5} className={stroke} />
      <circle cx={tipX} cy={topY} r={7} className={fill} />
    </svg>
  );
}

export function BuildingRow({
  periods,
  histories,
  markers,
  insight,
  pga,
  selected,
  onSelect,
  t,
  dt,
  pxPerMeter,
  onSelectedPeriodChange,
  onResetPeriods,
  presetsDirty,
}: Props) {
  const idx = Math.round(t / dt);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-5 gap-1">
        {periods.map((Tn, i) => {
          const h = histories[i];
          const m = markers[i];
          const u = idx > 0 && idx < h.u.length ? h.u[idx] : 0;
          const active = i === selected;
          const badge = buildingBadge(Tn, m.A, m.D, insight, pga);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSelect(i)}
              aria-pressed={active}
              className={`group flex flex-col items-center gap-1 rounded-lg border pb-2 transition-colors ${
                active
                  ? "border-highlight/40 bg-highlight/5"
                  : "border-transparent hover:bg-muted/50"
              }`}
            >
              <Building
                Tn={Tn}
                drift={u * pxPerMeter}
                active={active}
                peakCm={h.peak * 100}
              />
              <span
                className={`font-mono text-xs tabular-nums ${
                  active ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                Tn {Tn.toFixed(2)} s
              </span>
              <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                ~{storiesFor(Tn)} st · D {m.D.toFixed(1)} cm · A{" "}
                {m.A.toFixed(2)}g
              </span>
              {/* Computed severity badge — icon + label, never color alone. */}
              <span className="flex h-4 items-center">
                {badge?.kind === "peak" && (
                  <span className="flex items-center gap-1 rounded-sm border border-destructive/40 px-1.5 py-px text-[9px] font-medium text-destructive">
                    <TriangleAlert className="size-2.5" aria-hidden />
                    {badge.label}
                  </span>
                )}
                {badge?.kind === "amplified" && (
                  <span className="rounded-sm border border-border px-1.5 py-px font-mono text-[9px] text-muted-foreground tabular-nums">
                    {badge.label}
                  </span>
                )}
                {badge?.kind === "low" && (
                  <span className="rounded-sm px-1.5 py-px text-[9px] text-muted-foreground/70">
                    {badge.label}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Retune selected
        </span>
        <div className="w-56">
          <Slider
            value={[periods[selected]]}
            min={0.1}
            max={3.2}
            step={0.05}
            onValueChange={(v) =>
              onSelectedPeriodChange(Array.isArray(v) ? v[0] : v)
            }
            aria-label="Natural period of selected building"
          />
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          Tn = {periods[selected].toFixed(2)} s
        </span>
        {presetsDirty && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            onClick={onResetPeriods}
          >
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}

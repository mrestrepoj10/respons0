"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { linePath, linScale } from "@/lib/scale";
import type { GroundMotion } from "@/lib/motions";
import { Pause, Play } from "lucide-react";

interface Props {
  motion: GroundMotion;
  t: number;
  duration: number;
  playing: boolean;
  speed: number;
  onScrub: (t: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (s: number) => void;
}

const W = 860;
const H = 110;
const PAD_L = 44;
const PAD_R = 8;

export function GroundMotionStrip({
  motion,
  t,
  duration,
  playing,
  speed,
  onScrub,
  onTogglePlay,
  onSpeedChange,
}: Props) {
  const svgRef = React.useRef<SVGSVGElement>(null);

  const { path, pgaX, pgaY, yMax } = React.useMemo(() => {
    const a = motion.accG;
    const x = linScale(0, duration, PAD_L, W - PAD_R);
    const yMax = Math.max(0.05, motion.pga * 1.1);
    const y = linScale(-yMax, yMax, H - 6, 6);
    const xs = new Float64Array(a.length);
    const ys = new Float64Array(a.length);
    let pgaI = 0;
    for (let i = 0; i < a.length; i++) {
      xs[i] = x(i * motion.dt);
      ys[i] = y(a[i]);
      if (Math.abs(a[i]) > Math.abs(a[pgaI])) pgaI = i;
    }
    return { path: linePath(xs, ys), pgaX: xs[pgaI], pgaY: ys[pgaI], yMax };
  }, [motion, duration]);

  const x = linScale(0, duration, PAD_L, W - PAD_R);
  const playheadX = x(Math.min(t, duration));

  const i = Math.min(motion.accG.length - 1, Math.round(t / motion.dt));
  const currentG = motion.accG[i];

  const scrubFromEvent = (e: React.PointerEvent<SVGSVGElement>) => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const v = Math.min(duration, Math.max(0, x.invert(px)));
    onScrub(v);
  };

  return (
    <div className="flex flex-col gap-2">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full cursor-crosshair touch-none select-none"
        aria-label={`Ground acceleration record, ${motion.label}, peak ${motion.pga.toFixed(3)} g, duration ${duration.toFixed(1)} seconds`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          scrubFromEvent(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons & 1) scrubFromEvent(e);
        }}
      >
        {/* axis */}
        <line
          x1={PAD_L}
          x2={W - PAD_R}
          y1={H / 2}
          y2={H / 2}
          className="stroke-border"
          strokeWidth={1}
        />
        <text
          x={PAD_L - 6}
          y={10}
          textAnchor="end"
          className="fill-muted-foreground font-mono text-[9px]"
        >
          +{yMax.toFixed(2)}g
        </text>
        <text
          x={PAD_L - 6}
          y={H - 4}
          textAnchor="end"
          className="fill-muted-foreground font-mono text-[9px]"
        >
          −{yMax.toFixed(2)}g
        </text>

        {/* trace */}
        <path
          d={path}
          fill="none"
          strokeWidth={1}
          className="stroke-foreground/70"
        />

        {/* PGA marker, in the manner of Chopra Fig. 6.1.4 */}
        <circle
          cx={pgaX}
          cy={pgaY}
          r={3}
          fill="none"
          strokeWidth={1}
          className="stroke-foreground"
        />
        <text
          x={Math.min(pgaX + 6, W - 70)}
          y={pgaY < H / 2 ? pgaY - 4 : pgaY + 11}
          className="fill-muted-foreground font-mono text-[9px]"
        >
          {motion.pga.toFixed(3)}g
        </text>

        {/* playhead */}
        <line
          x1={playheadX}
          x2={playheadX}
          y1={2}
          y2={H - 2}
          strokeWidth={1}
          className="stroke-highlight"
        />
      </svg>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          className="h-7 w-20 gap-1.5 text-xs"
          onClick={onTogglePlay}
        >
          {playing ? <Pause className="size-3" /> : <Play className="size-3" />}
          {playing ? "Pause" : "Play"}
        </Button>
        <div className="flex items-center gap-1">
          {[0.25, 1].map((s) => (
            <Button
              key={s}
              variant={speed === s ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2 font-mono text-xs"
              onClick={() => onSpeedChange(s)}
            >
              {s}×
            </Button>
          ))}
        </div>
        <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
          t = {t.toFixed(2)} / {duration.toFixed(2)} s · üg ={" "}
          {currentG >= 0 ? "+" : ""}
          {currentG.toFixed(3)}g
        </span>
      </div>
    </div>
  );
}

"use client";

/**
 * The lab's single source of truth.
 *
 * State is deliberately tiny: a ground motion, a damping ratio, five building
 * periods, a selection, and a playback clock. Everything else — response
 * histories, spectra, marker positions — is derived, because a linear SDF
 * system is fully determined by (Tn, ζ) and the record (Chopra Eq. 6.2.1).
 */

import * as React from "react";
import { MOTIONS } from "@/lib/motions";
import {
  computeSpectrum,
  logspace,
  responseHistory,
  spectralPoint,
} from "@/lib/sdof";
import { computeInsight } from "@/lib/insight";
import { GroundMotionStrip } from "@/components/ground-motion-strip";
import { DemandVerdict } from "@/components/demand-verdict";
import { Separator } from "@/components/ui/separator";
import { BuildingRow } from "@/components/building-row";
import { SpectrumChart } from "@/components/spectrum-chart";
import { HistoryChart } from "@/components/history-chart";
import { TheoryNote } from "@/components/theory-note";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";

const PRESET_PERIODS = [0.2, 0.5, 1.0, 2.0, 3.0];
const ZETAS = [0, 0.02, 0.05, 0.1, 0.2];
const SPECTRUM_GRID = logspace(0.05, 10, 140);

export function Lab() {
  const [motionId, setMotionId] = React.useState("elcentro");
  const [zeta, setZeta] = React.useState(0.02);
  const [periods, setPeriods] = React.useState<number[]>(PRESET_PERIODS);
  const [selected, setSelected] = React.useState(2);
  const [playing, setPlaying] = React.useState(false);
  const [speed, setSpeed] = React.useState(1);
  const [t, setT] = React.useState(0);

  const motion = MOTIONS.find((m) => m.id === motionId) ?? MOTIONS[0];
  const duration = (motion.accG.length - 1) * motion.dt;

  const histories = React.useMemo(
    () =>
      periods.map((Tn) => responseHistory(motion.accG, motion.dt, Tn, zeta)),
    [motion, zeta, periods],
  );

  const spectrum = React.useMemo(
    () => computeSpectrum(motion.accG, motion.dt, SPECTRUM_GRID, zeta),
    [motion, zeta],
  );

  const insight = React.useMemo(
    () => computeInsight(spectrum, motion.pga),
    [spectrum, motion],
  );

  const markers = React.useMemo(
    () =>
      periods.map((Tn) => ({
        Tn,
        ...spectralPoint(motion.accG, motion.dt, Tn, zeta),
      })),
    [motion, zeta, periods],
  );

  // One shared px-per-meter scale so the five buildings' sways are comparable.
  const maxPeak = Math.max(0.005, ...histories.map((h) => h.peak));
  const pxPerMeter = 44 / maxPeak;

  // Playback clock — driven by rAF only while playing (user-initiated motion).
  React.useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dtFrame = Math.min(0.1, (now - last) / 1000);
      last = now;
      setT((prev) => {
        const next = prev + dtFrame * speed;
        if (next >= duration) {
          setPlaying(false);
          return duration;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, duration]);

  const selectMotion = (id: string) => {
    if (!id || id === motionId) return;
    setMotionId(id);
    setT(0);
    setPlaying(false);
  };

  const togglePlay = () => {
    if (!playing && t >= duration) setT(0);
    setPlaying((p) => !p);
  };

  const setSelectedPeriod = (Tn: number) => {
    setPeriods((prev) => prev.map((p, i) => (i === selected ? Tn : p)));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ── Controls ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Ground motion
          </span>
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[motionId]}
            onValueChange={(v: string[]) => selectMotion(v[0] ?? "")}
          >
            {MOTIONS.map((m) => (
              <ToggleGroupItem key={m.id} value={m.id} className="text-xs">
                {m.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Damping ζ
          </span>
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[String(zeta)]}
            onValueChange={(v: string[]) => v[0] && setZeta(Number(v[0]))}
          >
            {ZETAS.map((z) => (
              <ToggleGroupItem key={z} value={String(z)} className="text-xs">
                {(z * 100).toFixed(0)}%
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>

      {/* ── Ground motion ────────────────────────────────────────── */}
      <Card className="gap-3 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-sm font-medium">
            Ground acceleration üg(t)
          </CardTitle>
          <p className="text-xs text-muted-foreground">{motion.detail}</p>
        </CardHeader>
        <CardContent className="px-4">
          <GroundMotionStrip
            motion={motion}
            t={t}
            duration={duration}
            playing={playing}
            speed={speed}
            onScrub={(v) => {
              setPlaying(false);
              setT(v);
            }}
            onTogglePlay={togglePlay}
            onSpeedChange={setSpeed}
          />
          <Separator className="my-3" />
          <DemandVerdict insight={insight} />
        </CardContent>
      </Card>

      {/* ── Buildings ────────────────────────────────────────────── */}
      <Card className="gap-3 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-sm font-medium">
            Five buildings, one quake
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Each building is a single-degree-of-freedom system — fully described
            by its natural period Tn and damping ζ. Sway shown is the computed
            relative deformation u(t), drawn to a common exaggerated scale.
            Click a building to inspect it; drag the slider to retune it.
          </p>
        </CardHeader>
        <CardContent className="px-4">
          <BuildingRow
            periods={periods}
            histories={histories}
            markers={markers}
            insight={insight}
            pga={motion.pga}
            selected={selected}
            onSelect={setSelected}
            t={t}
            dt={motion.dt}
            pxPerMeter={pxPerMeter}
            onSelectedPeriodChange={setSelectedPeriod}
            onResetPeriods={() => setPeriods(PRESET_PERIODS)}
            presetsDirty={periods.some((p, i) => p !== PRESET_PERIODS[i])}
          />
        </CardContent>
      </Card>

      {/* ── Spectrum + selected building ─────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="gap-3 py-4 lg:col-span-3">
          <CardHeader className="px-4">
            <CardTitle className="text-sm font-medium">
              Response spectrum — {motion.label}, ζ ={" "}
              {(zeta * 100).toFixed(0)}%
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Peak response of every possible SDF system to this motion,
              plotted against natural period (Chopra §6.5). The five dots are
              the buildings above.
            </p>
          </CardHeader>
          <CardContent className="px-4">
            <SpectrumChart
              spectrum={spectrum}
              markers={markers}
              insight={insight}
              selected={selected}
              onSelect={setSelected}
            />
          </CardContent>
        </Card>
        <Card className="gap-3 py-4 lg:col-span-2">
          <CardHeader className="px-4">
            <CardTitle className="text-sm font-medium">
              Selected building — Tn = {periods[selected].toFixed(2)} s
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Deformation history u(t). Its peak is this building&apos;s point
              on the spectrum.
            </p>
          </CardHeader>
          <CardContent className="px-4">
            <HistoryChart
              history={histories[selected]}
              dt={motion.dt}
              Tn={periods[selected]}
              marker={markers[selected]}
              t={t}
            />
          </CardContent>
        </Card>
      </div>

      <TheoryNote />
    </div>
  );
}

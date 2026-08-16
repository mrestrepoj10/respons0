import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

/**
 * The theory, compressed to what the instruments above already demonstrated.
 * Server component — static content.
 */
export function TheoryNote() {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-sm font-medium">
          What you are looking at
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-4 text-sm leading-relaxed text-muted-foreground">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
          <p className="shrink-0 font-serif text-base text-foreground">
            <em>ü</em> + 2<em>ζω</em>
            <sub>n</sub>
            <em>u̇</em> + <em>ω</em>
            <sub>n</sub>
            <sup>2</sup>
            <em>u</em> = −<em>ü</em>
            <sub>g</sub>(<em>t</em>)
          </p>
          <p className="text-xs">
            The equation of motion of a linear single-degree-of-freedom system
            under ground shaking (Chopra Eq. 6.2.1). For a given record, the
            response depends <strong>only</strong> on the natural period Tn and
            damping ζ — mass and stiffness cancel out. That is why one curve
            per ζ can summarize the fate of every possible building.
          </p>
        </div>

        <Separator />

        <ul className="grid gap-3 text-xs lg:grid-cols-3">
          <li>
            <span className="font-medium text-foreground">
              Stiff buildings ride the ground.
            </span>{" "}
            Short period (left of the spectrum): the structure moves rigidly
            with the soil, so A approaches the peak ground acceleration while
            deformation D shrinks toward zero. Forces are high; drift is small.
          </li>
          <li>
            <span className="font-medium text-foreground">
              Flexible buildings let the ground move under them.
            </span>{" "}
            Long period (right): the mass stays nearly still while the ground
            displaces beneath it — D approaches the peak ground displacement
            and A falls away. Drift is large; forces are small. Stiffening a
            member can therefore <em>raise</em> its seismic force (Chopra
            Ex. 6.3).
          </li>
          <li>
            <span className="font-medium text-foreground">
              The middle is where quakes bite.
            </span>{" "}
            Between the limits the structure amplifies the shaking — and if the
            site filters the motion to one period (soft soil), the spectrum
            collapses into a resonant peak there. Mexico City 1985: ~2 s
            lakebed period, and it was the ~10–20-story buildings that fell.
          </li>
        </ul>

        <Separator />

        <p className="text-[11px]">
          D, V = ωnD and A = ωn²D are one number in three units: deformation
          for drift, pseudo-velocity for strain energy, pseudo-acceleration for
          base shear (Vb = (A/g)·w — the lateral force coefficient in building
          codes). The &quot;hits hardest&quot; verdicts compare{" "}
          <em>relative demand across building classes for the same quake</em> —
          exactly what a response spectrum encodes — assuming similar strength
          per unit weight across heights; they are not damage predictions,
          which would need capacity, yielding (ch. 7) and real inventory.
          Solver: piecewise-exact integration (Chopra §5.2), exact for
          linear systems at any step. El Centro record: Chopra,{" "}
          <em>Dynamics of Structures</em>, 5th ed. SI, Appendix 6 — this app
          reproduces the book&apos;s Fig. 6.6.1 values (6.79 / 15.15 / 18.96 cm)
          to the last digit. Story counts are the Tn ≈ 0.1N rule of thumb;
          linear elastic response only — yielding, P-Δ and soil–structure
          interaction are beyond this toy.
        </p>
      </CardContent>
    </Card>
  );
}

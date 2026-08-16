import { Lab } from "@/components/lab";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8">
      <header className="mb-2 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Response Spectrum Lab
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            How one ground motion strikes every building differently — and how
            a single curve, the response spectrum, summarizes the peak response
            of them all. After Chopra, <em>Dynamics of Structures</em>, ch. 6.
          </p>
        </div>
        <ThemeToggle />
      </header>
      <Lab />
    </main>
  );
}

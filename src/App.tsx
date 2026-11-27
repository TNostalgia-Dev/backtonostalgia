import { travelInTime } from './domain/yearTravel';

const currentYear = new Date().getFullYear();

export function App() {
  const preview = travelInTime(currentYear, 45);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-stone-950 p-6 text-amber-100">
      <h1 className="text-center text-4xl font-bold tracking-widest uppercase">
        Back to Nostalgia
      </h1>
      <p className="max-w-md text-center text-lg">
        3 preguntas, 1 minuto cada una. Cada punto te lleva un año atrás.
      </p>
      <p className="rounded border border-amber-300/40 px-4 py-2 font-mono">
        Ejemplo: 45 puntos → {preview.year}
      </p>
    </main>
  );
}

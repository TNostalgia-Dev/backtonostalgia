import { useAudio } from './audioContext';

/** Interruptor único de sonido (spec game-audio): activa o silencia todos los efectos. */
export function AudioControls() {
  const { settings, setSettings } = useAudio();
  const on = settings.effects;

  return (
    <div className="border-line/80 bg-bg/60 flex rounded-full border p-0.5 backdrop-blur-sm sm:p-1">
      <button
        type="button"
        aria-label="Sonido"
        title={`Sonido: ${on ? 'activado' : 'silenciado'}`}
        aria-pressed={on}
        onClick={() => {
          setSettings({ ...settings, effects: !on });
        }}
        className={`grid size-7 place-items-center rounded-full transition-[color,background-color,box-shadow] duration-200 sm:size-9 ${
          on
            ? 'bg-volt/10 text-volt shadow-[0_0_14px_-4px_var(--color-volt)]'
            : 'text-muted hover:text-ink'
        }`}
      >
        {/* Icono de trazo (24×24); apagado, una barra lo cruza. */}
        <svg
          viewBox="0 0 24 24"
          className="size-4 sm:size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" />
          <path d="M15.5 9a4.5 4.5 0 0 1 0 6" />
          <path d="M18.5 6.5a8 8 0 0 1 0 11" />
          {!on && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}

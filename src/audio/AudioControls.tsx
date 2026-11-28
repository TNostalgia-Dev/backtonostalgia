import type { ReactNode } from 'react';
import { useAudio } from './audioContext';

type Channel = 'effects' | 'music';

/** Iconos de trazo (24×24); apagado, una barra los cruza. */
const ICONS: Record<Channel, ReactNode> = {
  effects: (
    <>
      <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6" />
      <path d="M18.5 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  music: (
    <>
      <path d="M9 17.5V6l10-2v11.5" />
      <circle cx="6.5" cy="17.5" r="2.5" />
      <circle cx="16.5" cy="15.5" r="2.5" />
    </>
  ),
};

const LABELS: Record<Channel, string> = { effects: 'Efectos', music: 'Música' };

/** Interruptores separados para efectos y música (spec game-audio). */
export function AudioControls() {
  const { settings, setSettings } = useAudio();

  return (
    <div
      role="group"
      aria-label="Sonido"
      className="border-line/80 bg-bg/60 flex gap-0.5 rounded-full border p-0.5 backdrop-blur-sm sm:gap-1 sm:p-1"
    >
      {(['effects', 'music'] as const).map((channel) => {
        const on = settings[channel];
        return (
          <button
            key={channel}
            type="button"
            aria-label={LABELS[channel]}
            title={`${LABELS[channel]}: ${on ? 'activados' : 'silenciados'}`}
            aria-pressed={on}
            onClick={() => {
              setSettings({ ...settings, [channel]: !on });
            }}
            className={`grid size-7 place-items-center rounded-full transition-[color,background-color,box-shadow] duration-200 sm:size-9 ${
              on
                ? 'bg-volt/10 text-volt shadow-[0_0_14px_-4px_var(--color-volt)]'
                : 'text-muted hover:text-ink'
            }`}
          >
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
              {ICONS[channel]}
              {!on && <path d="M4 4l16 16" />}
            </svg>
          </button>
        );
      })}
    </div>
  );
}

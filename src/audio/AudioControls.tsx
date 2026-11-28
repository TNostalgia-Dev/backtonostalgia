import { useAudio } from './audioContext';

/** Interruptores separados para efectos y música (spec game-audio). */
export function AudioControls() {
  const { settings, setSettings } = useAudio();
  const toggle = (key: 'effects' | 'music') => {
    setSettings({ ...settings, [key]: !settings[key] });
  };
  const className = (on: boolean) =>
    `rounded-full border px-3 py-0.5 font-display text-xs font-semibold tracking-widest uppercase transition-colors ${on ? 'border-volt text-volt shadow-[0_0_12px_-3px_var(--color-volt)]' : 'border-line text-muted line-through hover:text-ink'}`;

  return (
    <div role="group" aria-label="Sonido" className="flex gap-2">
      <button
        type="button"
        aria-pressed={settings.effects}
        className={className(settings.effects)}
        onClick={() => {
          toggle('effects');
        }}
      >
        Efectos
      </button>
      <button
        type="button"
        aria-pressed={settings.music}
        className={className(settings.music)}
        onClick={() => {
          toggle('music');
        }}
      >
        Música
      </button>
    </div>
  );
}

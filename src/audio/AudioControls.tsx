import { useAudio } from './audioContext';

/** Interruptores separados para efectos y música (spec game-audio). */
export function AudioControls() {
  const { settings, setSettings } = useAudio();
  const toggle = (key: 'effects' | 'music') => {
    setSettings({ ...settings, [key]: !settings[key] });
  };
  const className = (on: boolean) =>
    `border-2 px-2 py-1 font-display text-[0.6rem] uppercase ${on ? 'border-accent-2 text-accent-2' : 'border-line text-muted line-through'}`;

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

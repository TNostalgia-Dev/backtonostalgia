// Botón Compartir (spec player-progress): usa la función nativa del dispositivo
// (Web Share API) y, si no existe, copia el texto al portapapeles. Con url
// ("Invitar" de un grupo, spec player-groups) comparte el texto y el enlace,
// y copia solo el enlace.
import { useState } from 'react';
import { Button } from '../components/Button';

type Status = 'idle' | 'copied' | 'failed';

function isAbort(reason: unknown): boolean {
  return reason instanceof DOMException && reason.name === 'AbortError';
}

interface ShareButtonProps {
  text: string;
  url?: string;
  label?: string;
  copiedMessage?: string;
}

export function ShareButton({
  text,
  url,
  label = 'Compartir',
  copiedMessage = '¡Copiado! Pégalo donde quieras.',
}: ShareButtonProps) {
  const copyText = url ?? text;
  const [status, setStatus] = useState<Status>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyText);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  async function share() {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url === undefined ? { text } : { text, url });
        return;
      } catch (reason) {
        // Si el jugador cierra el menú de compartir, no hacemos nada más.
        if (isAbort(reason)) return;
      }
    }
    await copy();
  }

  return (
    <div className="flex flex-col gap-3">
      <Button className="self-start" onClick={() => void share()}>
        {label}
      </Button>
      <p role="status" className="text-accent-2">
        {status === 'copied' && copiedMessage}
      </p>
      {status === 'failed' && (
        <label className="flex flex-col gap-1">
          <span>No se ha podido copiar. Cópialo desde aquí:</span>
          <textarea
            readOnly
            value={copyText}
            rows={url === undefined ? 6 : 2}
            className="border-line bg-bg/70 font-body text-ink rounded-sm border p-2 text-lg"
            onFocus={(event) => {
              event.target.select();
            }}
          />
        </label>
      )}
    </div>
  );
}

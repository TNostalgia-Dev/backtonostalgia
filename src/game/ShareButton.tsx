// Botón Compartir (spec player-progress): usa la función nativa del dispositivo
// (Web Share API) y, si no existe, copia el texto al portapapeles.
import { useState } from 'react';
import { Button } from '../components/Button';

type Status = 'idle' | 'copied' | 'failed';

function isAbort(reason: unknown): boolean {
  return reason instanceof DOMException && reason.name === 'AbortError';
}

export function ShareButton({ text }: { text: string }) {
  const [status, setStatus] = useState<Status>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  async function share() {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text });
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
        Compartir
      </Button>
      <p role="status" className="text-accent-2">
        {status === 'copied' && '¡Copiado! Pégalo donde quieras.'}
      </p>
      {status === 'failed' && (
        <label className="flex flex-col gap-1">
          <span>No se ha podido copiar. Cópialo desde aquí:</span>
          <textarea
            readOnly
            value={text}
            rows={6}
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

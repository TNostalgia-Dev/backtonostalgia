// Reloj del servidor (design.md, decisión 4): el cliente calcula el desfase
// server_now - Date.now() y pinta las cuentas atrás con él. El servidor sigue
// siendo quien decide si una respuesta llega a tiempo.
import { useEffect, useState } from 'react';

/** Desfase (ms) entre el reloj del servidor y el del dispositivo. */
export function serverOffset(serverNow: string, clientNow: number = Date.now()): number {
  return Date.parse(serverNow) - clientNow;
}

/** Segundos que faltan (redondeando hacia arriba) hasta target; nunca negativo. */
export function secondsLeft(target: number, now: number): number {
  return Math.max(0, Math.ceil((target - now) / 1000));
}

/** "1:05", "0:09". */
export function formatSeconds(seconds: number): string {
  return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;
}

/** "5 h 03 min 09 s", "4 min 05 s". */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0
    ? `${String(hours)} h ${pad(minutes)} min ${pad(seconds)} s`
    : `${String(minutes)} min ${pad(seconds)} s`;
}

/** Hora del servidor, actualizada cada intervalMs. */
export function useServerNow(offset: number, intervalMs = 200): number {
  // Se guarda la hora del dispositivo; el desfase se suma al leerla.
  const [clientNow, setClientNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => {
      setClientNow(Date.now());
    }, intervalMs);
    return () => {
      window.clearInterval(id);
    };
  }, [intervalMs]);
  return clientNow + offset;
}

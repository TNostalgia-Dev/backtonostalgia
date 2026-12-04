// Ayudas para los tests con reloj falso (vi.useFakeTimers).
import { act, screen } from '@testing-library/react';
import { expect, vi } from 'vitest';

/** Fase de lectura de cada pregunta (la del servidor y la de fakeGameApi). */
export const READING_MS = 3000;
/** Cada cuánto se actualiza el reloj de la pantalla de pregunta (useServerNow). */
export const CLOCK_TICK_MS = 200;

/** Avanza el reloj falso dejando que React pinte lo que dispare cada temporizador. */
export const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/**
 * Deja pasar la lectura y comprueba que ya se puede responder.
 *
 * Avanzar justo READING_MS no basta: el reloj de la pantalla solo se actualiza
 * en cada tic, y con la CPU cargada (CI con cobertura) el tic puede caer un poco
 * antes del final de la lectura. Entonces el campo y "Terminar" siguen
 * deshabilitados y user.click se pierde sin error. Con un tic más siempre ha
 * acabado; si no, la comprobación falla aquí con un mensaje claro.
 */
export async function waitForReading(): Promise<void> {
  const field = await screen.findByRole('textbox', { name: 'Tu respuesta' });
  await advance(READING_MS + CLOCK_TICK_MS);
  expect(field).toBeEnabled();
}

/**
 * Adelanta el reloj falso `ms` de golpe y deja correr `tickMs` para que las
 * cuentas atrás se actualicen. Recorrer horas con advanceTimersByTimeAsync
 * dispara un render por segundo (decenas de miles) y, con la CPU cargada, el
 * test supera su tiempo límite.
 */
export async function skipTime(ms: number, tickMs = 1000): Promise<void> {
  vi.setSystemTime(Date.now() + ms);
  await advance(tickMs);
}

// Texto para compartir (spec player-progress): número del reto, año de destino,
// años retrocedidos y una fila de emojis por pregunta, sin el texto de ninguna
// respuesta.
//
//   Back to Nostalgia #12 ⏪ 1981 (−45 años)
//   🟨🟪⬜
//   🟩⬜
//   ➖
//   https://backtonostalgia.es
import { TIER_INFO, tierPoints, type Tier } from './tiers';
import { travelInTime } from './yearTravel';

/** Fila de una pregunta en la que no acertó nada. */
export const EMPTY_ROW = '➖';

export interface ShareInput {
  number: number | null;
  challengeYear: number;
  totalPoints: number;
  /** Rarezas de las respuestas de cada pregunta, en orden. */
  questions: readonly (readonly Tier[])[];
  url: string;
}

function emojiRow(tiers: readonly Tier[]): string {
  if (tiers.length === 0) return EMPTY_ROW;
  // De la más rara a la más común, para que la fila se lea de un vistazo.
  return [...tiers]
    .sort((a, b) => tierPoints(b) - tierPoints(a))
    .map((tier) => TIER_INFO[tier].emoji)
    .join('');
}

export function shareText({
  number,
  challengeYear,
  totalPoints,
  questions,
  url,
}: ShareInput): string {
  const { year, yearsBack } = travelInTime(challengeYear, totalPoints);
  const title = number === null ? 'Back to Nostalgia' : `Back to Nostalgia #${String(number)}`;
  const travel =
    yearsBack === 0
      ? 'sin moverme del presente'
      : `(−${String(yearsBack)} ${yearsBack === 1 ? 'año' : 'años'})`;
  return [`${title} ⏪ ${String(year)} ${travel}`, ...questions.map(emojiRow), url].join('\n');
}

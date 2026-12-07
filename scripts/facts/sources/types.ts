import type { Fact, FactImage } from '../schema.ts';

/** true si la candidata ya se rechazó en la revisión y hay que saltarla. */
export type SkipCandidate = (candidate: FactImage) => boolean;

/** Una fuente de la cascada de imágenes (design.md, decisión 7). */
export interface ImageSource {
  name: FactImage['source'];
  find(fact: Fact, skip: SkipCandidate): Promise<FactImage | null>;
}

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CATEGORY_LABEL } from './factCategory';
import { FactIllustration } from './FactIllustration';
import { FACT_CATEGORIES } from './types';

describe('FactIllustration', () => {
  it.each(FACT_CATEGORIES)('dibuja la categoría %s con su nombre accesible', (category) => {
    const { container } = render(<FactIllustration category={category} />);
    expect(
      screen.getByRole('img', { name: `Ilustración: ${CATEGORY_LABEL[category]}` }),
    ).toBeInTheDocument();
    expect(container.querySelector('[href], [src], [xlink\\:href], image, use')).toBeNull();
    expect(container.innerHTML).not.toMatch(/https?:|url\(/);
  });

  it('tiene un nombre en español con tildes', () => {
    render(<FactIllustration category="musica" />);
    expect(screen.getByRole('img', { name: 'Ilustración: música' })).toBeInTheDocument();
  });
});

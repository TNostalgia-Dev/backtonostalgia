import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { reveal } from '../test/gameData';
import { QuestionReveal } from './QuestionReveal';

const answers = () =>
  within(screen.getByRole('list', { name: 'Tus respuestas' })).getAllByRole('listitem');

describe('QuestionReveal', () => {
  it('muestra el nivel y los puntos de cada respuesta, de más a menos puntos', () => {
    render(
      <QuestionReveal
        position={2}
        prompt="Frutas"
        reveal={reveal({
          points: 8,
          answers: [
            { label: 'Manzana', tier: 'siempre', points: 1 },
            { label: 'Caqui', tier: 'vintage', points: 5 },
            { label: 'Kiwi', tier: 'ayer', points: 2 },
          ],
        })}
      />,
    );

    expect(screen.getByText('Pregunta 2 de 3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Frutas' })).toBeInTheDocument();
    expect(answers().map((li) => li.textContent)).toEqual([
      '🟪 CaquiVintage · +5',
      '🟩 KiwiDe ayer · +2',
      '⬜ ManzanaLo de siempre · +1',
    ]);
  });

  it('muestra el total de la pregunta', () => {
    render(<QuestionReveal position={1} prompt="Frutas" reveal={reveal({ points: 1 })} />);
    expect(screen.getByLabelText('Total de la pregunta: 1 puntos')).toHaveTextContent('+1 punto');
  });

  it('con la Reliquia encontrada, la destaca entre sus respuestas', () => {
    render(
      <QuestionReveal
        position={1}
        prompt="Frutas"
        reveal={reveal({
          points: 12,
          answers: [
            { label: 'Kiwi', tier: 'ayer', points: 2 },
            { label: 'Azufaifa', tier: 'reliquia', points: 10 },
          ],
          found_reliquia: true,
        })}
      />,
    );

    const [first] = answers();
    expect(first).toHaveTextContent('Azufaifa');
    expect(first).toHaveAttribute('data-reliquia', 'true');
    expect(screen.getByText('¡Encontraste la Reliquia!')).toBeInTheDocument();
    expect(screen.queryByText(/La Reliquia era/)).not.toBeInTheDocument();
  });

  it('sin la Reliquia, le muestra cuál era', () => {
    render(<QuestionReveal position={1} prompt="Frutas" reveal={reveal()} />);
    expect(screen.getByText(/La Reliquia era/)).toHaveTextContent('La Reliquia era: Azufaifa');
    expect(answers().some((li) => li.hasAttribute('data-reliquia'))).toBe(false);
  });

  it('sin respuestas, lo dice y sigue mostrando la Reliquia', () => {
    render(
      <QuestionReveal position={3} prompt="Frutas" reveal={reveal({ points: 0, answers: [] })} />,
    );
    expect(screen.getByText('No acertaste ninguna respuesta.')).toBeInTheDocument();
    expect(screen.getByText(/La Reliquia era/)).toHaveTextContent('Azufaifa');
    expect(screen.getByLabelText('Total de la pregunta: 0 puntos')).toHaveTextContent('+0 puntos');
  });
});

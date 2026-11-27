import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../auth/authContext';
import { Button, ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { AnswerInput } from '../game/AnswerInput';
import { secondsLeft, useServerNow } from '../game/clock';
import { Countdown } from '../game/Countdown';
import { useGameApi } from '../game/gameContext';
import { QUESTIONS_PER_DAY, type ActiveQuestion } from '../game/machine';
import { QuestionReveal } from '../game/QuestionReveal';
import { TravelAnimation } from '../game/TravelAnimation';
import { useGameMachine, type GameActions } from '../game/useGameMachine';

interface QuestionScreenProps {
  question: ActiveQuestion;
  offset: number;
  actions: GameActions;
}

function QuestionScreen({ question, offset, actions }: QuestionScreenProps) {
  const now = useServerNow(offset);
  const reading = now < question.readingEndsAt;
  const timeUp = now >= question.endsAt;
  const { finish } = actions;

  // Fin del tiempo: se cierra la pregunta (el servidor ya no acepta respuestas).
  useEffect(() => {
    if (timeUp) void finish();
  }, [timeUp, finish]);

  return (
    <CrtFrame className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <p className="text-muted">
          Pregunta {question.position} de {QUESTIONS_PER_DAY}
        </p>
        <Countdown
          seconds={secondsLeft(reading ? question.readingEndsAt : question.endsAt, now)}
          label={reading ? 'Lectura' : 'Tiempo para responder'}
          warnAt={reading ? -1 : 10}
        />
      </div>
      <h2 className="font-display text-base leading-relaxed sm:text-xl">{question.prompt}</h2>
      <AnswerInput
        disabled={reading || question.closing || timeUp}
        accepted={question.accepted}
        onSubmit={actions.submit}
        onSuggest={actions.suggest}
      />
      <Button
        variant="secondary"
        className="self-start"
        disabled={reading || question.closing}
        onClick={() => void finish()}
      >
        {question.closing ? 'Cerrando…' : 'Terminar'}
      </Button>
    </CrtFrame>
  );
}

export function PlayPage() {
  const auth = useAuth();
  const api = useGameApi();
  const { view, offset, challengeDate, actions } = useGameMachine(api, auth.status === 'ready');
  const navigate = useNavigate();

  if (auth.status === 'error') {
    return (
      <Page title="Jugar">
        <p role="alert" className="text-danger">
          {auth.error}
        </p>
        <Button className="self-start" onClick={auth.retry}>
          Reintentar
        </Button>
      </Page>
    );
  }

  switch (view.phase) {
    case 'loading':
    case 'starting':
      return (
        <Page title="Jugar">
          <p role="status">Cargando…</p>
        </Page>
      );

    case 'travel':
      return (
        <Page title="Viaje en el tiempo" documentTitle="Jugar">
          <TravelAnimation
            fromYear={Number((challengeDate ?? new Date().toISOString()).slice(0, 4))}
            points={view.totalPoints}
            onDone={() => void navigate('/resultados')}
          />
        </Page>
      );

    case 'error':
      return (
        <Page title="Jugar">
          <p role="alert" className="text-danger">
            {view.message}
          </p>
          <Button className="self-start" onClick={actions.retry}>
            Reintentar
          </Button>
        </Page>
      );

    case 'unavailable':
      return (
        <Page title="Jugar">
          <p>
            Hoy no hay reto. El siguiente empieza el{' '}
            {new Date(view.nextChallengeAt).toLocaleString('es-ES', {
              dateStyle: 'long',
              timeStyle: 'short',
            })}
            .
          </p>
        </Page>
      );

    case 'done':
      return (
        <Page title="Jugar">
          <p>Ya has jugado el reto de hoy. Vuelve mañana a las 09:00 para el siguiente.</p>
          <ButtonLink to="/resultados" className="self-start">
            Ver tus resultados
          </ButtonLink>
        </Page>
      );

    case 'ready':
      return (
        <Page
          title={view.number === null ? 'Reto de hoy' : `Reto #${String(view.number)}`}
          documentTitle="Jugar"
        >
          <CrtFrame className="flex flex-col gap-4">
            <p>Tendrás 3 segundos para leer cada pregunta y 60 para responder. ¿Preparado?</p>
            <Button className="self-start" onClick={() => void actions.start(1)}>
              Empezar
            </Button>
          </CrtFrame>
        </Page>
      );

    case 'question':
      return (
        <Page title="Jugar">
          <QuestionScreen question={view.question} offset={offset} actions={actions} />
        </Page>
      );

    case 'reveal':
      return (
        <Page title="Jugar">
          <CrtFrame className="flex flex-col gap-5">
            <QuestionReveal
              position={view.revealed.position}
              prompt={view.revealed.prompt}
              reveal={view.revealed.reveal}
            />
            {view.isLast ? (
              <Button className="self-start" onClick={actions.travel}>
                Viajar
              </Button>
            ) : (
              <Button
                className="self-start"
                onClick={() => void actions.start(view.revealed.position + 1)}
              >
                Siguiente
              </Button>
            )}
          </CrtFrame>
        </Page>
      );
  }
}

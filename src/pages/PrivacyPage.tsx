// Política de privacidad (spec privacy-compliance). Texto redactado para el
// MVP: conviene que lo revise alguien con conocimientos legales antes del
// lanzamiento.
import type { ReactNode } from 'react';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { PRIVACY_CONTROLLER, PRIVACY_UPDATED } from '../content/privacy';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function PrivacyPage() {
  const { name, contactEmail } = PRIVACY_CONTROLLER;
  return (
    <Page title="Privacidad" documentTitle="Política de privacidad">
      <CrtFrame className="flex flex-col gap-6 text-xl">
        <p className="text-muted">Última actualización: {PRIVACY_UPDATED}.</p>

        <Section title="Responsable">
          <p>
            El responsable del tratamiento de tus datos es {name}. Puedes escribir a{' '}
            <strong>{contactEmail}</strong> para cualquier cuestión sobre privacidad.
          </p>
        </Section>

        <Section title="Qué datos tratamos">
          <ul className="list-disc pl-6">
            <li>
              Un <strong>identificador anónimo</strong> que se crea al empezar a jugar por primera
              vez. No te pedimos nombre ni ningún otro dato para jugar.
            </li>
            <li>
              Tus <strong>partidas</strong>: las respuestas que das, sus puntos y la hora de cada
              pregunta, con las que se calculan tus resultados, rachas y estadísticas.
            </li>
            <li>
              Tu <strong>email</strong>, solo si decides vincularlo a tu cuenta. Nunca se muestra a
              otros jugadores.
            </li>
            <li>
              En tu navegador guardamos la <strong>sesión</strong> (para recordarte) y tus{' '}
              <strong>ajustes de sonido</strong>. Son estrictamente necesarios para el juego, así
              que no usamos banner de cookies.
            </li>
            <li>
              Como cualquier web, nuestros proveedores registran datos técnicos de las conexiones,
              como la <strong>dirección IP</strong>, para que el servicio funcione y sea seguro.
            </li>
          </ul>
        </Section>

        <Section title="Para qué los usamos">
          <p>
            Para que puedas jugar el reto diario, guardar tu progreso, sincronizarlo entre
            dispositivos si vinculas tu email, y calcular el porcentaje de jugadores que dio cada
            respuesta (que solo se muestra de forma agregada, sin identificar a nadie). No hay
            publicidad, ni analítica de terceros, ni perfiles comerciales.
          </p>
        </Section>

        <Section title="Base legal">
          <p>
            Tratamos tus datos porque son necesarios para prestarte el servicio que pides al jugar
            (artículo 6.1.b del Reglamento General de Protección de Datos). Vincular tu email es
            opcional.
          </p>
        </Section>

        <Section title="Cuánto tiempo los guardamos">
          <p>
            Si juegas sin email, tus datos se borran automáticamente cuando pasan 365 días sin que
            juegues. Si has vinculado un email, se conservan mientras mantengas tu cuenta.
          </p>
          <p>
            En los dos casos puedes borrarlos cuando quieras desde «Tu cuenta», con el botón «Borrar
            mis datos»: se eliminan al momento tu identificador, tu email, tus partidas y tus
            estadísticas. Los registros técnicos de los proveedores se conservan durante el tiempo
            limitado que fija cada uno.
          </p>
        </Section>

        <Section title="Encargados del tratamiento">
          <ul className="list-disc pl-6">
            <li>
              <strong>Supabase</strong>: base de datos, inicio de sesión, envío de los emails con
              enlaces y alojamiento de las fotos de los hechos del año (al verlas, tu navegador se
              conecta a Supabase). Los datos se guardan en la Unión Europea (Fráncfort, Alemania).
            </li>
            <li>
              <strong>Vercel</strong>: alojamiento de la web. Puede tratar datos técnicos de las
              conexiones con las garantías previstas en el RGPD para las transferencias
              internacionales.
            </li>
          </ul>
          <p>No cedemos tus datos a nadie más.</p>
        </Section>

        <Section title="Tus derechos">
          <p>
            Puedes acceder a tus datos, rectificarlos, suprimirlos, oponerte a su tratamiento,
            limitarlo y pedir su portabilidad escribiendo a <strong>{contactEmail}</strong>. La
            supresión la puedes hacer tú mismo con «Borrar mis datos». Si crees que no hemos
            atendido bien tu solicitud, puedes reclamar ante la Agencia Española de Protección de
            Datos (www.aepd.es).
          </p>
        </Section>
      </CrtFrame>
    </Page>
  );
}

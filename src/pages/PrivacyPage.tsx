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
              Tu <strong>nombre en el ranking</strong>, solo si decides ponértelo. Es opcional: sin
              él juegas igual, pero no apareces en el ranking ni puedes verlo. Lo ven los jugadores
              que también tienen nombre, junto a tus puntos y tu posición, y puedes cambiarlo o
              quitarlo cuando quieras desde «Tu cuenta». Al cambiarlo o quitarlo no guardamos el
              anterior. Si retiramos un nombre por ofensivo, guardamos ese nombre, sin relación con
              ninguna cuenta, solo para que nadie lo vuelva a usar.
            </li>
            <li>
              Los <strong>grupos</strong> en los que estás, solo si creas uno o te unes. Son
              opcionales. En cada grupo tienes un nombre propio. El nombre del grupo, tu nombre en
              él, tus puntos y tu posición solo los ven los miembros de ese grupo. Tus respuestas
              del día las ven los demás miembros que ya han terminado el reto de ese día, y solo
              durante ese día. Si sales de un grupo, no guardamos nada de él; si te expulsan,
              guardamos que no puedes volver a entrar en ese grupo.
            </li>
            <li>
              Tu <strong>código de cuenta</strong>, solo si decides crearlo para jugar desde otros
              dispositivos. Lo guardamos cifrado (solo un resumen que no permite recuperarlo) y
              nunca se muestra a otros jugadores. No te pedimos el email.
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
            dispositivos si creas un código de cuenta, mostrar el ranking a quien se pone nombre,
            mostrar a los miembros de cada grupo su ranking y sus respuestas del día, y calcular el
            porcentaje de jugadores que dio cada respuesta (que solo se muestra de forma agregada,
            sin identificar a nadie). No hay publicidad, ni analítica de terceros, ni perfiles
            comerciales.
          </p>
        </Section>

        <Section title="Base legal">
          <p>
            Tratamos tus datos porque son necesarios para prestarte el servicio que pides al jugar
            (artículo 6.1.b del Reglamento General de Protección de Datos). Crear un código de
            cuenta es opcional.
          </p>
        </Section>

        <Section title="Cuánto tiempo los guardamos">
          <p>
            Si juegas sin código de cuenta, tus datos se borran automáticamente cuando pasan 365
            días sin que juegues. Si has creado un código, se conservan hasta que borres tu cuenta.
            Tu nombre en el ranking sigue la misma regla. Tus grupos también, salvo que salgas antes
            de uno: entonces se borra al momento tu pertenencia a ese grupo.
          </p>
          <p>
            En los dos casos puedes borrarlos cuando quieras desde «Tu cuenta», con el botón «Borrar
            mis datos»: se eliminan al momento tu identificador, tu código de cuenta, tu nombre en
            el ranking, tus grupos, tus partidas y tus estadísticas. Los registros técnicos de los
            proveedores se conservan durante el tiempo limitado que fija cada uno.
          </p>
        </Section>

        <Section title="Encargados del tratamiento">
          <ul className="list-disc pl-6">
            <li>
              <strong>Supabase</strong>: base de datos, inicio de sesión, creación del código de
              cuenta y alojamiento de las fotos de los hechos del año (al verlas, tu navegador se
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

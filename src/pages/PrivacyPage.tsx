// Política de privacidad (spec privacy-compliance).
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

function ContactLink() {
  const { contactEmail } = PRIVACY_CONTROLLER;
  return (
    <a href={`mailto:${contactEmail}`} className="font-bold wrap-anywhere underline">
      {contactEmail}
    </a>
  );
}

export function PrivacyPage() {
  return (
    <Page title="Privacidad" documentTitle="Política de privacidad">
      <CrtFrame className="flex flex-col gap-6 text-xl">
        <p className="text-muted">Última actualización: {PRIVACY_UPDATED}.</p>

        <p>
          Esta política explica qué datos tratamos cuando juegas a Back to Nostalgia, para qué los
          usamos y qué puedes hacer con ellos. Para jugar no te pedimos ni tu nombre ni tu email.
        </p>

        <Section title="Quiénes somos">
          <p>
            El responsable del tratamiento de tus datos es {PRIVACY_CONTROLLER.name}. Para cualquier
            duda sobre tu privacidad, escríbenos a <ContactLink />.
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
            cuenta, ponerte un nombre o unirte a un grupo es opcional.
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

        <Section title="Con quién compartimos tus datos">
          <p>
            Usamos dos proveedores que tratan tus datos solo por encargo nuestro y siguiendo
            nuestras instrucciones (encargados del tratamiento):
          </p>
          <ul className="list-disc pl-6">
            <li>
              <strong>Supabase</strong>: base de datos, inicio de sesión, creación del código de
              cuenta y alojamiento de las fotos de los hechos del año (al verlas, tu navegador se
              conecta a Supabase).
            </li>
            <li>
              <strong>Vercel</strong>: alojamiento de la web. Te sirve los ficheros del juego y,
              para ello, trata datos técnicos de las conexiones, como tu dirección IP.
            </li>
          </ul>
          <p>No vendemos tus datos ni los cedemos a nadie más.</p>
        </Section>

        <Section title="Transferencias fuera de la Unión Europea">
          <p>
            Tus datos de juego (tu identificador, tus partidas, tu nombre, tus grupos y tu código de
            cuenta) se guardan en la Unión Europea, en Fráncfort (Alemania).
          </p>
          <p>
            Supabase y Vercel son empresas de fuera de la Unión Europea y pueden acceder a algunos
            datos desde otros países, sobre todo desde Estados Unidos: para darnos soporte técnico o
            para servirte la web desde el servidor más cercano. Ese acceso está cubierto por las
            cláusulas contractuales tipo aprobadas por la Comisión Europea, que los dos incluyen en
            su contrato de tratamiento de datos con nosotros. Vercel, además, está adherida al Marco
            de Privacidad de Datos UE-EE. UU.
          </p>
        </Section>

        <Section title="Cookies y almacenamiento en tu navegador">
          <p>No usamos cookies. En tu navegador guardamos solo lo necesario para jugar:</p>
          <ul className="list-disc pl-6">
            <li>
              tu <strong>sesión</strong>, para recordarte cuando vuelves sin pedirte nada;
            </li>
            <li>
              tus <strong>ajustes de sonido</strong>;
            </li>
            <li>
              los <strong>ficheros del juego</strong>, para que cargue rápido y puedas instalarlo
              como una app.
            </li>
          </ul>
          <p>
            No hay cookies de publicidad ni de analítica, ni nuestras ni de nadie. Como todo lo que
            guardamos es estrictamente necesario para que el juego funcione, no hace falta pedirte
            permiso, y por eso no verás un banner de cookies. «Borrar mis datos» quita también la
            sesión y los ajustes de sonido de este navegador.
          </p>
        </Section>

        <Section title="Cómo protegemos tus datos">
          <ul className="list-disc pl-6">
            <li>Todas las conexiones con el juego van cifradas.</li>
            <li>
              Nadie puede leer la base de datos directamente: solo se accede a través de las
              funciones del juego, y cada una devuelve únicamente lo que te corresponde ver.
            </li>
            <li>
              Tus partidas no las puede leer nadie más, salvo las respuestas del día que ven los
              miembros de tus grupos que ya han terminado el reto. En los rankings solo se ven tus
              puntos y tu posición. Los datos de cada grupo solo los ven sus miembros.
            </li>
            <li>
              Tu código de cuenta no se guarda en claro: solo un resumen que no permite recuperarlo.
            </li>
            <li>
              Los datos de quien deja de jugar sin código de cuenta se borran solos al cabo de un
              año.
            </li>
          </ul>
        </Section>

        <Section title="Tus derechos">
          <p>
            Puedes acceder a tus datos, rectificarlos, suprimirlos, oponerte a su tratamiento,
            limitarlo y pedir su portabilidad escribiendo a <ContactLink />. La supresión la puedes
            hacer tú mismo con «Borrar mis datos». Si crees que no hemos atendido bien tu solicitud,
            puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).
          </p>
        </Section>

        <Section title="Cambios en esta política">
          <p>
            Si cambiamos esta política, publicaremos la versión nueva en esta misma página y
            actualizaremos la fecha de «Última actualización» que ves arriba.
          </p>
        </Section>
      </CrtFrame>
    </Page>
  );
}

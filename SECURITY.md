# Política de seguridad

Si has encontrado una vulnerabilidad en Back to Nostalgia, gracias por avisarnos. Cuéntanosla en privado para que podamos corregirla antes de que nadie la aproveche.

## Cómo avisar

- **Desde GitHub:** en la pestaña **Security** de este repositorio, pulsa **Report a vulnerability**. Solo lo veremos nosotros.
- **Por email**, si no tienes cuenta de GitHub: escribe a [tnosltalgia.dev@gmail.com](mailto:tnosltalgia.dev@gmail.com).

Incluye lo que necesitemos para reproducirla: qué has hecho, qué ha pasado y qué esperabas. Si puedes, añade las peticiones o una captura.

No abras un issue ni un pull request público para una vulnerabilidad.

## Qué entra

- El juego en producción: https://backtonostalgia.vercel.app.
- La API de Supabase que usa el juego: sus funciones, sus permisos y la Edge Function `account-code`.
- El código de este repositorio y sus workflows de GitHub Actions.

## Qué no entra

- Los ataques de denegación de servicio y las pruebas de carga.
- La ingeniería social y el phishing.
- Los fallos de los propios servicios de Supabase, Vercel o GitHub: avísales a ellos.
- Los informes de herramientas automáticas sin una forma real de aprovechar el fallo.

## Normas

- **Usa solo tus propias cuentas.** No accedas, modifiques ni borres datos de otros jugadores. Si para demostrar el fallo necesitas dos jugadores, crea tú los dos.
- **No automatices peticiones masivas** contra producción ni la degrades para el resto.
- **No publiques el fallo** hasta que esté corregido y te lo confirmemos.
- Si accedes sin querer a datos de otra persona, para, no los guardes y cuéntanoslo en tu aviso.

## Qué puedes esperar

Back to Nostalgia es un proyecto pequeño. Te responderemos en cuanto podamos, te diremos si confirmamos el fallo y te avisaremos cuando esté corregido. Si quieres, te citaremos al anunciar la corrección.

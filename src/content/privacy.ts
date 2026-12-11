// Datos de la política de privacidad que dependen de quién publica el juego.
// DE MOMENTO SON DATOS DE EJEMPLO (no reales): sustituirlos por el nombre del
// responsable y un email de contacto reales antes de anunciar el juego.

export const PRIVACY_CONTROLLER = {
  name: 'Back to Nostalgia (responsable de ejemplo)',
  contactEmail: 'privacidad@example.com',
} as const;

/** Fecha de la última actualización de la política. */
export const PRIVACY_UPDATED = '11 de diciembre de 2026';

/** true mientras los datos del responsable sean marcadores o de ejemplo. */
export function privacyHasPlaceholders(
  controller: { name: string; contactEmail: string } = PRIVACY_CONTROLLER,
): boolean {
  return (
    controller.name.startsWith('[') ||
    controller.contactEmail.startsWith('[') ||
    /ejemplo/i.test(controller.name) ||
    controller.contactEmail.endsWith('@example.com')
  );
}

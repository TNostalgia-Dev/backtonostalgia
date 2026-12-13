// Datos de la política de privacidad que dependen de quién publica el juego.

export const PRIVACY_CONTROLLER = {
  name: 'Back to Nostalgia',
  contactEmail: 'tnosltalgia.dev@gmail.com',
} as const;

/** Fecha de la última actualización de la política. */
export const PRIVACY_UPDATED = '13 de diciembre de 2026';

/** true si los datos del responsable son marcadores o de ejemplo: la política no debe publicarse así. */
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

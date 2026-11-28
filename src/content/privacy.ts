// Datos de la política de privacidad que dependen de quién publica el juego.
// RELLENAR ANTES DEL LANZAMIENTO (tarea 12.3): nombre del responsable y
// email de contacto para ejercer los derechos.

export const PRIVACY_CONTROLLER = {
  name: '[Nombre del responsable]',
  contactEmail: '[email de contacto]',
} as const;

/** Fecha de la última actualización de la política. */
export const PRIVACY_UPDATED = '28 de noviembre de 2026';

/** true mientras falten los datos del responsable. */
export function privacyHasPlaceholders(
  controller: { name: string; contactEmail: string } = PRIVACY_CONTROLLER,
): boolean {
  return controller.name.startsWith('[') || controller.contactEmail.startsWith('[');
}

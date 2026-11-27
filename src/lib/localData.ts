// Datos de la app en localStorage (ajustes de audio, etc.). Todas las claves
// llevan este prefijo para poder borrarlas juntas al borrar la cuenta. La
// sesión de Supabase la gestiona supabase-js (se borra al cerrar sesión).
export const APP_STORAGE_PREFIX = 'bn:';

export function clearAppData(storage: Storage = window.localStorage): void {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(
    (key): key is string => key?.startsWith(APP_STORAGE_PREFIX) ?? false,
  );
  for (const key of keys) {
    storage.removeItem(key);
  }
}

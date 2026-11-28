// TEMPORAL: bug deliberado para comprobar el informe del quality gate. No fusionar.
export function sonarProbe(value: number): boolean {
  return value === value;
}

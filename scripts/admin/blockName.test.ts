import { describe, expect, it } from 'vitest';
import { USAGE, blockNameMessage, parseBlockNameArgs } from './blockName.ts';

describe('parseBlockNameArgs', () => {
  it('lee el entorno y el nombre', () => {
    expect(parseBlockNameArgs(['--env', 'dev', 'Insulto99'])).toEqual({
      ok: true,
      env: 'dev',
      name: 'Insulto99',
    });
  });

  it('admite un nombre con espacios', () => {
    expect(parseBlockNameArgs(['--env', 'local', 'Mal Nombre'])).toMatchObject({
      ok: true,
      name: 'Mal Nombre',
    });
  });

  it('sin --env o con un entorno desconocido da el uso', () => {
    expect(parseBlockNameArgs(['Insulto99'])).toEqual({ ok: false, error: USAGE });
    expect(parseBlockNameArgs(['--env', 'staging', 'Insulto99'])).toEqual({
      ok: false,
      error: USAGE,
    });
  });

  it('sin nombre, o con más de uno, da error de uso', () => {
    for (const args of [
      ['--env', 'dev'],
      ['--env', 'dev', '  '],
      ['--env', 'dev', 'Uno', 'Dos'],
    ]) {
      const result = parseBlockNameArgs(args);
      expect(result.ok).toBe(false);
      expect(result.ok === false && result.error).toContain(USAGE);
    }
  });

  it('una opción desconocida da error de uso', () => {
    const result = parseBlockNameArgs(['--env', 'dev', '--force', 'Insulto99']);
    expect(result.ok === false && result.error).toContain(USAGE);
  });

  it('en prod exige --confirm-prod', () => {
    expect(parseBlockNameArgs(['--env', 'prod', 'Insulto99'])).toEqual({
      ok: false,
      error: 'Para retirar un nombre en producción añade --confirm-prod',
    });
    expect(parseBlockNameArgs(['--env', 'prod', '--confirm-prod', 'Insulto99'])).toEqual({
      ok: true,
      env: 'prod',
      name: 'Insulto99',
    });
  });
});

describe('blockNameMessage', () => {
  it('dice a cuántos jugadores se ha quitado el nombre', () => {
    expect(blockNameMessage('dev', { status: 'ok', name: 'Insulto99', cleared: 0 })).toEqual({
      ok: true,
      message: 'dev: "Insulto99" bloqueado; ningún jugador lo tenía.',
    });
    expect(blockNameMessage('prod', { status: 'ok', name: 'Insulto99', cleared: 1 }).message).toBe(
      'prod: "Insulto99" bloqueado; se lo ha quitado a 1 jugador.',
    );
    expect(blockNameMessage('local', { status: 'ok', name: 'Insulto99', cleared: 2 }).message).toBe(
      'local: "Insulto99" bloqueado; se lo ha quitado a 2 jugadores.',
    );
  });

  it('un nombre no válido es un error', () => {
    const result = blockNameMessage('dev', { status: 'invalid' });
    expect(result.ok).toBe(false);
    expect(result.message).toContain('No se ha bloqueado nada');
  });
});

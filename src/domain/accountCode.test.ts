import { describe, expect, it } from 'vitest';
import * as server from '../../supabase/functions/_shared/accountCode.ts';
import {
  ACCOUNT_CODE_ALPHABET,
  ACCOUNT_CODE_EMAIL_DOMAIN,
  ACCOUNT_CODE_ID_LENGTH,
  ACCOUNT_CODE_LENGTH,
  accountCodeCredentials,
  formatAccountCode,
  normalizeAccountCode,
} from './accountCode';

describe('normalizeAccountCode', () => {
  it('acepta el código tal como se muestra', () => {
    expect(normalizeAccountCode('K3P7-QX2M-9ABC-DEFG')).toBe('K3P7QX2M9ABCDEFG');
  });

  it('acepta minúsculas, espacios y sin guiones', () => {
    expect(normalizeAccountCode('  k3p7 qx2m9abc-defg ')).toBe('K3P7QX2M9ABCDEFG');
  });

  it('lee O como 0 e I y L como 1', () => {
    expect(normalizeAccountCode('OOOO-IIII-LLLL-oil0')).toBe('0000111111110110');
  });

  it('rechaza longitudes distintas de 16', () => {
    expect(normalizeAccountCode('K3P7-QX2M-9ABC-DEF')).toBeNull();
    expect(normalizeAccountCode('K3P7-QX2M-9ABC-DEFGH')).toBeNull();
    expect(normalizeAccountCode('')).toBeNull();
  });

  it('rechaza caracteres fuera del alfabeto', () => {
    expect(normalizeAccountCode('K3P7-QX2M-9ABC-DEFU')).toBeNull();
    expect(normalizeAccountCode('K3P7-QX2M-9ABC-DEF!')).toBeNull();
    expect(normalizeAccountCode('K3P7_QX2M_9ABC_DEFG')).toBeNull();
  });
});

describe('formatAccountCode', () => {
  it('separa en cuatro grupos de cuatro', () => {
    expect(formatAccountCode('K3P7QX2M9ABCDEFG')).toBe('K3P7-QX2M-9ABC-DEFG');
  });
});

describe('accountCodeCredentials', () => {
  it('forma el email sintético con el identificador y usa el resto como contraseña', () => {
    expect(accountCodeCredentials('K3P7QX2M9ABCDEFG')).toEqual({
      email: 'k3p7qx@cuentas.backtonostalgia.invalid',
      password: '2M9ABCDEFG',
    });
  });
});

describe('copia de la Edge Function', () => {
  it('usa las mismas constantes', () => {
    expect(server.ACCOUNT_CODE_ALPHABET).toBe(ACCOUNT_CODE_ALPHABET);
    expect(server.ACCOUNT_CODE_LENGTH).toBe(ACCOUNT_CODE_LENGTH);
    expect(server.ACCOUNT_CODE_ID_LENGTH).toBe(ACCOUNT_CODE_ID_LENGTH);
    expect(server.ACCOUNT_CODE_EMAIL_DOMAIN).toBe(ACCOUNT_CODE_EMAIL_DOMAIN);
  });

  it('genera códigos válidos y con el mismo formato y credenciales que el cliente', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const code = server.generateAccountCode();
      codes.add(code);
      expect(normalizeAccountCode(code)).toBe(code);
      expect(server.formatAccountCode(code)).toBe(formatAccountCode(code));
      expect(server.accountCodeCredentials(code)).toEqual(accountCodeCredentials(code));
    }
    expect(codes.size).toBe(1000);
  });

  it('usa todo el alfabeto', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      for (const char of server.generateAccountCode()) seen.add(char);
    }
    expect(seen.size).toBe(ACCOUNT_CODE_ALPHABET.length);
  });
});

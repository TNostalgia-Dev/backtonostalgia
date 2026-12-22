// Normaliza las licencias de las fuentes de imágenes a las cuatro admitidas
// (spec year-facts, "Licencias de las imágenes"): dominio público, CC0, CC BY y
// CC BY-SA. Todo lo demás (NC, ND, GFDL, FAL, desconocidas) se descarta.
import { LICENSE_PATTERN } from './schema.ts';

export interface License {
  /** Nombre normalizado: "Dominio público", "CC0 1.0", "CC BY-SA 4.0", "CC BY 3.0 ES"… */
  license: string;
  license_url: string | null;
}

const PUBLIC_DOMAIN: License = {
  license: 'Dominio público',
  license_url: 'https://creativecommons.org/publicdomain/mark/1.0/',
};
const CC0: License = {
  license: 'CC0 1.0',
  license_url: 'https://creativecommons.org/publicdomain/zero/1.0/',
};

function ccUrl(kind: 'by' | 'by-sa', version: string, jurisdiction?: string): string {
  const suffix = jurisdiction === undefined ? '' : `${jurisdiction.toLowerCase()}/`;
  return `https://creativecommons.org/licenses/${kind}/${version}/${suffix}`;
}

function cc(kind: 'by' | 'by-sa', version: string, jurisdiction?: string): License | null {
  const name = `CC ${kind.toUpperCase()} ${version}${jurisdiction === undefined ? '' : ` ${jurisdiction.toUpperCase()}`}`;
  return LICENSE_PATTERN.test(name)
    ? { license: name, license_url: ccUrl(kind, version, jurisdiction) }
    : null;
}

/**
 * Licencia de Wikimedia Commons a partir de su extmetadata: el código License
 * ("cc-by-sa-4.0", "pd", "cc0") y, si no lo hay, LicenseShortName.
 */
export function commonsLicense(meta: {
  License?: string;
  LicenseShortName?: string;
  NonFree?: string;
}): License | null {
  if (meta.NonFree === 'true' || meta.NonFree === 'True') {
    return null;
  }
  const code = (meta.License ?? '').trim().toLowerCase();
  if (code === 'pd' || code.startsWith('pd-')) {
    return PUBLIC_DOMAIN;
  }
  if (code === 'cc0' || code === 'cc-zero') {
    return CC0;
  }
  const match = /^cc-(by|by-sa)-([0-9]\.[0-9])(?:-([a-z]{2}|igo))?$/.exec(code);
  if (match?.[1] !== undefined && match[2] !== undefined) {
    return cc(match[1] as 'by' | 'by-sa', match[2], match[3]);
  }
  if (code !== '') {
    return null;
  }
  const short = (meta.LicenseShortName ?? '').trim();
  if (/^public domain$/i.test(short)) {
    return PUBLIC_DOMAIN;
  }
  if (/^cc0( 1\.0)?$/i.test(short)) {
    return CC0;
  }
  const shortMatch = /^CC (BY|BY-SA) ([0-9]\.[0-9])(?: ([A-Za-z]{2}|IGO))?$/i.exec(short);
  if (shortMatch?.[1] !== undefined && shortMatch[2] !== undefined) {
    return cc(shortMatch[1].toLowerCase() as 'by' | 'by-sa', shortMatch[2], shortMatch[3]);
  }
  return null;
}

/** Licencia de Openverse: license ("by", "by-sa", "cc0", "pdm") y license_version. */
export function openverseLicense(license: string, version: string | null): License | null {
  switch (license) {
    case 'pdm':
      return PUBLIC_DOMAIN;
    case 'cc0':
      return CC0;
    case 'by':
    case 'by-sa':
      return version === null ? null : cc(license, version);
    default:
      return null;
  }
}

/** Texto plano a partir del HTML de los metadatos de Commons. */
export function stripHtml(html: string): string {
  return html
    .replace(/<div[^>]*display:\s*none[^>]*>[\s\S]*?<\/div>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

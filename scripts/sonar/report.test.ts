import { describe, expect, it, vi } from 'vitest';
import {
  collectReport,
  componentPath,
  createGet,
  formatAnnotations,
  formatSummary,
  formatText,
  MAX_ROWS,
  parseProperties,
  type Condition,
  type Finding,
  type GateReport,
  type Get,
} from './report.ts';

const KEY = 'backtonostalgia';

function condition(overrides: Partial<Condition> & { metricKey: string }): Condition {
  return { status: 'ERROR', comparator: 'GT', errorThreshold: '1', ...overrides };
}

/** `get` falso: responde según la ruta y registra las llamadas. */
function fakeGet(responses: Record<string, unknown>) {
  const calls: { path: string; params: Record<string, string> }[] = [];
  const get: Get = (path, params) => {
    calls.push({ path, params });
    if (!(path in responses)) return Promise.reject(new Error(`ruta inesperada ${path}`));
    return Promise.resolve(responses[path]);
  };
  return { get, calls };
}

const TASK_OK = { task: { status: 'SUCCESS', analysisId: 'AN-1' } };

function finding(i: number, overrides: Partial<Finding> = {}): Finding {
  return {
    path: `src/f${String(i)}.ts`,
    line: i,
    rule: 'ts:S1',
    message: `m${String(i)}`,
    ...overrides,
  };
}

describe('parseProperties', () => {
  it('lee clave=valor e ignora comentarios y líneas vacías', () => {
    expect(
      parseProperties(
        '# comentario\nsonar.projectKey=backtonostalgia\n\nceTaskId = AX-1\r\nurl=http://h:9000/a=b',
      ),
    ).toEqual({
      'sonar.projectKey': 'backtonostalgia',
      ceTaskId: 'AX-1',
      url: 'http://h:9000/a=b',
    });
  });
});

describe('componentPath', () => {
  it('quita el prefijo del proyecto', () => {
    expect(componentPath(KEY, 'backtonostalgia:src/index.css')).toBe('src/index.css');
    expect(componentPath(KEY, 'otro:src/a.ts')).toBe('otro:src/a.ts');
  });
});

describe('collectReport', () => {
  it('sin tarea de análisis, el análisis falló antes del gate', async () => {
    const { get, calls } = fakeGet({});
    const report = await collectReport({ projectKey: KEY, ceTaskId: undefined, get });
    expect(report.status).toBe('analysis-failed');
    expect(calls).toHaveLength(0);
    expect(formatText(report)).toMatch(
      /falló antes de evaluar el quality gate.*\n.*log del scanner/,
    );
  });

  it('con la tarea en FAILED, informa del error de la tarea', async () => {
    const { get } = fakeGet({
      '/api/ce/task': { task: { status: 'FAILED', errorMessage: 'sin memoria' } },
    });
    const report = await collectReport({ projectKey: KEY, ceTaskId: 'T1', get });
    expect(report).toEqual({
      status: 'analysis-failed',
      reason: 'la tarea de análisis T1 terminó en FAILED: sin memoria',
    });
  });

  it('consulta el gate del análisis concreto y solo el detalle de las condiciones en ERROR', async () => {
    const { get, calls } = fakeGet({
      '/api/ce/task': TASK_OK,
      '/api/qualitygates/project_status': {
        projectStatus: {
          status: 'ERROR',
          conditions: [
            condition({ metricKey: 'reliability_rating', actualValue: '2' }),
            condition({
              metricKey: 'coverage',
              status: 'OK',
              comparator: 'LT',
              errorThreshold: '80',
              actualValue: '98',
            }),
          ],
        },
      },
      '/api/issues/search': {
        issues: [
          {
            rule: 'css:S4654',
            component: 'backtonostalgia:src/index.css',
            line: 268,
            message: 'Unexpected unknown value',
            impacts: [{ softwareQuality: 'RELIABILITY', severity: 'HIGH' }],
          },
        ],
        paging: { total: 1 },
      },
    });

    const report = await collectReport({ projectKey: KEY, ceTaskId: 'T1', get });

    expect(calls.map((c) => c.path)).toEqual([
      '/api/ce/task',
      '/api/qualitygates/project_status',
      '/api/issues/search',
    ]);
    expect(calls[0]?.params).toEqual({ id: 'T1' });
    expect(calls[1]?.params).toEqual({ analysisId: 'AN-1' });
    expect(calls[2]?.params).toMatchObject({
      components: KEY,
      resolved: 'false',
      impactSoftwareQualities: 'RELIABILITY',
    });
    expect(report).toEqual({
      status: 'failed',
      conditions: [
        {
          condition: expect.objectContaining({ metricKey: 'reliability_rating' }) as unknown,
          detail: {
            kind: 'findings',
            source: 'RELIABILITY',
            total: 1,
            items: [
              {
                path: 'src/index.css',
                line: 268,
                rule: 'css:S4654',
                severity: 'HIGH',
                message: 'Unexpected unknown value',
              },
            ],
          },
        },
      ],
    });
  });

  it('gate en verde: el fallo del scanner es de otra cosa', async () => {
    const { get } = fakeGet({
      '/api/ce/task': TASK_OK,
      '/api/qualitygates/project_status': { projectStatus: { status: 'OK', conditions: [] } },
    });
    const report = await collectReport({ projectKey: KEY, ceTaskId: 'T1', get });
    expect(report).toEqual({ status: 'passed' });
    expect(formatText(report)).toContain('otro motivo');
  });

  it('cobertura: pide los ficheros ordenados de menos a más y descarta los que están al 100 %', async () => {
    const { get, calls } = fakeGet({
      '/api/ce/task': TASK_OK,
      '/api/qualitygates/project_status': {
        projectStatus: {
          status: 'ERROR',
          conditions: [
            condition({
              metricKey: 'coverage',
              comparator: 'LT',
              errorThreshold: '80',
              actualValue: '72.5',
            }),
          ],
        },
      },
      '/api/measures/component_tree': {
        components: [
          {
            key: 'k:src/a.ts',
            path: 'src/a.ts',
            measures: [
              { metric: 'coverage', value: '40.0' },
              { metric: 'uncovered_lines', value: '12' },
            ],
          },
          {
            key: 'k:src/b.ts',
            path: 'src/b.ts',
            measures: [{ metric: 'coverage', value: '100.0' }],
          },
        ],
      },
    });
    const report = await collectReport({ projectKey: KEY, ceTaskId: 'T1', get });
    expect(calls[2]?.params).toMatchObject({
      metricSort: 'coverage',
      asc: 'true',
      qualifiers: 'FIL',
    });

    const text = formatText(report);
    expect(text).toContain('✗ Cobertura: 72.5 % (mínimo 80 %)');
    expect(text).toContain('src/a.ts  40.0 % (12 líneas sin cubrir)');
    expect(text).not.toContain('src/b.ts');
  });

  it('una condición sin detalle conocido se muestra solo con su valor y umbral', async () => {
    const { get, calls } = fakeGet({
      '/api/ce/task': TASK_OK,
      '/api/qualitygates/project_status': {
        projectStatus: {
          status: 'ERROR',
          conditions: [condition({ metricKey: 'bugs', errorThreshold: '0', actualValue: '3' })],
        },
      },
    });
    const report = await collectReport({ projectKey: KEY, ceTaskId: 'T1', get });
    expect(calls).toHaveLength(2);
    expect(formatText(report)).toBe(
      'SonarQube: el quality gate ha fallado.\n\nCondiciones que no se cumplen:\n  ✗ bugs: 3 (máximo 0)',
    );
  });
});

describe('formatText', () => {
  it('muestra ratings como letra y recorta las listas largas', () => {
    const items = Array.from({ length: MAX_ROWS + 7 }, (_, i) => finding(i + 1));
    const report: GateReport = {
      status: 'failed',
      conditions: [
        {
          condition: condition({ metricKey: 'reliability_rating', actualValue: '3' }),
          detail: { kind: 'findings', source: 'RELIABILITY', items, total: items.length },
        },
      ],
    };
    const text = formatText(report);
    expect(text).toContain('✗ Reliability rating: C (exige A o mejor)');
    expect(text).toContain('Reliability rating — Bugs abiertos (reliability):');
    expect(text).toContain(`src/f${String(MAX_ROWS)}.ts`);
    expect(text).not.toContain(`src/f${String(MAX_ROWS + 1)}.ts`);
    expect(text).toContain('… y 7 más');
  });
});

describe('formatAnnotations', () => {
  const report: GateReport = {
    status: 'failed',
    conditions: [
      {
        condition: condition({ metricKey: 'security_hotspots_reviewed' }),
        detail: {
          kind: 'findings',
          source: 'HOTSPOT',
          items: [finding(1, { rule: 'hs:1' })],
          total: 1,
        },
      },
      {
        condition: condition({ metricKey: 'reliability_rating' }),
        detail: {
          kind: 'findings',
          source: 'RELIABILITY',
          items: [
            finding(2, { rule: 'css:S4654', message: 'valor 100% raro,\nsegunda línea' }),
            finding(3, { line: undefined }),
          ],
          total: 2,
        },
      },
    ],
  };

  it('va en orden reliability → hotspots, omite lo que no tiene línea y escapa', () => {
    expect(formatAnnotations(report)).toEqual([
      '::error file=src/f2.ts,line=2,title=SonarQube css%3AS4654::valor 100%25 raro,%0Asegunda línea',
      '::error file=src/f1.ts,line=1,title=SonarQube hs%3A1::m1',
    ]);
  });

  it('no pasa del máximo', () => {
    const items = Array.from({ length: 15 }, (_, i) => finding(i + 1));
    const many: GateReport = {
      status: 'failed',
      conditions: [
        {
          condition: condition({ metricKey: 'reliability_rating' }),
          detail: { kind: 'findings', source: 'RELIABILITY', items, total: 15 },
        },
      ],
    };
    expect(formatAnnotations(many)).toHaveLength(10);
  });

  it('no hay anotaciones si el gate no falló', () => {
    expect(formatAnnotations({ status: 'passed' })).toEqual([]);
  });
});

describe('formatSummary', () => {
  it('tabla de condiciones y lista de detalles en Markdown', () => {
    const summary = formatSummary({
      status: 'failed',
      conditions: [
        {
          condition: condition({ metricKey: 'sqale_rating', actualValue: '2' }),
          detail: {
            kind: 'debt',
            ratio: '6.1',
            minutes: '600',
            items: [finding(1, { message: 'a | b' })],
            total: 1,
          },
        },
      ],
    });
    expect(summary).toContain('| Maintainability rating | B | exige A o mejor |');
    expect(summary).toContain('- Ratio de deuda técnica: 6.1 % (10 h)');
    expect(summary).toContain('- src/f1.ts:1  ts:S1  a \\| b');
  });
});

describe('createGet', () => {
  it('hace GET con autenticación Basic y los parámetros en la URL', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ ok: 1 }));
    const get = createGet({
      host: 'http://localhost:9000',
      user: 'admin',
      password: 'pw',
      fetch: fetchMock,
    });

    await expect(get('/api/ce/task', { id: 'T 1' })).resolves.toEqual({ ok: 1 });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url instanceof URL ? url.href : url).toBe('http://localhost:9000/api/ce/task?id=T+1');
    expect(init?.headers).toEqual({ Authorization: `Basic ${btoa('admin:pw')}` });
  });

  it('falla si la API responde con error', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response('no', { status: 401 }));
    const get = createGet({ host: 'http://h', user: 'admin', password: 'x', fetch: fetchMock });
    await expect(get('/api/ce/task', {})).rejects.toThrow('/api/ce/task respondió HTTP 401');
  });
});

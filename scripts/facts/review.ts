// pnpm content:facts:review [--from AAAA] [--to AAAA] [--dir <carpeta>] [--port 4177]
//
// Sirve en http://127.0.0.1:<puerto> la hoja de revisión de un rango de años
// (spec year-facts, "Hoja de revisión por tanda"). Aprobar escribe la huella de
// revisión; rechazar la imagen la apunta en rejected_images y deja el hecho
// pendiente; rechazar el hecho lo borra del fichero. Solo escucha en local.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { parseArgs } from 'node:util';
import { FactsDirMissing, listYears, parseRange, readYear, resolveFactsDir } from './load.ts';
import { applyAction, parseAction, ReviewFailure } from './reviewActions.ts';
import { renderReviewPage } from './reviewPage.ts';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    dir: { type: 'string' },
    from: { type: 'string' },
    to: { type: 'string' },
    port: { type: 'string', default: '4177' },
  },
});

let range: { from?: number; to?: number };
try {
  range = parseRange(values.from, values.to);
} catch (error) {
  fail((error as Error).message);
}
const dir = resolveFactsDir(values.dir);
try {
  await listYears(dir);
} catch (error) {
  if (error instanceof FactsDirMissing) fail(error.message);
  throw error;
}

async function selectedYears() {
  const years = (await listYears(dir)).filter(
    (year) =>
      (range.from === undefined || year >= range.from) &&
      (range.to === undefined || year <= range.to),
  );
  return Promise.all(years.map((year) => readYear(dir, year)));
}

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

function send(response: ServerResponse, status: number, type: string, body: string): void {
  response.writeHead(status, {
    'Content-Type': `${type}; charset=utf-8`,
    'Cache-Control': 'no-store',
  });
  response.end(body);
}

const title = `Revisión de hechos ${String(range.from ?? 'inicio')}–${String(range.to ?? 'fin')}`;

const server = createServer((request, response) => {
  void (async () => {
    try {
      if (request.method === 'GET' && request.url === '/') {
        send(response, 200, 'text/html', renderReviewPage(await selectedYears(), title));
        return;
      }
      // Solo JSON: un formulario de otra web no puede enviarlo sin permiso (CORS).
      if (
        request.method === 'POST' &&
        request.url === '/api/action' &&
        request.headers['content-type'] === 'application/json'
      ) {
        const action = parseAction(await readBody(request));
        await applyAction(dir, action);
        console.log(`  ${action.action} ${action.id}`);
        send(response, 200, 'application/json', '{"ok":true}');
        return;
      }
      send(response, 404, 'text/plain', 'No encontrado');
    } catch (error) {
      const status = error instanceof ReviewFailure || error instanceof SyntaxError ? 400 : 500;
      send(response, status, 'text/plain', (error as Error).message);
    }
  })();
});

server.listen(Number(values.port), '127.0.0.1', () => {
  console.log(`✓ Hoja de revisión en http://127.0.0.1:${values.port}/ (Ctrl+C para terminar)`);
});

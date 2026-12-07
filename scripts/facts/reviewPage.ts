// HTML de la hoja de revisión (design.md, decisión 8). Herramienta local de
// desarrollo: carga las imágenes desde sus fuentes originales, fuera de la web
// del juego y de su CSP.
import { validateFacts, isReviewed, type YearFile } from './schema.ts';

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Avisos y errores de validación de cada hecho, por id. */
function notesByFact(file: YearFile): Map<string, string[]> {
  const notes = new Map<string, string[]>();
  const { issues, warnings } = validateFacts([{ name: `${String(file.year)}.json`, data: file }]);
  for (const note of [
    ...issues.map((i) => ({ ...i, kind: '✗' })),
    ...warnings.map((w) => ({ ...w, kind: '!' })),
  ]) {
    const index = /^facts\.([0-9]+)/.exec(note.path)?.[1];
    const fact = index === undefined ? undefined : file.facts[Number(index)];
    const key = fact?.id ?? '';
    if (key === '') continue;
    notes.set(key, [...(notes.get(key) ?? []), `${note.kind} ${note.message}`]);
  }
  return notes;
}

function factCard(file: YearFile, index: number, notes: Map<string, string[]>): string {
  const fact = file.facts[index];
  if (fact === undefined) return '';
  const done = isReviewed(fact);
  const data = `data-year="${String(file.year)}" data-id="${escapeHtml(fact.id)}"`;
  const image =
    fact.image === null
      ? `<div class="ilustracion">Ilustración: ${escapeHtml(fact.category)}</div>`
      : `<img src="${escapeHtml(fact.image.download_url)}" alt="${escapeHtml(fact.image.alt)}" loading="lazy">
         <p class="meta">${escapeHtml(fact.image.source)} · ${escapeHtml(fact.image.license)} ·
           ${fact.image.author === null ? 'sin autor' : escapeHtml(fact.image.author)} ·
           <a href="${escapeHtml(fact.image.page_url)}" target="_blank" rel="noreferrer">página de origen</a></p>
         <label>Texto alternativo <input name="alt" value="${escapeHtml(fact.image.alt)}"></label>
         <button data-action="alt" ${data}>Guardar texto alternativo</button>`;
  const warnings = (notes.get(fact.id) ?? []).map((n) => `<li>${escapeHtml(n)}</li>`).join('');
  return `<article class="${done ? 'revisado' : 'pendiente'}" id="h-${escapeHtml(fact.id)}">
  <header><strong>${escapeHtml(fact.id)}</strong> · ${escapeHtml(fact.category)} · ${escapeHtml(fact.scope)}
    · <span class="estado">${done ? 'Revisado' : 'Pendiente'}</span></header>
  ${image}
  <p class="texto">${escapeHtml(fact.text)}</p>
  <p><a href="${escapeHtml(fact.more_info)}" target="_blank" rel="noreferrer">Más información</a></p>
  ${warnings === '' ? '' : `<ul class="avisos">${warnings}</ul>`}
  <div class="acciones">
    <button data-action="approve" ${data}>Aprobar</button>
    ${fact.image === null ? '' : `<button data-action="reject-image" ${data}>Rechazar imagen</button>`}
    <button data-action="reject-fact" ${data}>Rechazar hecho</button>
  </div>
</article>`;
}

export function renderReviewPage(files: readonly YearFile[], title: string): string {
  const facts = files.flatMap((f) => f.facts);
  const pending = facts.filter((f) => !isReviewed(f)).length;
  const sections = files
    .map((file) => {
      const notes = notesByFact(file);
      const cards = file.facts.map((_, i) => factCard(file, i, notes)).join('\n');
      return `<section><h2>${String(file.year)} (${String(file.facts.length)} hechos)</h2>${cards}</section>`;
    })
    .join('\n');
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  body { font: 16px/1.4 system-ui, sans-serif; margin: 1rem auto; max-width: 70rem; padding: 0 1rem; }
  section { display: grid; grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr)); gap: 1rem; margin-bottom: 2rem; }
  h2 { grid-column: 1 / -1; margin: 1rem 0 0; }
  article { border: 2px solid #c90; border-radius: 6px; padding: .75rem; display: flex; flex-direction: column; gap: .4rem; }
  article.revisado { border-color: #2a2; background: #f3fff3; }
  img { width: 100%; max-height: 16rem; object-fit: contain; background: #eee; }
  .ilustracion { height: 8rem; display: grid; place-items: center; background: #eee; color: #555; }
  .meta { font-size: .85rem; color: #555; margin: 0; }
  .texto { font-size: 1.05rem; font-weight: 600; }
  .avisos { color: #a40; font-size: .9rem; padding-left: 1rem; }
  .acciones { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: auto; }
  input { width: 100%; }
</style>
</head>
<body>
<h1>${escapeHtml(title)}</h1>
<p>${String(facts.length)} hechos · ${String(pending)} pendientes de revisión</p>
${sections}
<script>
document.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'reject-fact' && !window.confirm('¿Borrar este hecho del fichero?')) return;
  const body = { action, year: Number(button.dataset.year), id: button.dataset.id };
  if (action === 'alt') body.alt = button.closest('article').querySelector('input[name=alt]').value;
  button.disabled = true;
  const response = await fetch('/api/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    window.alert(await response.text());
    button.disabled = false;
    return;
  }
  const scroll = window.scrollY;
  sessionStorage.setItem('scroll', String(scroll));
  window.location.reload();
});
const saved = sessionStorage.getItem('scroll');
if (saved !== null) window.scrollTo(0, Number(saved));
</script>
</body>
</html>`;
}

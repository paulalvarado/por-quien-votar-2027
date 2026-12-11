/**
 * Lee la investigación de /docs (Markdown) y la convierte en datos y HTML para el sitio.
 * La fuente de verdad son los documentos; el sitio no duplica datos.
 */
import { Marked } from 'marked';
import { BALLOT_CONCEJOS, findParty, partyOrder } from './site';

const RAW = import.meta.glob('/docs/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>;

/** Ruta relativa a /docs, p. ej. "fichas/ernesto-castro.md". */
export function getDoc(path: string): string {
  const md = RAW[`/docs/${path}`];
  if (md === undefined) throw new Error(`No existe docs/${path}`);
  return md;
}

export function listDocs(dir: string): string[] {
  return Object.keys(RAW)
    .map((k) => k.replace(/^\/docs\//, ''))
    .filter((k) => k.startsWith(`${dir}/`) && !k.slice(dir.length + 1).includes('/'))
    .sort();
}

// ---------- Markdown → HTML ----------

const EMOJI: Record<string, string> = {
  '📖': '<span class="tag">leída</span>',
  '🔎': '<span class="tag tag-muted">solo resumen</span>',
  '✅': '<span class="tag">hecho</span>',
  '🟡': '<span class="tag tag-muted">en curso</span>',
  '⚠️': '<strong>Atención:</strong>',
  '⚠': '<strong>Atención:</strong>',
};

/** Convierte un enlace relativo entre documentos en la URL del sitio. */
function docLinkToUrl(href: string, fromPath: string): string {
  if (/^[a-z]+:/i.test(href) || href.startsWith('#') || href.startsWith('/')) return href;
  const [file, hash] = href.split('#');
  const baseParts = fromPath.split('/').slice(0, -1);
  for (const seg of file.split('/')) {
    if (seg === '..') baseParts.pop();
    else if (seg !== '.' && seg !== '') baseParts.push(seg);
  }
  const target = baseParts.join('/');
  const anchor = hash ? `#${hash}` : '';
  const m = target.match(/^(fichas|diputados|alcaldias)\/(.+)\.md$/);
  if (m) {
    const [, dir, slug] = m;
    if (slug === '00-resumen') return `/${dir === 'fichas' ? 'candidatos' : dir}/${anchor}`;
    if (slug === '00-plantilla') return `/metodologia/${anchor}`;
    return `/${dir === 'fichas' ? 'candidatos' : dir}/${slug}/${anchor}`;
  }
  const map: Record<string, string> = {
    '01-metodologia.md': '/metodologia/',
    '00-plan-por-etapas.md': '/metodologia/#plan-por-etapas',
    'README.md': '/metodologia/',
    '02-marco-electoral.md': '/marco-electoral/',
    '03-circunscripciones-y-municipios.md': '/marco-electoral/#circunscripciones',
    '04-partidos.md': '/partidos/',
    'fuentes.md': '/fuentes/',
    'pendientes-y-discrepancias.md': '/metodologia/#pendientes',
    'temas/temas-y-posturas.md': '/temas/',
    'temas/votaciones-clave.md': '/temas/#votaciones',
    'cuestionario/diseno-cuestionario.md': '/cuestionario/',
  };
  return (map[target] ?? '/metodologia/') + (map[target] ? anchor : '');
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function preprocess(md: string): string {
  let out = md;
  for (const [k, v] of Object.entries(EMOJI)) out = out.split(k).join(v);
  // Citas [F07] → enlace a la fuente.
  out = out.replace(/\[F(\d{2})\](?!\()/g, (_, n) => `[F${n}](/fuentes/#f${n})`);
  return out;
}

function makeMarked(fromPath: string, headingOffset = 0) {
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const level = Math.min(6, depth + headingOffset);
        return `<h${level} id="${slugify(text)}">${text}</h${level}>\n`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const url = docLinkToUrl(href, fromPath);
        const isSource = url.startsWith('/fuentes/#f');
        const external = /^https?:/i.test(url);
        const attrs = [
          `href="${url}"`,
          title ? `title="${title}"` : '',
          isSource ? 'class="src" aria-label="Fuente ' + text + '"' : '',
          external ? 'rel="noopener noreferrer"' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<a ${attrs}>${text}</a>`;
      },
      table(token) {
        const headHtml = token.header.map((c) => this.parser.parseInline(c.tokens));
        // Etiqueta en texto plano de cada columna: se muestra junto a cada celda en pantallas angostas.
        const labels = headHtml.map((h) =>
          h.replace(/<[^>]*>/g, '').replace(/&(?:amp|lt|gt|quot|#39);/g, ' ').replace(/"/g, '').trim(),
        );
        const head = headHtml.map((h) => `<th scope="col">${h}</th>`).join('');
        const body = token.rows
          .map((r) => {
            const cells = r.map((c, i) => {
              const html = this.parser.parseInline(c.tokens);
              // La primera columna nombra la fila (tema, código, periodo…): encabezado de fila.
              if (i === 0) {
                // Si la fila se nombra con un número o código corto ("1", "T01", "2017"), en la vista
                // de tarjeta se antepone el nombre de la columna: "Prioridad 1", "N.º 1".
                const text = html.replace(/<[^>]*>/g, '').trim();
                const col = labels[0] === '#' ? 'N.º' : labels[0];
                const prefix = col && text.length <= 8 ? ` data-label="${col} "` : '';
                return `<th scope="row"${prefix}>${html}</th>`;
              }
              const label = labels[i] ?? '';
              // "Partido: valor"; si la etiqueta ya termina en "?" o ":", solo se agrega un espacio.
              const shown = label ? (/[?:]$/.test(label) ? `${label} ` : `${label}: `) : '';
              return `<td data-label="${shown}">${html}</td>`;
            });
            return `<tr>${cells.join('')}</tr>`;
          })
          .join('\n');
        const wide = token.header.length >= 6 ? ' class="wide"' : '';
        return `<div class="table-wrap" tabindex="0" role="region" aria-label="Tabla: ${labels.filter(Boolean).slice(0, 3).join(', ')}"><table${wide}><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>\n`;
      },
    },
  });
  return marked;
}

/** Documento completo a HTML. `headingOffset` baja el nivel de los títulos (p. ej. # → h2). */
export function renderMarkdown(md: string, fromPath: string, headingOffset = 0): string {
  return makeMarked(fromPath, headingOffset).parse(preprocess(md), { async: false }) as string;
}

export function renderInline(md: string, fromPath: string): string {
  return makeMarked(fromPath).parseInline(preprocess(md), { async: false }) as string;
}

/** Quita el primer título "# ..." y lo devuelve aparte. */
export function splitTitle(md: string): { title: string; body: string } {
  const m = md.match(/^#\s+(.+)\n/m);
  if (!m) return { title: '', body: md };
  return { title: m[1].trim(), body: md.replace(m[0], '') };
}

// ---------- Estructura: secciones y tablas ----------

type Block = { type: 'md'; text: string } | { type: 'table'; headers: string[]; rows: Record<string, string>[] };
export type Section = { heading: string; blocks: Block[] };
export type ParsedDoc = { title: string; intro: string; sections: Section[] };

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

export function parseDoc(md: string): ParsedDoc {
  const lines = md.split(/\r?\n/);
  let title = '';
  const introLines: string[] = [];
  const sections: Section[] = [];
  let current: Section | null = null;
  let table: { headers: string[]; rows: Record<string, string>[] } | null = null;
  let mdBuf: string[] = [];

  const flushMd = () => {
    const text = mdBuf.join('\n').trim();
    if (text && current) current.blocks.push({ type: 'md', text });
    else if (text && !current) introLines.push(text);
    mdBuf = [];
  };
  const flushTable = () => {
    if (table && current) current.blocks.push({ type: 'table', ...table });
    table = null;
  };

  for (const line of lines) {
    if (/^#\s/.test(line) && !title) {
      title = line.replace(/^#\s+/, '').trim();
      continue;
    }
    if (/^##\s/.test(line)) {
      flushMd();
      flushTable();
      current = { heading: line.replace(/^##\s+/, '').trim(), blocks: [] };
      sections.push(current);
      continue;
    }
    if (/^\s*\|/.test(line)) {
      flushMd();
      const cells = splitRow(line);
      if (!table) {
        table = { headers: cells.map((h) => h.toLowerCase().replace(/\.$/, '')), rows: [] };
      } else if (cells.every((c) => /^:?-{2,}:?$/.test(c))) {
        // separador
      } else {
        const t = table;
        t.rows.push(Object.fromEntries(t.headers.map((h, i) => [h, cells[i] ?? ''])));
      }
      continue;
    }
    flushTable();
    mdBuf.push(line);
  }
  flushMd();
  flushTable();
  return { title, intro: introLines.join('\n\n'), sections };
}

// ---------- Candidaturas ----------

export type Candidate = {
  name: string;
  party: string;
  partyKey?: string;
  position?: string;
  notesHtml: string;
  sourcesHtml: string;
  fichaSlug?: string;
  confidence?: string;
  placeholder: boolean;
};

const FICHA_RE = /\[Ficha\]\(\.\.\/fichas\/([a-z0-9-]+)\.md\)\.?/i;

function stripMd(s: string): string {
  return s.replace(/\*\*?|__?/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
}

function rowToCandidate(row: Record<string, string>, party: string, fromPath: string, confidence?: string): Candidate {
  const rawName = row['candidato'] ?? '';
  const notes = row['notas'] ?? '';
  const ficha = notes.match(FICHA_RE)?.[1];
  const cleanNotes = notes.replace(FICHA_RE, '').trim();
  const sources = row['fuente'] ?? '';
  const nSources = (sources.match(/\[F\d{2}\]/g) ?? []).length;
  const placeholder = /sin nombre|^\*|^—$/i.test(rawName.trim());
  return {
    name: stripMd(rawName),
    party,
    partyKey: findParty(party.split(/[-\s(]/)[0])?.key,
    position: row['pos'] && row['pos'] !== '—' ? row['pos'] : undefined,
    notesHtml: cleanNotes ? renderInline(cleanNotes, fromPath) : '',
    sourcesHtml: sources ? renderInline(sources, fromPath) : '',
    fichaSlug: ficha,
    confidence: confidence ?? (nSources >= 2 ? 'B' : nSources === 1 ? 'C' : undefined),
    placeholder,
  };
}

export type PartyList = {
  party: string;
  partyKey?: string;
  confidence?: string;
  status?: string;
  notesHtml: string[];
  candidates: Candidate[];
};

/** Secciones de un documento de diputados: una por partido, en el orden de la papeleta. */
export function diputadosFor(slug: string) {
  const path = `diputados/${slug}.md`;
  const doc = parseDoc(getDoc(path));
  const seats = Number(doc.title.match(/\((\d+)\s+esca/)?.[1] ?? 0);
  const lists: PartyList[] = doc.sections.map((s) => {
    const [partyRaw, ...rest] = s.heading.split(' — ');
    const meta = rest.join(' — ');
    const confidence = meta.match(/confianza\s+([A-D])/i)?.[1];
    const status = meta.replace(/confianza\s+[A-D]/i, '').replace(/^[\s:]+/, '').trim() || undefined;
    const party = partyRaw.trim();
    const candidates: Candidate[] = [];
    const notesHtml: string[] = [];
    for (const b of s.blocks) {
      if (b.type === 'table') candidates.push(...b.rows.map((r) => rowToCandidate(r, party, path, confidence)));
      else notesHtml.push(renderMarkdown(b.text, path));
    }
    return { party, partyKey: findParty(party)?.key, confidence, status, notesHtml, candidates };
  });
  return {
    title: doc.title,
    seats,
    introHtml: doc.intro ? renderMarkdown(doc.intro, path) : '',
    lists,
  };
}

export type Municipality = { name: string; id: string; notesHtml: string[]; candidates: Candidate[] };

/** Municipios de un departamento con sus candidaturas, en el orden de la papeleta de concejos. */
export function alcaldiasFor(slug: string) {
  const path = `alcaldias/${slug}.md`;
  const doc = parseDoc(getDoc(path));
  const municipalities: Municipality[] = [];
  const extraHtml: string[] = [];
  for (const s of doc.sections) {
    const tables = s.blocks.filter((b) => b.type === 'table');
    const notes = s.blocks.filter((b) => b.type === 'md').map((b) => renderMarkdown(b.text, path));
    if (tables.length === 0) {
      extraHtml.push(`<h2 id="${slugify(s.heading)}">${renderInline(s.heading, path)}</h2>`, ...notes);
      continue;
    }
    const candidates = tables
      .flatMap((t) => t.rows.map((r) => rowToCandidate(r, stripMd(r['partido'] ?? ''), path)))
      .sort((a, b) => partyOrder(a.party, BALLOT_CONCEJOS) - partyOrder(b.party, BALLOT_CONCEJOS));
    municipalities.push({ name: s.heading, id: slugify(s.heading), notesHtml: notes, candidates });
  }
  const count = Number(doc.title.match(/\((\d+)\s+municip/)?.[1] ?? municipalities.length);
  return {
    title: doc.title,
    count,
    introHtml: doc.intro ? renderMarkdown(doc.intro, path) : '',
    municipalities,
    extraHtml,
  };
}

// ---------- Fichas ----------

export type Ficha = {
  slug: string;
  name: string;
  fields: Record<string, string>;
  fieldsHtml: Record<string, string>;
  bodyHtml: string;
  party: string;
  aspira: string;
  confidence: string;
};

export function getFichas(): Ficha[] {
  return listDocs('fichas')
    .filter((p) => !p.endsWith('00-plantilla.md'))
    .map((path) => {
      const slug = path.replace(/^fichas\//, '').replace(/\.md$/, '');
      const md = getDoc(path);
      const { title, body } = splitTitle(md);
      // Primera tabla "Campo | Dato" = cabecera de la ficha.
      const lines = body.split(/\r?\n/);
      const start = lines.findIndex((l) => /^\|\s*Campo\s*\|/i.test(l));
      const fields: Record<string, string> = {};
      let end = start;
      if (start !== -1) {
        for (end = start + 2; end < lines.length && /^\s*\|/.test(lines[end]); end++) {
          const [k, v] = splitRow(lines[end]);
          fields[k] = v ?? '';
        }
      }
      const rest = start === -1 ? body : [...lines.slice(0, start), ...lines.slice(end)].join('\n');
      const fieldsHtml = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, renderInline(v, path)]));
      return {
        slug,
        name: title,
        fields,
        fieldsHtml,
        bodyHtml: renderMarkdown(rest, path),
        party: stripMd(fields['Partido'] ?? ''),
        aspira: stripMd(fields['Cargo al que aspira'] ?? ''),
        confidence: (stripMd(fields['Confianza de la candidatura'] ?? '').match(/^[A-D]/) ?? [''])[0],
      };
    });
}

// ---------- Fuentes ----------

export function renderFuentes(): string {
  const md = getDoc('fuentes.md').replace(/\*\*\[F(\d{2})\]\*\*/g, (_, n) => `<strong id="f${n}">F${n}</strong>`);
  return renderMarkdown(splitTitle(md).body, 'fuentes.md', 1);
}

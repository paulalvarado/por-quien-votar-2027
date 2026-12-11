export const SITE_NAME = '¿Por quién votar? 2027';
export const ELECTION_DATE = '2027-02-28';
export const REPO_URL = 'https://github.com/paulalvarado/por-quien-votar-2027';

/** Circunscripciones en el orden geográfico habitual (oeste → este), más el exterior. */
export const DEPARTMENTS = [
  { slug: 'ahuachapan', name: 'Ahuachapán' },
  { slug: 'santa-ana', name: 'Santa Ana' },
  { slug: 'sonsonate', name: 'Sonsonate' },
  { slug: 'chalatenango', name: 'Chalatenango' },
  { slug: 'la-libertad', name: 'La Libertad' },
  { slug: 'san-salvador', name: 'San Salvador' },
  { slug: 'cuscatlan', name: 'Cuscatlán' },
  { slug: 'la-paz', name: 'La Paz' },
  { slug: 'cabanas', name: 'Cabañas' },
  { slug: 'san-vicente', name: 'San Vicente' },
  { slug: 'usulutan', name: 'Usulután' },
  { slug: 'san-miguel', name: 'San Miguel' },
  { slug: 'morazan', name: 'Morazán' },
  { slug: 'la-union', name: 'La Unión' },
  { slug: 'exterior', name: 'Exterior' },
] as const;

export type Party = { key: string; short: string; name: string; aliases: string[] };

export const PARTIES: Party[] = [
  { key: 'ni', short: 'NI', name: 'Nuevas Ideas', aliases: ['nuevas ideas', 'ni'] },
  { key: 'vamos', short: 'Vamos', name: 'Vamos', aliases: ['vamos'] },
  { key: 'arena', short: 'ARENA', name: 'Alianza Republicana Nacionalista', aliases: ['arena'] },
  { key: 'fs', short: 'FS', name: 'Fuerza Solidaria', aliases: ['fs', 'fuerza solidaria'] },
  { key: 'pdc', short: 'PDC', name: 'Partido Demócrata Cristiano', aliases: ['pdc'] },
  { key: 'gana', short: 'GANA', name: 'Gran Alianza por la Unidad Nacional', aliases: ['gana'] },
  { key: 'pcn', short: 'PCN', name: 'Partido de Concertación Nacional', aliases: ['pcn'] },
  { key: 'fps', short: 'FPS', name: 'Fraternidad Patriota Salvadoreña', aliases: ['fps'] },
  { key: 'fmln', short: 'FMLN', name: 'Frente Farabundo Martí para la Liberación Nacional', aliases: ['fmln'] },
];

/** Orden de la papeleta de diputados [F43]. */
export const BALLOT_DIPUTADOS = ['ni', 'vamos', 'arena', 'fs', 'pdc', 'gana', 'pcn', 'fps', 'fmln'];
/** Orden de la papeleta de concejos municipales [F80]. */
export const BALLOT_CONCEJOS = ['fs', 'gana', 'fps', 'pdc', 'arena', 'fmln', 'pcn', 'ni', 'vamos'];

export function findParty(label: string): Party | undefined {
  const l = label.trim().toLowerCase();
  return PARTIES.find((p) => p.aliases.includes(l));
}

export function partyOrder(label: string, ballot: string[]): number {
  const l = label.toLowerCase();
  // Coaliciones ("PCN-DS", "PDC-FS"): se ordenan por el primer partido.
  const first = l.split(/[-\s/(]/)[0];
  const p = findParty(first);
  const i = p ? ballot.indexOf(p.key) : -1;
  return i === -1 ? ballot.length : i;
}

export const OPINION_TOPICS = [
  { value: 'sitio', label: 'El sitio en general' },
  { value: 'correccion', label: 'Un dato que hay que corregir' },
  { value: 'candidatura', label: 'Una candidatura' },
  { value: 'respuesta', label: 'Derecho de respuesta' },
] as const;

export function initials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^\p{Lu}/u.test(w))
    .filter((w) => !['de', 'del', 'la', 'las', 'los', 'y'].includes(w.toLowerCase()));
  if (parts.length === 0) return '—';
  const first = parts[0][0];
  const second = parts.length > 1 ? parts[Math.min(parts.length - 1, parts.length > 3 ? 2 : 1)][0] : '';
  return (first + second).toUpperCase();
}

export function formatDateEs(date: Date): string {
  return new Intl.DateTimeFormat('es-SV', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/El_Salvador',
  }).format(date);
}

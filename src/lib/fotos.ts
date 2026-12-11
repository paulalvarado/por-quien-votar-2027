import photos from '../data/fotos.json';

/**
 * Fotos de candidaturas: retratos oficiales o fotos con licencia libre
 * (Creative Commons o dominio público), siempre con autor, fuente y licencia.
 * Si no hay ninguna presentable, se muestran iniciales.
 * Los archivos están en public/fotos/, recortados a 4:5 y sin metadatos.
 */
export interface Photo {
  src: string;
  /** Recorte cuadrado de cabeza y hombros (200×200) para listas compactas. */
  miniatura: string;
  /** Autor o institución que publicó la foto. */
  credito: string;
  /** Página original de la foto. */
  fuente: string;
  /** oficial: retrato institucional; libre: foto con licencia Creative Commons o dominio público. */
  tipo: 'oficial' | 'libre';
  licencia?: string;
  licenciaUrl?: string;
}

const registry = photos as Record<string, Photo>;

export function getPhoto(slug: string | undefined): Photo | undefined {
  return slug ? registry[slug] : undefined;
}

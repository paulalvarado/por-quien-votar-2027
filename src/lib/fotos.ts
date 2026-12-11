import photos from '../data/fotos.json';

/**
 * Fotos de candidaturas. Solo se publican retratos oficiales y presentables
 * (posados, de frente, con fuente identificable); si no hay, se muestran iniciales.
 * Los archivos están en public/fotos/, recortados a 4:5 y sin metadatos.
 */
export interface Photo {
  src: string;
  /** Recorte cuadrado de cabeza y hombros (200×200) para listas compactas. */
  miniatura: string;
  credito: string;
  fuente: string;
}

const registry = photos as Record<string, Photo>;

export function getPhoto(slug: string | undefined): Photo | undefined {
  return slug ? registry[slug] : undefined;
}

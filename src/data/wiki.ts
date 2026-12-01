import images from './wiki-images.json';
import guidePlaceImages from './guide-place-images.json';

const IMAGES: Record<string, string> = images;
const PLACE_IMAGES: Record<string, { title: string; image: string }> = guidePlaceImages;

/** Lead photo of a Wikipedia article (see scripts/fetch-wiki-images.mjs). */
export default function wikiImage(title: string, fallback = '/images/default1.webp'): string {
  return IMAGES[title] ?? fallback;
}

/** Photo for a guide stop, by its Maps query (see scripts/fetch-guide-place-images.mjs). */
export function guidePlaceImage(query: string): { title: string; image: string } | undefined {
  return PLACE_IMAGES[query];
}

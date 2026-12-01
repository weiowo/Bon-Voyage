import images from './wiki-images.json';

const IMAGES: Record<string, string> = images;

/** Lead photo of a Wikipedia article (see scripts/fetch-wiki-images.mjs). */
export default function wikiImage(title: string, fallback = '/images/default1.webp'): string {
  return IMAGES[title] ?? fallback;
}

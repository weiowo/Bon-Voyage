// Shared by the site build and scripts/article/*.mjs, which run it directly in
// Node: keep this file free of imports and of syntax that needs compiling.

/** Reads an Instagram reel or post link; undefined for anything else. */
export default function parseReel(link: string): { url: string; embedUrl: string } | undefined {
  const match = /^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(reels?|p)\/([\w-]+)\/?(?:[?#].*)?$/.exec(link.trim());
  if (!match) return undefined;
  const url = `https://www.instagram.com/${match[1] === 'p' ? 'p' : 'reel'}/${match[2]}/`;
  return { url, embedUrl: `${url}embed/` };
}

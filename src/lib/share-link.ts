import { SITE_URL } from './site';

export type ShareTarget = 'instagram' | 'threads' | 'copy';

/** UTM tags per place a link is pasted, so analytics can tell the visits apart. */
const TAGS: Record<ShareTarget, { source: string; medium: string }> = {
  instagram: { source: 'instagram', medium: 'social' },
  threads: { source: 'threads', medium: 'social' },
  copy: { source: 'copy_link', medium: 'share' },
};

/** Public address of an article with UTM tags; the campaign is the article itself. */
export default function shareLink(slug: string, target: ShareTarget): string {
  const { source, medium } = TAGS[target];
  const query = new URLSearchParams({ utm_source: source, utm_medium: medium, utm_campaign: slug });
  return `${SITE_URL}/guides/${slug}?${query}`;
}

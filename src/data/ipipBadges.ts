/**
 * The iPip badge data for the Sound Flipper product page.
 *
 * iPip counts any plain link to ipip.fyi, so the badge is one anchor around the
 * app badge image per theme. The badge belongs to Sound Flipper alone —
 * every other product has no entry.
 *
 * src/site/build.ts seeds the same anchor into the served HTML of the Sound
 * Flipper page (iPip reads the served HTML before it opens a browser), so this
 * file is the single source for the slug gate, the href and the image URLs.
 */
export const IPIP_BADGE_SLUGS = new Set(["sound-flipper"]);

export type IpipBadgeData = { href: string; image: string; imageDark: string };

export function ipipBadge(slug: string): IpipBadgeData | undefined {
  if (!IPIP_BADGE_SLUGS.has(slug)) return undefined;
  return {
    href: `https://ipip.fyi/apps/${slug}?ref=badge`,
    image: `https://ipip.fyi/badge/${slug}.svg`,
    imageDark: `https://ipip.fyi/badge/${slug}.svg?theme=dark`,
  };
}

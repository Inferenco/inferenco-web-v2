/**
 * The iPip badge data for the gated product pages (Sound Flipper and Nemesis
 * Go).
 *
 * iPip counts any plain link to ipip.fyi, so the badge is one anchor around the
 * app badge image per theme. Only the slugs in IPIP_BADGE_SLUGS carry a badge —
 * every other product has no entry.
 *
 * src/site/build.ts seeds the same anchor into the served HTML of the mapped
 * product pages (iPip reads the served HTML before it opens a browser), so this
 * file is the single source for the slug gate, the href, the alt text and the
 * image URLs.
 */
export const IPIP_BADGE_SLUGS = new Set(["sound-flipper", "nemesis-go"]);

const IPIP_BADGE_ALT: Record<string, string> = {
  "sound-flipper": "Sound Flipper on iPip",
  "nemesis-go": "Nemesis Go on iPip",
};

export type IpipBadgeData = { href: string; image: string; imageDark: string; alt: string };

export function ipipBadge(slug: string): IpipBadgeData | undefined {
  if (!IPIP_BADGE_SLUGS.has(slug)) return undefined;
  return {
    href: `https://ipip.fyi/apps/${slug}?ref=badge`,
    image: `https://ipip.fyi/badge/${slug}.svg`,
    imageDark: `https://ipip.fyi/badge/${slug}.svg?theme=dark`,
    alt: IPIP_BADGE_ALT[slug],
  };
}

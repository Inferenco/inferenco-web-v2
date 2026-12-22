/**
 * The iPip badge for the Sound Flipper product page.
 *
 * iPip publishes one SVG per theme, so both images render and the `html.light`
 * class toggles them (see the .ipip-badge-image rules in src/studio.css).
 * The badge belongs to Sound Flipper alone — every other product renders nothing.
 */
const IPIP_BADGES = new Set(["sound-flipper"]);

export default function IpipBadge({ slug }: { slug: string }) {
  if (!IPIP_BADGES.has(slug)) return null;

  return (
    <a
      className="ipip-badge"
      href={`https://ipip.fyi/apps/${slug}?ref=badge`}
      target="_blank"
      rel="noopener"
    >
      <img
        className="ipip-badge-image ipip-badge-image--dark"
        src={`https://ipip.fyi/badge/${slug}.svg?theme=dark`}
        alt="Sound Flipper on iPip"
        width={220}
        height={56}
        loading="lazy"
        decoding="async"
      />
      <img
        className="ipip-badge-image ipip-badge-image--light"
        src={`https://ipip.fyi/badge/${slug}.svg`}
        alt="Sound Flipper on iPip"
        width={220}
        height={56}
        loading="lazy"
        decoding="async"
      />
    </a>
  );
}

import { ipipBadge } from "../data/ipipBadges";

/**
 * The iPip badge for the Sound Flipper product page.
 *
 * iPip publishes one SVG per theme, so both images render and the `html.light`
 * class toggles them (see the .ipip-badge-image rules in src/studio.css).
 * The badge belongs to Sound Flipper alone — every other product renders nothing.
 */
export default function IpipBadge({ slug }: { slug: string }) {
  const badge = ipipBadge(slug);
  if (!badge) return null;

  return (
    <a
      className="ipip-badge"
      href={badge.href}
      target="_blank"
      rel="noopener"
    >
      <img
        className="ipip-badge-image ipip-badge-image--dark"
        src={badge.imageDark}
        alt="Sound Flipper on iPip"
        width={220}
        height={56}
        loading="lazy"
        decoding="async"
      />
      <img
        className="ipip-badge-image ipip-badge-image--light"
        src={badge.image}
        alt="Sound Flipper on iPip"
        width={220}
        height={56}
        loading="lazy"
        decoding="async"
      />
    </a>
  );
}

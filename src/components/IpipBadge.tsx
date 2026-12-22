import { ipipBadge } from "../data/ipipBadges";

/**
 * The iPip badge for the gated product pages (Sound Flipper and Nemesis Go).
 *
 * iPip publishes one SVG per theme, so both images render and the `html.light`
 * class toggles them (see the .ipip-badge-image rules in src/studio.css).
 * Every other product renders nothing.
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
        alt={badge.alt}
        width={220}
        height={56}
        loading="lazy"
        decoding="async"
      />
      <img
        className="ipip-badge-image ipip-badge-image--light"
        src={badge.image}
        alt={badge.alt}
        width={220}
        height={56}
        loading="lazy"
        decoding="async"
      />
    </a>
  );
}

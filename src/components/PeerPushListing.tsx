import { peerpushListing } from "../data/peerpushListings";
import IpipBadge from "./IpipBadge";

/**
 * The foot-of-page row for a product detail page: the iPip badge (Sound Flipper
 * only) sits to the left of the small "Listed on PeerPush" note.
 * It renders nothing for a product without a verified listing.
 */
export default function PeerPushListing({ slug }: { slug: string }) {
  const href = peerpushListing(slug);
  if (!href) return null;

  return (
    <div className="studio-container studio-listing">
      <IpipBadge slug={slug} />
      <p>
        <a href={href} target="_blank" rel="noopener">Listed on PeerPush</a>
      </p>
    </div>
  );
}

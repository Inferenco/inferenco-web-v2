import { peerpushListing } from "../data/peerpushListings";

/**
 * The small "Listed on PeerPush" note at the foot of a product page.
 * It renders nothing for a product without a verified listing.
 */
export default function PeerPushListing({ slug }: { slug: string }) {
  const href = peerpushListing(slug);
  if (!href) return null;

  return (
    <div className="studio-container studio-listing">
      <p>
        <a href={href} target="_blank" rel="noopener">Listed on PeerPush</a>
      </p>
    </div>
  );
}

// PeerPush listings for Inferenco products.
//
// Every URL here is a verified listing URL — do not invent one, do not add a
// query string and do not add a slug before its listing is live. The map is
// keyed by the public product slug used by /games-and-apps/<slug>, not by the
// product key and not by the in-page anchor.
export const PEERPUSH_LISTINGS: Record<string, string> = {
  "nemesis-go": "https://peerpush.com/p/nemesis-go",
  "sound-flipper": "https://peerpush.com/p/sound-flipper",
};

/** The verified PeerPush listing URL for a product slug, if there is one. */
export function peerpushListing(slug: string): string | undefined {
  return PEERPUSH_LISTINGS[slug];
}

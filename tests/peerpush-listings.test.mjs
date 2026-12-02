import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const listings = readFileSync("src/data/peerpushListings.ts", "utf8");
const component = readFileSync("src/components/PeerPushListing.tsx", "utf8");
const mediaProduct = readFileSync("src/pages/MediaProduct.tsx", "utf8");
const layout = readFileSync("src/components/Layout.tsx", "utf8");
const chrome = readFileSync("src/components/chrome.css", "utf8");
const presentation = readFileSync("src/data/productPresentation.ts", "utf8");

const localeFiles = readdirSync("src/i18n/locales").filter((name) => name.endsWith(".json"));

test("the PeerPush map holds exactly the two verified product listings", () => {
  const map = listings.match(/PEERPUSH_LISTINGS: Record<string, string> = \{([\s\S]*?)\n\};/)?.[1];
  assert.ok(map);
  const entries = [...map.matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map((match) => match.slice(1));
  assert.deepEqual(entries, [
    ["nemesis-go", "https://peerpush.com/p/nemesis-go"],
    ["sound-flipper", "https://peerpush.com/p/sound-flipper"],
  ]);

  for (const [, url] of entries) {
    assert.doesNotMatch(url, /\?/);
    assert.doesNotMatch(url, /\/$/);
  }
  assert.doesNotMatch(listings, /resize-and-compress/);
  assert.match(listings, /export function peerpushListing\(slug: string\): string \| undefined \{/);
  assert.match(listings, /return PEERPUSH_LISTINGS\[slug\];/);
});

test("the product presentation carries the public slug of every product", () => {
  for (const [key, slug] of [
    ["nemesis", "nemesis-go"],
    ["sound", "sound-flipper"],
    ["resize", "resize-and-compress"],
  ]) {
    assert.match(presentation, new RegExp(`${key}: \\{[\\s\\S]*?slug: "${slug}"`));
  }
});

test("the listing component renders one plain visible anchor", () => {
  assert.match(component, /if \(!href\) return null;/);
  assert.match(component, /target="_blank"/);
  assert.match(component, /rel="noopener"/);
  assert.match(component, />Listed on PeerPush</);
  assert.doesNotMatch(component, /badge\.png/);
  assert.doesNotMatch(component, /display:\s*none/);
  assert.doesNotMatch(component, /visibility:\s*hidden/);
  assert.doesNotMatch(component, /opacity:\s*0/);
  assert.doesNotMatch(component, /data-peerpush-listing/);
});

test("the product page mounts the listing after the related apps section", () => {
  const mount = "<PeerPushListing slug={productPresentation[product].slug} />";
  assert.ok(mediaProduct.includes(mount), "missing PeerPushListing mount");
  const related = mediaProduct.indexOf('aria-labelledby="related-apps"');
  const mounted = mediaProduct.indexOf(mount);
  assert.ok(related >= 0 && mounted > related, "the listing must follow the related apps section");
});

test("the shared chrome carries no PeerPush markup", () => {
  assert.doesNotMatch(layout, /peerpush/i);
  assert.doesNotMatch(layout, /PeerPushListing/);
  assert.doesNotMatch(chrome, /studio-footer-badges/);
  assert.doesNotMatch(chrome, /peerpush/i);
});

test("the listing styles set the small muted size on the paragraph in both themes", () => {
  const studio = readFileSync("src/studio.css", "utf8");
  assert.match(
    studio,
    /^\.studio-listing p \{[^}]*font-size: \.85rem;[^}]*color: var\(--studio-muted\);[^}]*\}/m,
    "the listing paragraph must carry its own small muted typography",
  );
  assert.match(
    studio,
    /^html\.light \.studio-listing p \{[^}]*color: var\(--studio-muted\);[^}]*\}/m,
    "the light theme override must beat the global html.light p rule",
  );
  assert.match(
    studio,
    /^\.studio-listing a \{[^}]*color: inherit;[^}]*\}/m,
    "the anchor must inherit the muted colour of the paragraph",
  );
});

test("no locale catalogue carries the PeerPush listing text", () => {
  assert.equal(localeFiles.length, 14);
  for (const name of localeFiles) {
    const content = readFileSync("src/i18n/locales/" + name, "utf8");
    assert.doesNotMatch(content, /peerpush/i, name);
    assert.doesNotMatch(content, /Listed on PeerPush/, name);
  }
});

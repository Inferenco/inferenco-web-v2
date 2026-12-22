import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const badge = readFileSync("src/components/IpipBadge.tsx", "utf8");
const listing = readFileSync("src/components/PeerPushListing.tsx", "utf8");
const studio = readFileSync("src/studio.css", "utf8");

const localeFiles = readdirSync("src/i18n/locales").filter((name) => name.endsWith(".json"));

test("the iPip badge is gated to the Sound Flipper slug alone", () => {
  assert.match(badge, /new Set\(\["sound-flipper"\]\)/);
  assert.doesNotMatch(badge, /nemesis-go|resize-and-compress/);
});

test("both theme variants and the href template are present", () => {
  assert.match(badge, /badge\/\$\{slug\}\.svg\?theme=dark/);
  assert.match(badge, /badge\/\$\{slug\}\.svg`/);
  assert.match(badge, /https:\/\/ipip\.fyi\/apps\/\$\{slug\}\?ref=badge/);
});

test("the snippet attributes ship verbatim", () => {
  const alts = badge.match(/alt="Sound Flipper on iPip"/g) ?? [];
  assert.equal(alts.length, 2);
  assert.match(badge, /width=\{220\}/);
  assert.match(badge, /height=\{56\}/);
  assert.match(badge, /loading="lazy"/);
  assert.match(badge, /decoding="async"/);
  assert.match(badge, /target="_blank"/);
  assert.match(badge, /rel="noopener"/);
});

test("the badge component carries no hiding literals", () => {
  assert.doesNotMatch(badge, /display:\s*none|visibility:\s*hidden|opacity:\s*0/);
});

test("the badge sits to the left of the PeerPush link", () => {
  const badgeAt = listing.indexOf("<IpipBadge");
  const linkAt = listing.indexOf(">Listed on PeerPush<");
  assert.ok(badgeAt >= 0, "PeerPushListing must mount the IpipBadge");
  assert.ok(linkAt >= 0, "PeerPushListing must keep the listing link");
  assert.ok(badgeAt < linkAt, "the badge must precede the listing link");
});

test("the theme toggle CSS hides one variant per theme without touching .studio-listing", () => {
  assert.ok(studio.includes(".ipip-badge-image--light { display: none; }"));
  assert.ok(studio.includes("html.light .ipip-badge-image--dark { display: none; }"));
  assert.ok(studio.includes("html.light .ipip-badge-image--light { display: inline-block; }"));
  // The row is an English island, so it must keep the badge physically on the
  // left under Arabic RTL rather than mirroring with the flex direction.
  assert.ok(studio.includes('html[dir="rtl"] .studio-listing { flex-direction: row-reverse; }'));
  assert.doesNotMatch(
    studio,
    /\.studio-listing[^{]*\{[^}]*(display:\s*none|visibility:\s*hidden|opacity:\s*0)/,
  );
});

test("no locale catalogue carries the iPip badge text", () => {
  assert.equal(localeFiles.length, 15);
  for (const name of localeFiles) {
    const content = readFileSync("src/i18n/locales/" + name, "utf8");
    assert.doesNotMatch(content, /ipip/i, name);
    assert.doesNotMatch(content, /Sound Flipper on iPip/, name);
  }
});

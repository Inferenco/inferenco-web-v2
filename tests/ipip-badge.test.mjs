import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const badge = readFileSync("src/components/IpipBadge.tsx", "utf8");
const listing = readFileSync("src/components/PeerPushListing.tsx", "utf8");
const studio = readFileSync("src/studio.css", "utf8");
const badgeData = readFileSync("src/data/ipipBadges.ts", "utf8");
const siteBuild = readFileSync("src/site/build.ts", "utf8");
const main = readFileSync("src/main.tsx", "utf8");

const localeFiles = readdirSync("src/i18n/locales").filter((name) => name.endsWith(".json"));

test("the iPip badge is gated to the two listed product slugs", () => {
  assert.match(badgeData, /new Set\(\["sound-flipper", "nemesis-go"\]\)/);
  assert.doesNotMatch(badgeData, /resize-and-compress/);
  assert.match(badgeData, /"sound-flipper": "Sound Flipper on iPip"/);
  assert.match(badgeData, /"nemesis-go": "Nemesis Go on iPip"/);
});

test("both theme variants and the href template are present", () => {
  assert.match(badgeData, /badge\/\$\{slug\}\.svg\?theme=dark/);
  assert.match(badgeData, /badge\/\$\{slug\}\.svg`/);
  assert.match(badgeData, /https:\/\/ipip\.fyi\/apps\/\$\{slug\}\?ref=badge/);
  assert.match(badge, /from "\.\.\/data\/ipipBadges"/);
});

test("the snippet attributes ship verbatim", () => {
  const alts = badge.match(/alt={badge.alt}/g) ?? [];
  assert.equal(alts.length, 2);
  assert.doesNotMatch(badge, /Sound Flipper on iPip|Nemesis Go on iPip/);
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
    assert.doesNotMatch(content, /Nemesis Go on iPip/, name);
  }
});

test("the build seeds the same anchor into the mapped product documents", () => {
  assert.match(siteBuild, /import \{ ipipBadge \} from "\.\.\/data\/ipipBadges"/);
  const seed = siteBuild.match(/function listingSeed[\s\S]*?\n}\n/)?.[0] ?? "";
  assert.ok(seed.length > 0, "listingSeed must be extractable from build.ts");
  assert.match(seed, /ipipBadge\(slug\)/);
  assert.match(seed, /"data-ipip-badge": ""/);
  assert.match(seed, /className: "ipip-badge"/);
  assert.match(seed, /ipip-badge-image ipip-badge-image--dark/);
  assert.match(seed, /ipip-badge-image ipip-badge-image--light/);
  const seedAlts = seed.match(/alt: badge.alt/g) ?? [];
  assert.equal(seedAlts.length, 2);
  assert.match(seed, /width: 220/);
  assert.match(seed, /height: 56/);
});

test("the seeded badge is a plain visible link", () => {
  const seed = siteBuild.match(/function listingSeed[\s\S]*?\n}\n/)?.[0] ?? "";
  assert.ok(seed.length > 0, "listingSeed must be extractable from build.ts");
  assert.doesNotMatch(seed, /\bhidden\b|aria-hidden|display\s*:|opacity\s*:|visibility\s*:/i);
  assert.doesNotMatch(seed, /nofollow|ugc|sponsored/i);
});

test("the component carries no seed marker and the app drops the seeded row", () => {
  assert.doesNotMatch(badge, /data-ipip-badge/);
  assert.ok(
    main.includes("querySelectorAll('[data-peerpush-listing]')"),
    "main.tsx must remove the seeded row before the first paint",
  );
  const replaces = siteBuild.match(/source\.replace\(ROOT_CONTAINER/g) ?? [];
  assert.equal(replaces.length, 1, "the root container must be replaced exactly once");
});

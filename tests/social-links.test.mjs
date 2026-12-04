// Footer social-bar and identity-link invariants.
//
// The footer social bar is limited to five networks. The removed networks
// (Telegram, Fountain, Farcaster, Soclly, Lensforum) must not creep back into
// the shared chrome, and the Mastodon `rel="me"` identity link must stay out
// of the document head.
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const layout = readFileSync("src/components/Layout.tsx", "utf8");
const indexHtml = readFileSync("index.html", "utf8");

const EXPECTED_SOCIAL_LINKS = [
  ["bluesky", "https://bsky.app/profile/inferenco.bsky.social"],
  ["threads", "https://www.threads.com/@inferenco"],
  ["youtube", "https://www.youtube.com/@inferenco"],
  ["pinterest", "https://www.pinterest.com/Inferenco"],
  ["facebook", "https://www.facebook.com/inferenco"],
];

const REMOVED_SOCIAL_LINKS = [
  "telegram",
  "fountain",
  "farcaster",
  "soclly",
  "lensforum",
];

function socialLinksBlock() {
  const block = layout.match(/const socialLinks = \[([\s\S]*?)\n\];/)?.[1];
  assert.ok(block, "Layout.tsx must declare a socialLinks array");
  return block;
}

test("the footer social bar carries exactly the five approved networks", () => {
  const block = socialLinksBlock();
  const entries = [...block.matchAll(/label: "([^"]+)", href: "([^"]+)"/g)].map((match) => match.slice(1));
  assert.deepEqual(entries, EXPECTED_SOCIAL_LINKS);
});

test("the removed social networks are gone from the social bar", () => {
  const block = socialLinksBlock();
  for (const removed of REMOVED_SOCIAL_LINKS) {
    assert.ok(!block.includes('"' + removed + '"'), removed + " must not be in socialLinks");
    assert.ok(!block.includes("t.me/"), "no Telegram URL may remain in socialLinks");
  }
  assert.equal(
    [...block.matchAll(/label: "/g)].length,
    EXPECTED_SOCIAL_LINKS.length,
    "the social bar must carry exactly five entries",
  );
});

test("index.html drops the Mastodon rel=me link but keeps the Pinterest domain verification", () => {
  assert.doesNotMatch(indexHtml, /mastodon\.social/);
  assert.doesNotMatch(indexHtml, /rel="me"/);
  assert.match(indexHtml, /<meta name="p:domain_verify" content="[^"]+"\s*\/?>/);
});

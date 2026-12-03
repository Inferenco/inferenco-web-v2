// Internal-traffic flag invariants.
//
// `?internal=1` marks the browser session as internal traffic through the
// Overtracking pixel and then strips the parameter from the address bar.
// The marker must never leak into the legal pages, which are separate static
// documents with their own shell.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

const analytics = readFileSync("src/analytics/internalTraffic.ts", "utf8");
const main = readFileSync("src/main.tsx", "utf8");

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

test("the internal-traffic module exists and the app calls it before it boots", () => {
  assert.match(analytics, /export function hasInternalParam/);
  assert.match(analytics, /export function markInternalSession/);
  assert.match(main, /import \{ markInternalSession \} from ['"]\.\/analytics\/internalTraffic['"]/);
  assert.ok(main.includes("markInternalSession()"), "main.tsx must call markInternalSession()");
  assert.ok(
    main.indexOf("markInternalSession()") < main.indexOf("await initI18n()"),
    "markInternalSession() must run before initI18n()",
  );
  assert.ok(
    main.indexOf("markInternalSession()") < main.indexOf("createRoot("),
    "markInternalSession() must run before createRoot()",
  );
});

test("the internal flag only accepts the documented query values", () => {
  assert.match(analytics, /hasInternalParam/);
  assert.match(analytics, /"1"/);
  assert.match(analytics, /"true"/);
  assert.match(analytics, /get\("internal"\)/);
});

test("the Overtracking marker is written through a typeof-guarded _ovtSet call", () => {
  assert.match(analytics, /typeof window\._ovtSet === "function"/);
  assert.match(analytics, /\(\s*"internal",\s*"true"\s*\)/);
  assert.match(analytics, /PIXEL_POLL_ATTEMPTS/);
  assert.match(analytics, /PIXEL_POLL_INTERVAL_MS/);
});

test("the marker is idempotent per session and the query parameter is stripped", () => {
  assert.match(analytics, /sessionStorage/);
  assert.match(analytics, /ovt-internal/);
  assert.match(analytics, /history\.replaceState/);
  assert.match(analytics, /searchParams\.delete\("internal"\)/);
});

test("no legal page carries the internal-traffic marker", () => {
  const legalFiles = walk("src/legal");
  assert.ok(legalFiles.length > 0, "expected legal sources to inspect");
  for (const file of legalFiles) {
    const source = readFileSync(file, "utf8");
    assert.ok(!source.includes("_ovtSet"), file + " must not reference _ovtSet");
    assert.ok(!source.includes("markInternalSession"), file + " must not reference markInternalSession");
  }
  const page = readFileSync("src/legal/page.html", "utf8");
  assert.ok(!page.includes("_ovtSet"), "src/legal/page.html must not reference _ovtSet");
});

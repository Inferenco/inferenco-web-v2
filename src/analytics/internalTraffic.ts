// Internal-traffic marker for the Overtracking pixel.
//
// Visiting the site with `?internal=1` (or `?internal=true`) tags the
// browser session as internal traffic, so internal visits can be filtered out
// of the analytics reports. The flag is read once during boot, stored for the
// browser session, applied through the pixel's `_ovtSet` helper and then
// removed from the address bar so the shared URL stays clean.
//
// Everything here is best-effort: analytics must never break the application
// boot, so every public entry point swallows its own failures.

const INTERNAL_SESSION_KEY = "ovt-internal";
const INTERNAL_PARAM_VALUES = ["1", "true"];
const PIXEL_POLL_ATTEMPTS = 10;
const PIXEL_POLL_INTERVAL_MS = 500;

/** True when the given query string carries the internal-traffic flag. */
export function hasInternalParam(search: string): boolean {
  try {
    const value = new URLSearchParams(search).get("internal");
    return value !== null && INTERNAL_PARAM_VALUES.includes(value);
  } catch {
    return false;
  }
}

/**
 * Remove only the `internal` parameter from the address bar. Every other
 * query parameter and the fragment are preserved.
 */
function stripInternalParam(): void {
  const url = new URL(window.location.href);
  url.searchParams.delete("internal");
  const search = url.searchParams.toString();
  const next = url.pathname + (search ? `?${search}` : "") + url.hash;
  window.history.replaceState(window.history.state, "", next);
}

/**
 * The pixel's session helper, when it is available. The Overtracking pixel is
 * loaded with `defer`, so `_ovtSet` may not be defined yet.
 */
function pixelSetter(): ((key: string, value: string) => void) | undefined {
  return typeof window._ovtSet === "function" ? window._ovtSet : undefined;
}

/**
 * Tag the session through the pixel. The pixel is loaded with `defer`, so
 * `_ovtSet` may not exist yet; poll for a bounded window and give up quietly.
 */
async function setInternalMarker(): Promise<void> {
  const setter = pixelSetter();
  if (setter) {
    setter("internal", "true");
    return;
  }

  for (let attempt = 0; attempt < PIXEL_POLL_ATTEMPTS; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, PIXEL_POLL_INTERVAL_MS));
    const late = pixelSetter();
    if (late) {
      late("internal", "true");
      return;
    }
  }
}

/**
 * Mark the current session as internal traffic when the URL carries the
 * flag. Idempotent: the session flag is stored once per browser session, so
 * a repeated call neither re-tags nor re-applies the marker.
 */
export function markInternalSession(): void {
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (!hasInternalParam(window.location.search)) return;

    if (sessionStorage.getItem(INTERNAL_SESSION_KEY) !== "true") {
      sessionStorage.setItem(INTERNAL_SESSION_KEY, "true");
      void setInternalMarker();
    }

    stripInternalParam();
  } catch {
    // Analytics must never break the boot.
  }
}

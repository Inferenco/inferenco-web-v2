// The Overtracking pixel (loaded with `defer` in index.html) exposes a
// `_ovtSet(key, value)` helper that stores per-session data filterable in
// Overtracking. It is optional: the pixel may be blocked, delayed or absent.
export {};

declare global {
  interface Window {
    _ovtSet?: (key: string, value: string) => void;
  }
}

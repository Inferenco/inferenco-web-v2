// Runtime feature flags for the shared chrome.
//
// These are compile-time constants: the flag is inlined into the bundle and
// the gated markup is removed from the rendered output. Keep the flag object
// small and add one flag per independent surface.
//
// `onchainNav` gates the Onchain product family in two places: the header
// disclosure (desktop header and mobile drawer both render `PrimaryNav`) and
// the footer's Onchain column. The Onchain pages themselves stay reachable by
// direct URL and keep their static shells — only the disclosure is hidden.
export const features = {
  onchainNav: false,
} as const;

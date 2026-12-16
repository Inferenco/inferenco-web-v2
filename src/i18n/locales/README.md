# Site locale catalogues

These files are the client-side translation catalogues for the Inferenco
marketing site (`src/i18n/index.ts` loads `en.json` eagerly and the other 14
files lazily via `import.meta.glob`).

## Languages

The 15 supported locales and their render order follow the Nemesis Go mobile app
registry (`nemesis-go-v3/mobile/src/i18n/languages.ts`). See
`src/i18n/languages.ts` for the endonyms and BCP 47 tags.

`en, ar, de, es, fr, it, ja, kk, ko, pt-BR, pt-PT, ru, tr, uk, zh`

**Intentional cross-repo divergence:** the app registry is still **14** locales
and carries no `ko`. The site ships Korean first, keeping the app's
alphabetical-after-`en` shape (`ko` sits between `kk` and `pt-BR`), and the app
is expected to follow. This is the same site-ahead-of-app pattern already used
for Arabic RTL (the site reverses decision D3; the app itself stays LTR). The
divergence is recorded in the `src/i18n/languages.ts` header as well.

`zh` is Simplified Chinese. `ko` is Korean and renders **left-to-right**, so it
needs no `dir` handling. Arabic renders **right-to-left on this site** — a
deliberate site-only reversal of the app's decision D3 (the Nemesis Go app
itself stays LTR; the cross-repo divergence is intentional and documented in
the PR). `applyDocumentLang` sets `dir="rtl"` for `ar` and `dir="ltr"` for every
other locale; the English-only islands (/docs, /infer*) carry static `dir="ltr"`
wrappers so their prose stays left-to-right inside the RTL chrome.

## Provenance — IMPORTANT

- **Source:** every file here was produced by machine-translating
  `en.json` (260 leaf keys across the `chrome`, `home`, `media` and `blog`
  namespaces) on **2026-11-22**. They are fresh site catalogues; they are not
  derived from the Nemesis Go app's own 631-key catalogues.
- **Korean (`ko.json`), added 2026-12-05:** machine-translated from the current
  `en.json` (all 260 leaf keys, line-parallel) on **2026-12-05** and
  **UNREVIEWED** by a native-speaker reviewer. It follows the same conventions
  as the other 14 catalogues — brands verbatim, identical placeholder sets,
  identical `Trans` tag counts. It is the first locale added after the original
  14-locale mirror, so the site now deliberately leads the Nemesis Go app
  registry (see **Languages** above).
- **Editorial audit, 2026-11-23:** compared all 308 English strings, counting
  list entries individually, against the 13 current locale catalogues. The
  review also covered localized support and Nemesis Go policy pages. It
  corrected meaning and phrasing, including consent and subscription terms.
  Native-speaker and professional legal review remain separate from this audit.
  `ko` was added after that audit and has **not** been through it.
- **December 2026 edit:** `chrome.social` was reduced from six networks to
  five (Bluesky, Threads, YouTube, Pinterest, Facebook — brand names, never
  translated). The five names are identical in every catalogue; Threads,
  YouTube, Pinterest and Facebook are in the `BRANDS` list of
  `tests/i18n-catalogs.test.mjs`, which pins them verbatim. The same edit
  added `chrome.footer.documentation`, the label of the footer's Resources
  link to `/docs/`.
- **Never translated:** brand and product names (`Nemesis Go`,
  `Sound Flipper`, `Make My Image Fit`, `Inferenco`, `Infer Desk`,
  `Infer Wallet`, `Infer MCP`, `Infer Connect`, `Infer Ecosystem`), the
  `Onchain` group label, store names (`Google Play`, `App Store`), social
  network names (`Bluesky`, `Threads`, `YouTube`, `Pinterest`, `Facebook`),
  and technical terms (`Cedra`, `AIP-62`, `MCP`, `dApp`, `Web3`, `DeFi`,
  `9×9 Go`). `tests/i18n-catalogs.test.mjs` enforces this.
- **Not localised on purpose:** the onchain product pages (`/infer`,
  `/infer-wallet`, `/infer-desk`, `/infer-mcp`), everything under `/docs`, and
  the authoritative policy texts stay in English. The Nemesis Go legal and the
  support pages have localized routes for every non-English locale. The
  **website** policies (`/privacy`, `/terms`) are localized for **`ko` only**
  (`/privacy/ko/`, `/terms/ko/`) — the other 13 locales keep the English
  website policies, because the Korean legal surfaces were the requested scope.
  `websitePolicyUrl()` in `src/i18n/index.ts` and `WEBSITE_POLICY_LOCALES` are
  the single source of that scoping. Blog entries come from the Poster API in
  their original language, and the controls and labels around them are translated.

## Structure

Four namespaces, one nested object each:

| Namespace | Used by |
| --- | --- |
| `chrome` | `Layout.tsx` (nav, footer, language/theme controls), `NotFound.tsx` |
| `home` | `Home.tsx` |
| `media` | `UtilityApps.tsx` |
| `blog` | `Blogs.tsx`, `BlogSingle.tsx` (chrome only) |

Keys are flat-dotted in tooling but nested in the JSON. `<span>` / `<strong>`
markup inside values is rendered by `react-i18next`'s `Trans`; the tag count
must match English exactly (also enforced by the test).

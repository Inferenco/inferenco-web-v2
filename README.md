# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## App privacy policies and terms

Add the app slug to the registry in `src/legal/build.ts`, then add
`privacy.md` and `terms.md` to `src/legal/<slug>/`. Start each document with
its title as an H1. Include the app's platform publishers, privacy and
support contacts, data handling, ads, purchases, and related terms as applicable.

Run `pnpm run build` followed by `pnpm run test:legal` to check the built legal
URLs. The build writes a static directory index for each page at
`/<slug>/privacy/` and `/<slug>/terms/`. App links can use the slashless URLs.

## Published routes

The GitHub Pages build emits a directory index for each page, with canonical
URLs from `src/site/metadata.ts` on every indexable route. It also publishes
`public/robots.txt`, the generated sitemap and the custom 404. Keep in-app
links on the trailing-slash URLs.

Five routes are published but **not advertised to crawlers**: `/docs/`,
`/infer/`, `/infer-wallet/`, `/infer-desk/` and `/infer-mcp/`. They carry
`<meta name="robots" content="noindex,nofollow">`, no `rel="canonical"` link
and no `og:url`, and they are left out of the generated sitemap. Their Open
Graph and Twitter card sets are kept, so a shared link still renders a
preview. The set is declared with `noindex: true` in
`src/site/metadata.ts` and applied by `src/site/build.ts`.

When the public `VITE_POSTER_API_URL` is set, the build paginates the published
blog index and emits an article entry for each published ID. The blog
continues to fetch live content. New or unpublished article URLs are reflected
after the next Pages build, which runs nightly or can be triggered manually
after an article update. A configured API failure stops the build so an outage
does not replace the published article entries with an empty set. Local builds
without a Poster URL can still build the rest of the site.

Run `pnpm run test:routes` to check static routing, metadata, the paginated
article feed and the sitemap with a local Poster fixture.

## Feature flags

`src/config/features.ts` holds the compile-time flags for the shared chrome.
`features.onchainNav` gates the Onchain product family in two places: the
header disclosure (the desktop header and the mobile drawer both render
`PrimaryNav`) and the footer's Onchain column. The code stays in place — the
flag only removes the markup from the rendered output. The Onchain pages
themselves remain reachable by URL and keep their static shells; the footer's
Resources column carries a **Documentation** link so `/docs/` stays reachable.

Flipping the flag back to `true` restores both surfaces without any other
edit. It is a compile-time constant, so the flag is inlined into the bundle.

## Product store links

`src/data/mediaProducts.ts` is the single source of truth for each product's
store and web links. Every product currently has `web: null` — the deliberate
"no public web build" state that the file's own header comment records next
to the `ios: "coming-soon"` and `ios: null` states — so the catalogue cards
carry no "Web" platform label and the product pages render no "Open web app"
action. The product meta descriptions match: they list the Android and iOS
downloads only. The `showcase.openWeb` and `showcase.webPlatform` labels
still exist in the catalogues and are still referenced by the renderer; they
are simply not reachable while every product has `web: null`.

## Footer social links

The footer social bar lists exactly five networks: Bluesky, Threads, YouTube,
Pinterest and Facebook. The URLs live in `socialLinks` in
`src/components/Layout.tsx` and the labels in `chrome.social` in the 14 locale
catalogues, where all five names are identical:

| Network | URL |
| --- | --- |
| Bluesky | `https://bsky.app/profile/inferenco.bsky.social` |
| Threads | `https://www.threads.com/@inferenco` |
| YouTube | `https://www.youtube.com/@inferenco` |
| Pinterest | `https://www.pinterest.com/Inferenco` |
| Facebook | `https://www.facebook.com/inferenco` |

The Mastodon `rel="me"` link was removed from `index.html`. The Pinterest
`p:domain_verify` meta tag and the Overtracking pixel stay.

## Internal traffic flag

Loading any page with `?internal=1` (or `?internal=true`) tags the browser
session as internal traffic so internal visits can be filtered out of the
Overtracking reports. `src/analytics/internalTraffic.ts` stores the flag in
`sessionStorage` under `ovt-internal`, writes it through the pixel's
`_ovtSet("internal", "true")` helper and then removes only the `internal`
parameter from the address bar, keeping every other parameter and the
fragment. It is best-effort: a missing or blocked pixel never breaks the boot,
and the legal pages under `src/legal/` are never touched by it.

Team bookmark: `https://inferenco.com/?internal=1`. The marker is per session
— it applies until the browser session ends, so it is only needed once per
session, not on every page.

# Inferenco deployment

The Vite build publishes `dist/` to GitHub Pages for `inferenco.com`. The [deployment workflow](.github/workflows/deploy.yml) builds and tests pull requests. Its deployment step runs only for `refs/heads/main`, including the scheduled refresh and a manual run on main.

## Verify a release candidate locally

Use Node 22 and the repository’s pnpm lockfile. Run these commands from the project checkout.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm lint
pnpm run build
pnpm run test:legal
pnpm run test:routes
pnpm run preview
```

Set the public `VITE_POSTER_API_URL` build variable when testing live blog content. The configured build emits static entries for current published articles and fails if it cannot obtain the article index. The nightly or manual main workflow refreshes those entries and generates the latest MCP download manifest.

## Check the published site after release

Verify the domain and static routing from a fresh browser tab. Compare against the release candidate checks in the [redesign plan](docs/redesign/PLAN.md).

- Load the homepage, Apps & Games, each app page, the blog and a published article by URL. Each published page should return HTTP 200 at its canonical address. An unknown address should return 404.
- Open Docs and each Onchain product by URL as well. They are no longer public navigation destinations — the Onchain disclosure and the footer Onchain column are behind the `features.onchainNav` flag — but the pages are still published, still return HTTP 200 and still serve their static shell.
- Check that the shared chrome no longer discloses the Onchain family: no Onchain disclosure in the desktop header or the mobile drawer, and no Onchain column in the footer. The footer Resources column still links to `/docs/`.
- Check the footer social bar: exactly five entries — Bluesky, Threads, YouTube, Pinterest and Facebook.
- Check the `<head>` of `/docs/`, `/infer/`, `/infer-wallet/`, `/infer-desk/` and `/infer-mcp/`: each carries `<meta name="robots" content="noindex,nofollow">`, no `rel="canonical"` and no `og:url`, and still carries its Open Graph and Twitter card set.
- Check `/sitemap.xml`: none of the five noindexed routes appears in it, and `/robots.txt` is unchanged (`Allow: /` plus the sitemap directive).
- Check that Docs section links and older Apps & Games links still reach their targets. The `/utility-apps/` redirect preserves the query and fragment.
- Check `/robots.txt`, `/sitemap.xml`, `/app-ads.txt`, `/downloads.json`, localized support and Nemesis Go policy pages, and the Korean website policies at `/privacy/ko/` and `/terms/ko/` (the footer links to those two only in Korean; every other locale keeps `/privacy/` and `/terms/`). Verify that a product page’s share image loads and matches its metadata.
- Open the mobile drawer and a product page in Arabic. Check RTL layout, theme persistence and the appropriate platform links. Repeat in Korean: the layout stays LTR, `<html lang="ko">` is set, and the switcher lists 한국어 between Қазақша and Português (Brasil).
- Open `https://inferenco.com/?internal=1` in a fresh browser tab. The `internal` parameter disappears from the address bar, and the session is tagged as internal traffic for the Overtracking reports.

## Manual follow-up after a release that noindexes a route

Removing a URL from the search results is **not** part of the build. After a
release that adds or changes a `noindex` route, submit a removal request for
the affected URLs in **Google Search Console** (URL Inspection → *Remove from
index*) and in **Bing Webmaster Tools** (URL Removal). This is a manual step
for the five noindexed routes — `/docs/`, `/infer/`, `/infer-wallet/`,
`/infer-desk/` and `/infer-mcp/` — because they were indexed before the
`noindex` metadata shipped. The `noindex` meta tag only tells crawlers what to
do on their next visit; it does not drop an already-indexed URL on its own.

## Roll back an approved release

Record the last verified production source commit before release. If a release needs rollback, revert the release change on main through the normal review and Pages workflow. Verify the restored source commit and repeat the public checks once the workflow publishes.

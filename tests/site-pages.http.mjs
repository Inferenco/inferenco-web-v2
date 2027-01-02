import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, preview } from "vite";
import { JSDOM } from "jsdom";

const output = await mkdtemp(join(tmpdir(), "inferenco-site-pages-"));
after(() => rm(output, { recursive: true, force: true }));

const posterRequests = [];
const poster = createServer((request, response) => {
  posterRequests.push(request.url);
  const secondPage = request.url === "/api/blogs?page=2&limit=100";
  const articles = secondPage
    ? [{ id: "a-second-article", title: 'A <b>carefully</b> "written" article', excerpt: "Second & last." }]
    : [{ id: "a-first-article", title: "Release notes", excerpt: "What changed.", assets: [{ public_url: "/public/assets/cover" }] }];
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify({ blogs: articles, pagination: { pages: 2 } }));
});
poster.listen(0, "127.0.0.1");
await once(poster, "listening");
const posterOrigin = `http://127.0.0.1:${poster.address().port}`;
const inheritedPosterUrl = process.env.VITE_POSTER_API_URL;
process.env.VITE_POSTER_API_URL = posterOrigin;
try {
  await build({ logLevel: "error", build: { outDir: output, emptyOutDir: true } });
} finally {
  await new Promise((resolve) => poster.close(resolve));
  if (inheritedPosterUrl === undefined) delete process.env.VITE_POSTER_API_URL;
  else process.env.VITE_POSTER_API_URL = inheritedPosterUrl;
}

const server = await preview({
  logLevel: "error",
  build: { outDir: output },
  preview: { host: "127.0.0.1", port: 0 },
});
after(() => server.close());
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;

async function html(path) {
  const response = await fetch(origin + path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("content-type"), /^text\/html\b/);
  return new JSDOM(await response.text());
}

const site = "https://inferenco.com";
const staticRoutes = new Map([
  ["/", "Inferenco | Independent Apps, Games & Media Tools"],
  ["/games-and-apps/", "Apps & Games | Inferenco"],
  ["/games-and-apps/nemesis-go/", "Nemesis Go | Inferenco"],
  ["/games-and-apps/sound-flipper/", "Sound Flipper | Inferenco"],
  ["/games-and-apps/resize-and-compress/", "Image: Resize & Compress | Inferenco"],
  ["/blogs/", "Blogs | Inferenco"],
  ["/docs/", "Documentation | Inferenco"],
  ["/infer/", "Infer Bot | Inferenco"],
  ["/infer-wallet/", "Infer Wallet | Inferenco"],
  ["/infer-desk/", "Infer Desk | Inferenco"],
  ["/infer-mcp/", "Infer MCP | Inferenco"],
]);

// Routes that stay reachable but must not be indexed: no canonical URL, no
// `og:url`, no sitemap entry.
const NOINDEX_ROUTES = [
  "/docs/",
  "/infer/",
  "/infer-wallet/",
  "/infer-desk/",
  "/infer-mcp/",
];

test("published application pages respond directly with self-canonical metadata", async () => {
  for (const [path, title] of staticRoutes) {
    const dom = await html(path);
    try {
      const { document } = dom.window;
      assert.equal(document.title, title);
      assert.equal(document.querySelector('meta[property="og:title"]').content, title);
      assert.ok(document.querySelector('meta[name="description"]').content);
      const image = new URL(document.querySelector('meta[property="og:image"]').content);
      assert.equal(image.origin, site);
      const asset = await fetch(origin + image.pathname, { method: "HEAD" });
      assert.equal(asset.status, 200, image.pathname);
      assert.match(asset.headers.get("content-type"), /^image\//);

      if (NOINDEX_ROUTES.includes(path)) {
        assert.equal(document.querySelector('link[rel="canonical"]'), null, path);
        assert.equal(document.querySelector('meta[property="og:url"]'), null, path);
      } else {
        assert.equal(document.querySelector('link[rel="canonical"]').href, site + path);
        assert.equal(document.querySelector('meta[property="og:url"]').content, site + path);
      }

      const script = document.querySelector('script[type="module"][src]').getAttribute("src");
      assert.match(script, /^\/assets\//);
      assert.equal((await fetch(origin + script, { method: "HEAD" })).status, 200);
    } finally {
      dom.window.close();
    }
  }
});

test("the noindexed routes carry noindex,nofollow and keep their social cards", async () => {
  for (const path of NOINDEX_ROUTES) {
    const dom = await html(path);
    try {
      const { document } = dom.window;
      const robots = document.querySelector('meta[name="robots"]');
      assert.ok(robots, path + " must carry a robots meta tag");
      assert.match(robots.content, /noindex/, path);
      assert.match(robots.content, /nofollow/, path);
      assert.equal(document.querySelector('link[rel="canonical"]'), null, path);
      assert.equal(document.querySelector('meta[property="og:url"]'), null, path);
      for (const selector of [
        'meta[property="og:site_name"]',
        'meta[property="og:type"]',
        'meta[property="og:title"]',
        'meta[property="og:description"]',
        'meta[property="og:image"]',
        'meta[name="twitter:card"]',
        'meta[name="twitter:title"]',
        'meta[name="twitter:description"]',
        'meta[name="twitter:image"]',
      ]) {
        assert.ok(document.querySelector(selector), path + " must keep " + selector);
      }
    } finally {
      dom.window.close();
    }
  }
});

test("Poster article IDs from every page get direct URLs and escaped metadata", async () => {
  assert.deepEqual(posterRequests, ["/api/blogs?page=1&limit=100", "/api/blogs?page=2&limit=100"]);
  const first = await html("/blogs/a-first-article/");
  const second = await html("/blogs/a-second-article/");
  try {
    const firstPage = first.window.document;
    const secondPage = second.window.document;
    assert.equal(firstPage.querySelector('meta[property="og:type"]').content, "article");
    assert.equal(firstPage.querySelector('meta[property="og:image"]').content, posterOrigin + "/public/assets/cover");
    assert.equal(secondPage.title, 'A <b>carefully</b> "written" article | Inferenco');
    assert.equal(secondPage.querySelector('meta[name="description"]').content, "Second & last.");
    assert.equal(secondPage.querySelector('link[rel="canonical"]').href, site + "/blogs/a-second-article/");
  } finally {
    first.window.close();
    second.window.close();
  }
});

test("the sitemap covers published routes and the robots directive points to it", async () => {
  const sitemap = await fetch(origin + "/sitemap.xml");
  assert.equal(sitemap.status, 200);
  const dom = new JSDOM(await sitemap.text(), { contentType: "application/xml" });
  try {
    const urls = [...dom.window.document.querySelectorAll("loc")].map((loc) => loc.textContent);
    for (const path of [
      ...staticRoutes.keys(), "/blogs/a-first-article/", "/blogs/a-second-article/",
      "/support/", "/support/ar/", "/balltingo/privacy/", "/privacy/", "/terms/", "/nemesis-go/ar/privacy/",
      "/balltingo/ar/privacy/", "/balltingo/ko/privacy/", "/balltingo/pt-BR/privacy/", "/balltingo/pt-PT/privacy/",
      "/balltingo/zh-Hant/privacy/",
      // Korean additions: the forced Nemesis Go/support locale pages and the
      // two suffix-shaped website policy variants.
      "/support/ko/", "/nemesis-go/ko/privacy/", "/nemesis-go/ko/terms/",
      "/privacy/ko/", "/terms/ko/",
    ]) {
      if (NOINDEX_ROUTES.includes(path)) continue;
      assert.ok(urls.includes(site + path), path);
    }
    for (const path of NOINDEX_ROUTES) {
      assert.ok(!urls.includes(site + path), path + " must not be advertised in the sitemap");
    }
    assert.equal(new Set(urls).size, urls.length, "canonical locations are unique");
    for (const missing of ["/utility-apps/", "/404.html", "/app.html", "/nova.html"]) {
      assert.ok(!urls.includes(site + missing), missing);
    }
  } finally {
    dom.window.close();
  }
  const robots = await fetch(origin + "/robots.txt");
  assert.equal(robots.status, 200);
  assert.match(await robots.text(), /^Sitemap: https:\/\/inferenco\.com\/sitemap\.xml$/m);
});

test("existing redirects and verification files remain available while missing routes return 404", async () => {
  for (const path of [
    "/games-and-apps", "/blogs", "/blogs/a-first-article", "/docs", "/utility-apps",
    "/privacy/ko", "/terms/ko",
  ]) {
    const response = await fetch(origin + path + "?source=direct", { redirect: "manual" });
    assert.equal(response.status, 301, path);
    assert.equal(response.headers.get("Location"), path + "/?source=direct");
  }
  for (const path of ["/some-absent-path/", "/blogs/unpublished-id/", "/games-and-apps/missing-app/"]) {
    assert.equal((await fetch(origin + path)).status, 404, path);
  }

  const legacy = await html("/utility-apps/?source=legacy");
  const missing = await html("/404.html");
  try {
    assert.match(legacy.serialize(), /location\.search \+ location\.hash/);
    assert.equal(missing.window.document.querySelector('meta[name="robots"]').content, "noindex");
    assert.equal(missing.window.document.querySelector('link[rel="canonical"]'), null);
  } finally {
    legacy.window.close();
    missing.window.close();
  }

  for (const path of [
    "/app-ads.txt", "/support/ar/", "/nemesis-go/ar/terms/",
    "/support/ko/", "/nemesis-go/ko/terms/", "/privacy/ko/", "/terms/ko/",
  ]) {
    assert.equal((await fetch(origin + path)).status, 200, path);
  }
});

async function raw(path) {
  const response = await fetch(origin + path);
  assert.equal(response.status, 200, path);
  return response.text();
}

test("the PeerPush listings are crawlable on the product pages and absent everywhere else", async () => {
  for (const slug of ["sound-flipper", "nemesis-go"]) {
    const dom = await html(`/games-and-apps/${slug}/`);
    try {
      const { document } = dom.window;
      const anchors = [...document.querySelectorAll(`a[href="https://peerpush.com/p/${slug}"]`)];
      assert.equal(anchors.length, 1, `expected exactly one PeerPush anchor for ${slug}`);
      const anchor = anchors[0];
      assert.equal(anchor.textContent.trim(), "Listed on PeerPush");
      assert.equal(anchor.getAttribute("target"), "_blank");
      assert.equal(anchor.getAttribute("rel"), "noopener");
      assert.equal(anchor.hasAttribute("hidden"), false);
      assert.equal(anchor.getAttribute("style"), null);
      for (let node = anchor; node; node = node.parentElement) {
        assert.equal(node.hasAttribute("hidden"), false, "the anchor must not be hidden");
        assert.equal(node.getAttribute("aria-hidden"), null, "the anchor must not be aria-hidden");
      }

      const stylesheets = [...document.querySelectorAll('link[rel="stylesheet"]')]
        .map((link) => link.getAttribute("href"))
        .filter((href) => href && href.startsWith("/"));
      assert.ok(stylesheets.length > 0, "the page must ship a local stylesheet");
      for (const href of stylesheets) {
        const css = await (await fetch(origin + href)).text();
        assert.doesNotMatch(
          css,
          /\.studio-listing[^{]*\{[^}]*(display:\s*none|visibility:\s*hidden|opacity:\s*0)/,
          href,
        );
      }
    } finally {
      dom.window.close();
    }
  }

  for (const path of [
    "/",
    "/games-and-apps/",
    "/games-and-apps/resize-and-compress/",
    "/docs/",
    "/blogs/",
  ]) {
    const page = await html(path);
    try {
      assert.equal(
        page.window.document.querySelectorAll('a[href*="peerpush.com"]').length,
        0,
        path,
      );
    } finally {
      page.window.close();
    }
    const source = await raw(path);
    assert.doesNotMatch(source, /peerpush/i, path);
    assert.doesNotMatch(source, /badge\.png/, path);
  }
});

test("product documents serve their own favicon and home serves the studio favicon", async () => {
  for (const slug of ["nemesis-go", "sound-flipper", "resize-and-compress", null]) {
    const dom = await html(slug ? `/games-and-apps/${slug}/` : "/");
    try {
      const icon = dom.window.document.querySelector('link[rel="icon"]').getAttribute("href");
      assert.equal(icon, slug ? `/img/app-icons/${slug}.webp` : "/favicon.ico");
    } finally {
      dom.window.close();
    }
  }
});

test("the iPip badge is crawlable on the mapped product pages and absent everywhere else", async () => {
  const altBySlug = { "sound-flipper": "Sound Flipper on iPip", "nemesis-go": "Nemesis Go on iPip" };
  for (const slug of ["sound-flipper", "nemesis-go"]) {
    const dom = await html(`/games-and-apps/${slug}/`);
    try {
      const { document } = dom.window;
      const anchors = [...document.querySelectorAll('a[href^="https://ipip.fyi/"]')];
      assert.equal(anchors.length, 1);
      const anchor = anchors[0];
      assert.equal(anchor.getAttribute("href"), `https://ipip.fyi/apps/${slug}?ref=badge`);
      assert.equal(anchor.getAttribute("target"), "_blank");
      assert.equal(anchor.getAttribute("rel"), "noopener");
      assert.equal(anchor.hasAttribute("hidden"), false);
      assert.equal(anchor.getAttribute("aria-hidden"), null);
      assert.equal(anchor.getAttribute("style"), null);
      assert.ok(anchor.closest("[data-peerpush-listing]"));
      for (let node = anchor; node; node = node.parentElement) {
        assert.equal(node.hasAttribute("hidden"), false);
        assert.equal(node.getAttribute("aria-hidden"), null);
      }
      const images = [...anchor.querySelectorAll("img")];
      assert.equal(images.length, 2);
      assert.equal(images[0].getAttribute("src"), `https://ipip.fyi/badge/${slug}.svg?theme=dark`);
      assert.equal(images[1].getAttribute("src"), `https://ipip.fyi/badge/${slug}.svg`);
      for (const image of images) assert.equal(image.getAttribute("alt"), altBySlug[slug]);
    } finally {
      dom.window.close();
    }
  }
  for (const path of ["/", "/games-and-apps/", "/games-and-apps/resize-and-compress/", "/docs/", "/blogs/"]) {
    const source = await raw(path);
    assert.doesNotMatch(source, /ipip\.fyi/i, path);
  }
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import { preview } from "vite";

// Serve the actual build with static-host 404 behavior.
const server = await preview({
  appType: "mpa",
  logLevel: "error",
  preview: { host: "127.0.0.1", port: 0 },
});
after(() => server.close());

const { port } = server.httpServer.address();
const origin = `http://127.0.0.1:${port}`;

const pages = [
  {
    path: "/nemesis-go/privacy",
    title: "Nemesis Go Privacy Policy",
    copy: [
      "This policy takes effect when published and remains in effect until updated.",
      "We do not receive your moves or saved games through the app.",
      "We keep support emails for as long as needed to respond",
    ],
    related: "/nemesis-go/terms/",
  },
  {
    path: "/nemesis-go/terms",
    title: "Nemesis Go Terms of Use",
    copy: [
      "These terms take effect when published and remain in effect until updated.",
      "You may choose to complete an ad to reveal a hint or undo your last turn.",
      "Remove ads is an optional monthly subscription.",
    ],
    related: "/nemesis-go/privacy/",
  },
];

for (const { path, title, copy, related } of pages) {
  test(`${path} serves the ${title} as HTML on direct visits and reloads`, async () => {
    for (const url of [path, `${path}/`]) {
      const response = await fetch(origin + url);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type"), /^text\/html\b/);

      const dom = new JSDOM(await response.text());
      try {
        const { document } = dom.window;
        const article = document.querySelector("main article");

        assert.equal(document.title, title);
        assert.equal(article.querySelector("img").getAttribute("src"), "/img/app-icons/nemesis-go.webp");
        assert.equal(document.querySelector('link[rel="icon"]').getAttribute("href"), "/img/app-icons/nemesis-go.webp");
        assert.equal(article.querySelector("h1").textContent, title);
        for (const phrase of copy) assert.ok(article.textContent.includes(phrase), phrase);
        assert.ok(article.querySelector('a[href="mailto:singularityshift@inferenco.com"]'));
        assert.ok(article.querySelector('a[href="mailto:spielcrypto@inferenco.com"]'));
        assert.equal(document.querySelector(".legal-related a").getAttribute("href"), related);
        assert.equal(document.querySelector('link[rel="canonical"]').href, `https://inferenco.com${path}/`);
      } finally {
        dom.window.close();
      }
    }
  });
}

test("Balltingo has a shared Android and iOS privacy page with its own icon and a support link", async () => {
  const path = "/balltingo/privacy/";
  const response = await fetch(origin + path);
  assert.equal(response.status, 200);
  const dom = new JSDOM(await response.text());
  try {
    const { document } = dom.window;
    assert.equal(document.title, "Balltingo Privacy Policy");
    assert.equal(document.querySelector('link[rel="canonical"]').href, "https://inferenco.com" + path);
    const icon = "/img/app-icons/balltingo.webp";
    assert.equal(document.querySelector('link[rel="icon"]').getAttribute("href"), icon);
    assert.equal(document.querySelector("article img").getAttribute("src"), icon);
    assert.equal((await fetch(origin + icon)).status, 200);
    assert.ok(document.querySelector('article a[href="mailto:singularityshift@inferenco.com"]'));
    assert.ok(document.querySelector('article a[href="mailto:spielcrypto@inferenco.com"]'));
    const article = document.querySelector("article");
    assert.ok(article.textContent.includes("Balltingo for iOS does not show ads"));
    assert.ok(article.textContent.includes("Android ads and privacy choices"));
    assert.ok(article.textContent.includes("Privacy options"));
    assert.deepEqual([...document.querySelectorAll(".legal-related a")].map(a => a.getAttribute("href")), ["/support/"]);
  } finally {
    dom.window.close();
  }
});

test("unregistered app policies return 404", async () => {
  for (const path of ["/balltingo/terms/", "/balltingo/xx/privacy/", "/balltingo/ko/terms/", "/unregistered-app/privacy", "/unregistered-app/terms", "/nemesis-go/cookies"]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404, path);
  }
});

// Localised legal documents: App Store Connect asks for a privacy/terms URL per
// language, so every supported locale emits `/nemesis-go/<lng>/<doc>/`.
// Check every locale against the Markdown source that generated it.
const locales = ["ar", "de", "es", "fr", "it", "ja", "kk", "ko", "pt-BR", "pt-PT", "ru", "tr", "uk", "zh"];
const kinds = ["privacy", "terms"];

// zh-Hant is a legal-page-only locale for Balltingo: it is deliberately not in
// the site-wide SUPPORTED_LANGUAGES (src/i18n/languages.ts), so it is added
// here on top of `locales`, which drives the Nemesis Go and support pages that
// have no zh-Hant documents.
const balltingoLocales = [...locales, "zh-Hant"];
const balltingoPaths = new Map([["en", "/balltingo/privacy/"],
  ...balltingoLocales.map(lng => [lng, `/balltingo/${lng}/privacy/`]),
]);

test("Balltingo policy language links and alternate URLs cover every locale", async () => {
  for (const [lang, path] of balltingoPaths) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, path);
    const dom = new JSDOM(await response.text());
    try {
      const { document } = dom.window;
      assert.equal(document.documentElement.lang, lang);
      assert.equal(document.documentElement.getAttribute("dir"), lang === "ar" ? "rtl" : null);
      assert.equal(document.querySelector('link[rel="canonical"]').href, "https://inferenco.com" + path);
      const links = [...document.querySelectorAll(".legal-languages a")];
      assert.deepEqual(links.map(a => [a.lang, a.getAttribute("href")]), [...balltingoPaths]);
      assert.equal(document.querySelector(".legal-languages [aria-current=page]").lang, lang);
      const alternates = [...document.querySelectorAll('link[rel="alternate"]')];
      assert.deepEqual(alternates.map(a => [a.hreflang, a.href]),
        [...balltingoPaths].map(([code, url]) => [code, "https://inferenco.com" + url]));
      if (lang === "en") continue;
      const source = readFileSync(`src/legal/balltingo/${lang}/privacy.md`, "utf8");
      assert.equal(document.title, source.split("\n")[0].slice(2));
      // zh-Hant has no translated support page: its related link falls back to
      // the English /support/, labelled with an "(in English)" suffix.
      const supportPath = lang === "zh-Hant" ? "/support/" : `/support/${lang}/`;
      assert.equal(document.querySelector(".legal-related a").getAttribute("href"), supportPath);
      assert.ok(document.querySelector('article a[href="mailto:singularityshift@inferenco.com"]'));
      assert.ok(document.querySelector('article a[href="mailto:spielcrypto@inferenco.com"]'));
    } finally {
      dom.window.close();
    }
  }
});
test("the Balltingo zh-Hant page serves Traditional Chinese content", async () => {
  const path = "/balltingo/zh-Hant/privacy/";
  const response = await fetch(origin + path);
  assert.equal(response.status, 200);
  const dom = new JSDOM(await response.text());
  try {
    const { document } = dom.window;
    assert.equal(document.documentElement.lang, "zh-Hant");
    assert.equal(document.documentElement.getAttribute("dir"), null);
    assert.equal(document.title, "Balltingo 隱私權政策");
    assert.equal(document.querySelector('link[rel="canonical"]').href, "https://inferenco.com" + path);
    const article = document.querySelector("article");
    // Traditional Chinese body: not the English original, not Simplified Chinese.
    assert.ok(article.textContent.includes("隱私選項"));
    assert.ok(article.textContent.includes("不顯示廣告"));
    assert.ok(!article.textContent.includes("This policy takes effect when published"));
    assert.ok(!article.textContent.includes("隐私选项"));
    // The consent label keeps the English original in parentheses, like zh.
    assert.ok(article.textContent.includes("Privacy options"));
    assert.ok(article.querySelector('a[href="mailto:singularityshift@inferenco.com"]'));
    assert.ok(article.querySelector('a[href="mailto:spielcrypto@inferenco.com"]'));
    // Related nav falls back to the English support page, labelled in TC.
    const related = document.querySelector(".legal-related a");
    assert.equal(related.getAttribute("href"), "/support/");
    assert.ok(related.textContent.includes("支援"));
    // The language picker and the hreflang alternates include zh-Hant.
    const alternates = [...document.querySelectorAll('link[rel="alternate"]')].map(a => a.hreflang);
    assert.ok(alternates.includes("zh-Hant"));
    assert.ok(document.querySelector('.legal-languages a[lang="zh-Hant"]'));
  } finally {
    dom.window.close();
  }
});
const sourceTitle = (lng, kind) =>
  /^# (.+)$/m.exec(readFileSync(`src/legal/nemesis-go/${lng}/${kind}.md`, "utf8"))[1];

for (const lng of locales) {
  for (const kind of kinds) {
    const other = kind === "privacy" ? "terms" : "privacy";
    const path = `/nemesis-go/${lng}/${kind}/`;

    test(`${path} serves the ${lng} ${kind} page`, async () => {
      for (const url of [path.slice(0, -1), path]) {
        const response = await fetch(origin + url);
        assert.equal(response.status, 200, url);

        const dom = new JSDOM(await response.text());
        try {
          const { document } = dom.window;
          const article = document.querySelector("main article");

          assert.equal(document.documentElement.getAttribute("lang"), lng, url);
          assert.equal(document.title, sourceTitle(lng, kind));
          assert.equal(article.querySelector("img").getAttribute("src"), "/img/app-icons/nemesis-go.webp");
          assert.equal(document.querySelector('link[rel="icon"]').getAttribute("href"), "/img/app-icons/nemesis-go.webp");
          assert.equal(article.querySelector("h1").textContent, sourceTitle(lng, kind));
          assert.equal(
            document.querySelector('link[rel="canonical"]').href,
            `https://inferenco.com${path}`,
          );

          // Translation-of-record note and the untranslated contacts.
          assert.ok(article.querySelector("blockquote"), `${url} missing translation note`);
          assert.ok(article.querySelector('a[href="mailto:singularityshift@inferenco.com"]'));
          assert.ok(article.querySelector('a[href="mailto:spielcrypto@inferenco.com"]'));

          // Prose is localised, not a copy of the English text.
          assert.ok(
            !article.textContent.includes(
              kind === "privacy"
                ? "This policy takes effect when published"
                : "These terms take effect when published",
            ),
            `${url} still carries the English body`,
          );

          // Both links lead to the sibling document, in this language and in English.
          const navigation = document.querySelector(".legal-related");
          const related = [...navigation.querySelectorAll("a")];
          assert.deepEqual(related.map((a) => a.getAttribute("href")),
            [`/nemesis-go/${lng}/${other}/`, `/nemesis-go/${other}/`]);
          assert.ok(related[1].textContent.startsWith(related[0].textContent));
          assert.notEqual(related[1].textContent, related[0].textContent);
          assert.notEqual(navigation.getAttribute("aria-label"), "Related legal page");
        } finally {
          dom.window.close();
        }
      }
    });
  }
}

test("Arabic legal pages render RTL; other locales carry no dir attribute", async () => {
  for (const kind of kinds) {
    const ar = await fetch(origin + `/nemesis-go/ar/${kind}/`);
    const arDom = new JSDOM(await ar.text());
    try {
      assert.equal(arDom.window.document.documentElement.getAttribute("dir"), "rtl", kind);
    } finally {
      arDom.window.close();
    }
    // Non-Arabic locales (and the canonical EN pages) carry no dir attribute.
    // Korean is LTR, so it belongs in this sample.
    for (const lng of ["de", "ko", "en"]) {
      const path = lng === "en" ? `/nemesis-go/${kind}/` : `/nemesis-go/${lng}/${kind}/`;
      const res = await fetch(origin + path);
      const dom = new JSDOM(await res.text());
      try {
        assert.equal(dom.window.document.documentElement.getAttribute("dir"), null, path);
      } finally {
        dom.window.close();
      }
    }
  }
});

test("the English pages stay on their canonical unlocalised paths", async () => {
  for (const kind of kinds) {
    const response = await fetch(origin + `/nemesis-go/${kind}/`);
    assert.equal(response.status, 200);
    const dom = new JSDOM(await response.text());
    try {
      const { document } = dom.window;
      assert.equal(document.documentElement.getAttribute("lang"), "en");
      assert.equal(
        document.querySelector('link[rel="canonical"]').href,
        `https://inferenco.com/nemesis-go/${kind}/`,
      );
      assert.deepEqual(
        [...document.querySelectorAll(".legal-related a")].map((a) => a.getAttribute("href")),
        [`/nemesis-go/${kind === "privacy" ? "terms" : "privacy"}/`],
      );
      assert.ok(!document.querySelector("main article blockquote"));
    } finally {
      dom.window.close();
    }
  }
});

test("pt-BR and pt-PT are distinct texts, not aliases", async () => {
  for (const kind of kinds) {
    const bodies = [];
    for (const lng of ["pt-BR", "pt-PT"]) {
      const response = await fetch(origin + `/nemesis-go/${lng}/${kind}/`);
      const dom = new JSDOM(await response.text());
      try {
        bodies.push(dom.window.document.querySelector("main article").textContent);
      } finally {
        dom.window.close();
      }
    }
    assert.notEqual(bodies[0], bodies[1], kind);
  }
});

test("unregistered legal locales return 404", async () => {
  for (const path of ["/nemesis-go/xx/privacy", "/nemesis-go/xx/terms", "/nemesis-go/pt/privacy/"]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404, path);
  }
});

// Localised support page: a lighter, non-legal contact page emitted by the same
// plugin. EN keeps the canonical /support/ path; each locale gets /support/<lng>/.
const supportMailtos = [
  'a[href="mailto:singularityshift@inferenco.com"]',
  'a[href="mailto:spielcrypto@inferenco.com"]',
];
const supportSourceTitle = (lng) =>
  /^# (.+)$/m.exec(
    readFileSync(lng === "en" ? "src/legal/support.md" : `src/legal/support/${lng}.md`, "utf8"),
  )[1];

test("/support/ serves the English support page with both platform contacts", async () => {
  for (const url of ["/support", "/support/"]) {
    const response = await fetch(origin + url);
    assert.equal(response.status, 200, url);
    const dom = new JSDOM(await response.text());
    try {
      const { document } = dom.window;
      const article = document.querySelector("main article");
      assert.equal(document.title, "Support");
      assert.equal(article.querySelector("h1").textContent, "Support");
      for (const sel of supportMailtos) assert.ok(article.querySelector(sel), sel);
      assert.ok(article.textContent.includes("Android"));
      assert.ok(article.textContent.includes("iOS"));
      assert.ok(article.textContent.includes("Singularity Shift Ltd."));
      assert.ok(article.textContent.includes("Spielcrypto LLC."));
      assert.equal(document.querySelector('link[rel="canonical"]').href, "https://inferenco.com/support/");
      assert.deepEqual(
        [...document.querySelectorAll(".legal-related a")].map((a) => a.getAttribute("href")),
        ["/games-and-apps/", "/"],
      );
      // EN carries no machine-translation note.
      assert.ok(!document.querySelector("main article blockquote"));
      assert.equal(document.documentElement.getAttribute("dir"), null);
    } finally {
      dom.window.close();
    }
  }
});

for (const lng of locales) {
  test(`/support/${lng}/ serves the localised support page`, async () => {
    const path = `/support/${lng}/`;
    for (const url of [path.slice(0, -1), path]) {
      const response = await fetch(origin + url);
      assert.equal(response.status, 200, url);
      const dom = new JSDOM(await response.text());
      try {
        const { document } = dom.window;
        const article = document.querySelector("main article");
        assert.equal(document.documentElement.getAttribute("lang"), lng, url);
        assert.equal(document.title, supportSourceTitle(lng));
        assert.equal(article.querySelector("h1").textContent, supportSourceTitle(lng));
        for (const sel of supportMailtos) assert.ok(article.querySelector(sel), sel);
        assert.ok(article.querySelector("blockquote"), `${url} missing translation note`);
        assert.equal(document.querySelector('link[rel="canonical"]').href, `https://inferenco.com${path}`);
        assert.deepEqual(
          [...document.querySelectorAll(".legal-related a")].map((a) => a.getAttribute("href")),
          ["/games-and-apps/", "/"],
        );
        // Arabic renders RTL; the other locales carry no dir attribute.
        assert.equal(
          document.documentElement.getAttribute("dir"),
          lng === "ar" ? "rtl" : null,
          url,
        );
      } finally {
        dom.window.close();
      }
    }
  });
}

test("unregistered support locales return 404", async () => {
  for (const path of ["/support/xx/", "/support/pt/"]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404, path);
  }
});

const websitePolicies = [
  { path: "/privacy/", title: "Inferenco Website Privacy Policy", related: "/terms/", copy: "GitHub Pages hosts this site." },
  { path: "/terms/", title: "Inferenco Website Terms of Use", related: "/privacy/", copy: "These terms apply to the public website" },
];

// The website policies are localized for `ko` only, in the suffix shape
// (`/privacy/ko/`). Every other site locale keeps the English canonical pair,
// which is what `WEBSITE_POLICY_LOCALES` in src/i18n/index.ts encodes.
const websitePolicyLocales = [
  {
    lng: "ko",
    privacyTitle: "Inferenco 웹사이트 개인정보 처리방침",
    termsTitle: "Inferenco 웹사이트 이용약관",
    privacyCopy: "GitHub Pages가 본 사이트를 호스팅합니다.",
    termsCopy: "본 약관은",
    privacyRelatedLabel: "이용약관",
    termsRelatedLabel: "개인정보 처리방침",
  },
];

for (const { path, title, related, copy } of websitePolicies) {
  test(`${path} serves the website policy and redirects the slashless URL`, async () => {
    const redirect = await fetch(origin + path.slice(0, -1) + "?source=footer", { redirect: "manual" });
    assert.equal(redirect.status, 301);
    assert.equal(redirect.headers.get("location"), path + "?source=footer");

    const response = await fetch(origin + path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /^text\/html\b/);
    const dom = new JSDOM(await response.text());
    try {
      const { document } = dom.window;
      assert.equal(document.documentElement.lang, "en");
      assert.equal(document.title, title);
      assert.equal(document.querySelector("main h1").textContent, title);
      assert.ok(document.querySelector("main article").textContent.includes(copy));
      assert.equal(document.querySelector('link[rel="canonical"]').href, "https://inferenco.com" + path);
      assert.equal(document.querySelector(".legal-related a").getAttribute("href"), related);
    } finally {
      dom.window.close();
    }
  });
}

for (const locale of websitePolicyLocales) {
  const { lng } = locale;
  const docs = [
    { doc: "privacy", title: locale.privacyTitle, copy: locale.privacyCopy, relatedLabel: locale.privacyRelatedLabel },
    { doc: "terms", title: locale.termsTitle, copy: locale.termsCopy, relatedLabel: locale.termsRelatedLabel },
  ];
  for (const { doc, title, copy, relatedLabel } of docs) {
    const other = doc === "privacy" ? "terms" : "privacy";
    const path = `/${doc}/${lng}/`;

    test(`${path} serves the ${lng} website policy`, async () => {
      for (const url of [path.slice(0, -1), path]) {
        const redirect = await fetch(origin + url + "?source=footer", { redirect: "manual" });
        if (!url.endsWith("/")) {
          assert.equal(redirect.status, 301, url);
          assert.equal(redirect.headers.get("location"), url + "/" + "?source=footer");
        }

        const response = await fetch(origin + url);
        assert.equal(response.status, 200, url);
        assert.match(response.headers.get("content-type"), /^text\/html\b/);
        const dom = new JSDOM(await response.text());
        try {
          const { document } = dom.window;
          const article = document.querySelector("main article");
          assert.equal(document.documentElement.lang, lng, url);
          // Korean is LTR: no dir attribute is emitted.
          assert.equal(document.documentElement.getAttribute("dir"), null, url);
          assert.equal(document.title, title);
          assert.equal(article.querySelector("h1").textContent, title);
          assert.ok(article.textContent.includes(copy), url);
          assert.equal(
            document.querySelector('link[rel="canonical"]').href,
            `https://inferenco.com${path}`,
          );

          // Legal pages carry the "English prevails" machine-translation note.
          const note = article.querySelector("blockquote");
          assert.ok(note, `${url} missing translation note`);
          assert.ok(note.textContent.includes("영어 원본"), `${url} note lost the prevails clause`);

          // The body is translated, not a copy of the English text.
          assert.ok(!article.textContent.includes("GitHub Pages hosts this site."));

          // Related nav: the sibling in this language, then the English canonical.
          const navigation = document.querySelector(".legal-related");
          const related = [...navigation.querySelectorAll("a")];
          assert.deepEqual(
            related.map((a) => a.getAttribute("href")),
            [`/${other}/${lng}/`, `/${other}/`],
            url,
          );
          assert.equal(related[0].textContent, relatedLabel);
          assert.ok(related[1].textContent.startsWith(relatedLabel), url);
          assert.notEqual(related[1].textContent, relatedLabel);
          assert.notEqual(navigation.getAttribute("aria-label"), "Related legal page");
        } finally {
          dom.window.close();
        }
      }
    });
  }
}

test("unregistered website policy locales return 404", async () => {
  for (const path of ["/privacy/de/", "/privacy/ja/", "/terms/de/", "/privacy/xx/", "/terms/pt/"]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404, path);
  }
});

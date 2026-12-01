import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSite } from "./build-site.js";
import { langOf, excerpt, groupByYear, monthUrl } from "./filters.js";

test("langOf: a few Chinese names don't make an English post Chinese", () => {
  assert.equal(
    langOf(
      "<p>Join us for the summer BBQ at the park, bring your family and friends. Contact: 王小明.</p>",
    ),
    "en",
  );
  assert.equal(
    langOf("<p>亲爱的校友们，欢迎参加活动。Please RSVP.</p>"),
    "zh-Hans",
  );
  assert.equal(langOf(""), "zh-Hans");
});

test("excerpt strips markup and cuts by characters, not bytes", () => {
  assert.equal(excerpt("<p>你好 <b>世界</b></p>\n\n再见", 5), "你好 世界");
});

test("groupByYear keeps newest-first order", () => {
  const d = (y) => ({ date: new Date(Date.UTC(y, 5, 1)), y });
  const g = groupByYear([d(2026), d(2026), d(2024)]);
  assert.deepEqual(
    g.map((x) => [x.year, x.posts.length]),
    [
      [2026, 2],
      [2024, 1],
    ],
  );
});

test("monthUrl maps a post URL to its old month-only URL", () => {
  assert.equal(monthUrl("/2012/07/08/some-slug/"), "/2012/07/some-slug/");
});

const { read, cleanup } = buildSite();
test.after(cleanup);

const posts = (xml) => {
  const urls = postUrls(xml);
  assert.ok(urls.length > 50, "sitemap lists the posts");
  return urls;
};
const postUrls = (xml) =>
  [
    ...xml.matchAll(
      /<loc>https:\/\/www\.fdaanc\.org(\/\d{4}\/[^<\s]*)\s*<\/loc\s*>/g,
    ),
  ].map((m) => decodeURIComponent(m[1]));

test("every page declares its language on <html>, not <body>", () => {
  assert.match(read("index.html"), /<html lang="zh-Hans">/);
  assert.doesNotMatch(read("index.html"), /<body[^>]*lang=/);
  const langs = new Set(
    posts(read("sitemap.xml")).map(
      (u) => read(`${u.slice(1)}index.html`).match(/<html lang="([^"]+)"/)?.[1],
    ),
  );
  assert.deepEqual([...langs].sort(), ["en", "zh-Hans"]);
});

test("pages carry a description, Open Graph tags and absolute og:image", () => {
  for (const page of ["index.html", "bylaw/index.html", "archive/index.html"]) {
    const html = read(page);
    assert.match(html, /<meta name="description" content="[^"]{20,}"/, page);
    assert.match(html, /<meta property="og:title" content="[^"]+"/, page);
    assert.match(html, /<meta property="og:image" content="https:\/\//, page);
  }
});

test("home page has valid Organization JSON-LD; other pages don't", () => {
  const m = read("index.html").match(/ld\+json">([\s\S]*?)<\/script>/);
  assert.equal(JSON.parse(m[1])["@type"], "Organization");
  assert.doesNotMatch(read("bylaw/index.html"), /ld\+json/);
});

test("pinch-zoom is not disabled", () => {
  assert.doesNotMatch(read("index.html"), /user-scalable|maximum-scale/);
});

test("duplicate listing pages are noindex, the first page is not", () => {
  assert.match(read("page/2/index.html"), /noindex,follow/);
  assert.doesNotMatch(read("index.html"), /noindex/);
});

test("redirect stubs use an absolute canonical; only the ones sent to the home page are noindex", () => {
  const equivalent = read("lyrics/index.html");
  assert.match(
    equivalent,
    /rel="canonical" href="https:\/\/www\.fdaanc\.org\/2013/,
  );
  assert.doesNotMatch(equivalent, /noindex/);
  assert.match(read("category/events/index.html"), /noindex/);
});

test("old month-only post URLs and the old bylaw URL redirect", () => {
  assert.match(
    read(
      "2012/07/2012-shanghai-alumni-summer-bbq-open-for-registration/index.html",
    ),
    /url=\/2012\/07\/08\/2012-shanghai-alumni-summer-bbq-open-for-registration\//,
  );
  assert.match(read("fdaanc-by-law/index.html"), /url=\/bylaw\//);
});

test("archive lists every post in the sitemap", () => {
  const archive = decodeURIComponent(read("archive/index.html"));
  for (const u of posts(read("sitemap.xml")))
    assert.ok(archive.includes(`href="${u}"`), u);
});

test("nav links the archive and the sitemap lists it", () => {
  assert.match(read("index.html"), /<a href="\/archive\/">Archive<\/a>/);
  assert.match(read("sitemap.xml"), /<loc>[^<]*\/archive\/<\/loc>/);
});

test("every @font-face sets font-display", async () => {
  const fs = await import("node:fs");
  const css = fs.readFileSync("assets/css/fonts.css", "utf8");
  const blocks = css.match(/@font-face\s*{[^}]*}/g);
  assert.ok(blocks.every((b) => /font-display:\s*swap/.test(b)));
});

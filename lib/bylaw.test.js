import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSite } from "./build-site.js";

const { read, bytes, cleanup } = buildSite();

test("Bylaw tab sits next to Home in the nav on every page", () => {
  for (const page of ["index.html", "bylaw/index.html"])
    assert.match(
      read(page),
      /<a href="\/">Home<\/a>\s*<\/li>\s*<li[^>]*>\s*<a href="\/bylaw\/">Bylaw<\/a>/,
      page,
    );
});

test("Bylaw page marks itself current, not Home, and embeds only the PDF", () => {
  const html = read("bylaw/index.html");
  assert.match(
    html,
    /<li class="current_page_item">\s*<a href="\/bylaw\/">Bylaw/,
  );
  assert.doesNotMatch(html, /current_page_item">\s*<a href="\/">Home/);
  const pdf = html.match(/<iframe[^>]*src="([^"]+\.pdf)"/)?.[1];
  assert.ok(pdf, "iframe pointing at a PDF");
  assert.match(
    html,
    new RegExp(`<a href="${pdf}"[^>]*>\\s*Download the Bylaw \\(PDF\\)`),
  );
  assert.ok(
    bytes(pdf).subarray(0, 5).toString() === "%PDF-",
    "PDF is served and valid",
  );
});

test("Bylaw is in the sitemap, and the XML declaration is the first byte", () => {
  const xml = read("sitemap.xml");
  assert.ok(xml.startsWith("<?xml"), "no leading whitespace before <?xml");
  assert.match(xml, /<loc>[^<]*\/bylaw\/<\/loc>/);
});

test.after(cleanup);

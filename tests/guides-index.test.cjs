// /guides index: the homepage "See Legal Guides" CTA must resolve, and the index
// must link every guide page that exists under app/guides.
// Run: node --import tsx --test tests/guides-index.test.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

// Guide modules compile with the classic JSX runtime (same as listing-detail.test.cjs).
global.React = React;

const ROOT = process.cwd();
const PAGE_FILE = path.join(ROOT, "app/guides/page.tsx");
const HOME_FILE = path.join(ROOT, "app/page.tsx");

function expectedGuideHrefs(topicSlugs) {
  const hrefs = [];
  const walk = (dir, parts) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (ent.name === "[topic]") {
          for (const slug of topicSlugs) hrefs.push(`/${[...parts, slug].join("/")}`);
          continue;
        }
        walk(path.join(dir, ent.name), [...parts, ent.name]);
        continue;
      }
      if (ent.name !== "page.tsx") continue;
      const href = `/${parts.join("/")}`;
      if (href !== "/guides") hrefs.push(href);
    }
  };
  walk(path.join(ROOT, "app/guides"), ["guides"]);
  return hrefs;
}

test("homepage See Legal Guides button points at /guides", () => {
  const home = fs.readFileSync(HOME_FILE, "utf8");
  assert.match(home, /href="\/guides"/);
  assert.match(home, /See Legal Guides/);
});

test("guides index links every existing guide page and stays within copy rules", () => {
  const source = fs.readFileSync(PAGE_FILE, "utf8");
  assert.equal(source.includes("\u2014"), false, "em dash in guides index source");
  assert.equal(source.includes("\u2013"), false, "en dash in guides index source");
  assert.equal(/trusted/i.test(source), false);
  assert.equal(/doineedalawyer/i.test(source), false);
  assert.equal(/before you sign/i.test(source), false);
  assert.match(source, /doineedlegaladvice\.com/);
  assert.match(source, /not legal advice/);

  const { ROUTING_GUIDES } = require("../lib/lead-routing-guides.tsx");
  const page = require("../app/guides/page.tsx");
  const html = renderToStaticMarkup(React.createElement(page.default));
  const hrefs = expectedGuideHrefs(ROUTING_GUIDES.map((guide) => guide.slug));

  assert.ok(hrefs.includes("/guides/google-business-profile"));
  assert.ok(hrefs.includes("/guides/leads"));
  assert.ok(hrefs.includes("/guides/monthly-checkup"));
  assert.ok(hrefs.includes("/guides/reviews"));
  assert.ok(hrefs.includes("/guides/leads/phone-alert"));
  assert.equal(hrefs.includes("/guides"), false);

  for (const href of hrefs) {
    assert.ok(html.includes(`href="${href}"`), `missing link ${href}`);
  }

  assert.match(html, /Legal Guides/);
  assert.match(html, /data-guides-disclaimer/);
  assert.match(html, /This is not legal advice/);
  assert.equal(html.includes("\u2014"), false, "em dash in rendered guides index");
  assert.equal(html.includes("\u2013"), false, "en dash in rendered guides index");
  assert.equal(/trusted/i.test(html), false);
  assert.equal(/doineedalawyer/i.test(html), false);
  assert.equal(/before you sign/i.test(html), false);

  const robots = page.metadata.robots;
  assert.equal(robots.index, false);
  assert.equal(robots.follow, true);
  assert.equal(page.metadata.alternates.canonical, "/guides");
});

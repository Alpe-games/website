import { test } from "node:test";
import assert from "node:assert/strict";
import { urlFor, inspect, check, sitemap } from "./build.mjs";

test("urlFor maps files to clean URLs", () => {
  assert.equal(urlFor("index.html"), "https://alpe.games/");
  assert.equal(urlFor("legend/index.html"), "https://alpe.games/legend");
  assert.equal(urlFor("press.html"), "https://alpe.games/press");
  assert.equal(urlFor("a/b/index.html"), "https://alpe.games/a/b");
});

test("inspect reads canonical and robots regardless of attribute order", () => {
  const r = inspect(`<link href="https://alpe.games/x" rel="canonical"><meta content="NoIndex, follow" name="robots">`);
  assert.deepEqual(r, { noindex: true, canonical: "https://alpe.games/x" });
  assert.deepEqual(inspect(`<meta name="robots" content="index, follow">`), { noindex: false, canonical: null });
});

test("check accepts canonical pages and skips noindex ones", () => {
  const { indexable, errors } = check([
    { file: "index.html", html: `<link rel="canonical" href="https://alpe.games/">` },
    { file: "draft/index.html", html: `<meta name="robots" content="noindex">` },
  ]);
  assert.deepEqual(errors, []);
  assert.deepEqual(indexable, ["https://alpe.games/"]);
});

test("check fails a page that is neither canonical nor noindex", () => {
  const { errors } = check([{ file: "new/index.html", html: "<title>New</title>" }]);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /no <link rel="canonical">/);
});

test("check fails a canonical that doesn't match the served path", () => {
  const { errors } = check([{ file: "legend/index.html", html: `<link rel="canonical" href="https://alpe.games/boss-rush">` }]);
  assert.match(errors[0], /served at https:\/\/alpe\.games\/legend/);
});

test("sitemap lists the URLs", () => {
  assert.match(sitemap(["https://alpe.games/"]), /<loc>https:\/\/alpe\.games\/<\/loc>/);
});

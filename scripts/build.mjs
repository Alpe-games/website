// Build step for the static site. No dependencies: runs on Vercel and in CI with plain Node.
//
// 1. Finds every HTML page under public/.
// 2. Checks each one: a page is either indexable (has a canonical URL matching its path)
//    or explicitly kept out of search engines (<meta name="robots" content="noindex">).
//    Anything else fails the build, so a page can't silently go missing from the sitemap.
// 3. Writes public/sitemap.xml with the indexable pages.
//
// Usage:
//   node scripts/build.mjs           check pages and write the sitemap
//   node scripts/build.mjs --pages   print every page as JSON (used by the Lighthouse CI matrix)

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const SITE = "https://alpe.games";
const ROOT = fileURLToPath(new URL("../public/", import.meta.url));

/** All .html files under dir, as sorted POSIX paths relative to dir. */
export function findPages(dir) {
  const out = [];
  const walk = (d) => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const full = join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".html")) out.push(relative(dir, full).split(sep).join("/"));
    }
  };
  walk(dir);
  return out.sort();
}

/** Public URL a file is served at (Vercel cleanUrls, no trailing slash). */
export function urlFor(file) {
  const path = file.replace(/(^|\/)index\.html$/, "").replace(/\.html$/, "").replace(/\/$/, "");
  return path ? `${SITE}/${path}` : `${SITE}/`;
}

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) out[m[1].toLowerCase()] = m[3] ?? m[4];
  return out;
}

/** Reads the robots directive and canonical URL from a page's HTML. */
export function inspect(html) {
  const tags = (name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((m) => attrs(m[0]));
  const robots = tags("meta").find((a) => (a.name || "").toLowerCase() === "robots");
  const canonical = tags("link").find((a) => (a.rel || "").toLowerCase().split(/\s+/).includes("canonical"));
  return {
    noindex: /\bnoindex\b/i.test(robots?.content || ""),
    canonical: canonical?.href ?? null,
  };
}

/** Validates pages; returns { indexable: [url], errors: [string] }. */
export function check(pages) {
  const indexable = [];
  const errors = [];
  for (const { file, html } of pages) {
    const { noindex, canonical } = inspect(html);
    if (noindex) continue;
    const expected = urlFor(file);
    if (!canonical) errors.push(`${file}: no <link rel="canonical">. Add one (${expected}) or mark the page noindex.`);
    else if (canonical !== expected) errors.push(`${file}: canonical is ${canonical}, but the page is served at ${expected}.`);
    else indexable.push(expected);
  }
  return { indexable, errors };
}

export function sitemap(urls) {
  const body = urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function main() {
  const files = findPages(ROOT);
  if (process.argv.includes("--pages")) {
    console.log(JSON.stringify(files));
    return;
  }
  const { indexable, errors } = check(files.map((file) => ({ file, html: readFileSync(join(ROOT, file), "utf8") })));
  if (errors.length) {
    for (const e of errors) console.error(`✗ ${e}`);
    process.exit(1);
  }
  writeFileSync(join(ROOT, "sitemap.xml"), sitemap(indexable));
  console.log(`sitemap.xml: ${indexable.length} of ${files.length} pages (the rest are noindex)`);
  for (const u of indexable) console.log(`  ${u}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();

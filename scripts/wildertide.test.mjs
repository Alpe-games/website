import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { check, SITE } from "./build.mjs";

const publicRoot = new URL("../public/", import.meta.url);
const read = (file) => readFileSync(new URL(file, publicRoot), "utf8");
const home = read("index.html");
const page = read("wildertide/index.html");
const route = new URL("/wildertide", SITE);

function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, "gi"))].map(([, attributes]) =>
    Object.fromEntries([...attributes.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
      .map(([, key, doubleQuoted, singleQuoted]) => [key.toLowerCase(), doubleQuoted ?? singleQuoted]))
  );
}

function localResource(reference, base) {
  const url = new URL(reference, base);
  assert.equal(url.origin, route.origin, `${reference} must be served by Alpe Games`);
  const file = new URL(`.${url.pathname}`, publicRoot);
  const info = statSync(file, { throwIfNoEntry: false });
  assert.ok(info?.isFile() && info.size > 0, `${reference} must resolve to a nonempty file at ${url.pathname}`);
  return url;
}

test("Wildertide uses the clean route from the Alpe Games blog", () => {
  const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  assert.equal(config.cleanUrls, true);
  assert.equal(config.trailingSlash, false);
  assert.deepEqual(check([{ file: "wildertide/index.html", html: page }]), {
    indexable: [route.href],
    errors: [],
  });
  for (const file of ["blog/index.html", "blog/learning-to-read-the-sea/index.html"]) {
    assert.ok(tags(read(file), "a").some(({ href }) => href === route.pathname),
      `${file} must link to ${route.pathname}`);
  }
  assert.ok(tags(page, "a").some(({ href }) => href === "/#game"));
  assert.ok(tags(home, "[a-z][\\w-]*").some(({ id }) => id === "game"));
});

test("Wildertide resources resolve locally from the clean route", () => {
  const resourceLinks = tags(page, "link").filter(({ rel }) => rel !== "canonical");
  const scripts = tags(page, "script").filter(({ src }) => src);
  const images = tags(page, "img");
  for (const reference of [
    ...resourceLinks.map(({ href }) => href),
    ...scripts.map(({ src }) => src),
    ...images.map(image => image.src ?? image["data-src"]),
    ...images.flatMap(image => {
      const variants = image.srcset ?? image["data-srcset"];
      return variants ? variants.split(",").map(entry => entry.trim().split(/\s+/)[0]) : [];
    }),
  ]) {
    localResource(reference, route);
  }

  for (const { href } of resourceLinks.filter(({ rel }) => rel === "stylesheet")) {
    const stylesheet = new URL(href, route);
    const css = read(`.${stylesheet.pathname}`);
    for (const [, quoted, bare] of css.matchAll(/url\(\s*(?:(?:["'])([^"']+)["']|([^\s)]+))\s*\)/gi)) {
      const reference = quoted ?? bare;
      if (!reference.startsWith("#")) localResource(reference, stylesheet);
    }
  }

  const socialImage = tags(page, "meta").find(({ property }) => property === "og:image");
  assert.ok(socialImage?.content, "Expected a social image");
  localResource(socialImage.content, route);
});

test("B50 navigation actions reach sections with unique fragment targets", () => {
  for (const [label, target] of [
    ["Open the chest", "#the-game"],
    ["Take the helm", "#helm"],
    ["Read the captain’s log", "#captains-log"],
    ["Back to top", "#top"],
  ]) {
    const action = [...page.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)]
      .find(([, contents]) => contents.replace(/<[^>]*>/g, "").trim().startsWith(label));
    assert.ok(action, `Missing action: ${label}`);
    assert.equal(tags(action[0], "a")[0].href, target, label);
  }

  const elements = tags(page, "[a-z][\\w-]*");
  for (const { href } of tags(page, "a").filter(({ href }) => href?.startsWith("#"))) {
    assert.equal(elements.filter(({ id }) => id === href.slice(1)).length, 1, href);
  }
});

test("B50 motion and coin inspection controls have their entry points", () => {
  const buttons = tags(page, "button");
  const dialog = tags(page, "dialog").find(({ id }) => id === "inspect");
  assert.ok(buttons.some(({ id, type, "aria-label": label }) =>
    id === "motion" && type === "button" && label === "Pause motion"));
  assert.ok(buttons.some(({ id, "aria-haspopup": popup }) => id === "look" && popup === "dialog"));
  assert.ok(dialog, "Missing inspection dialog");
  assert.ok(buttons.some(({ "aria-label": label }) => label === "Close inspection"));
  assert.ok(buttons.some(({ "aria-label": label }) => label === "Turn left"));
  assert.ok(buttons.some(({ "aria-label": label }) => label === "Turn right"));
  assert.match(page, /<button\b[^>]*>\s*Reset view\s*<\/button>/);
  assert.ok(tags(page, "canvas").some(({ tabindex }) => tabindex === "0"));
  const externalScripts = tags(page, "script").filter(({ src }) => src);
  assert.deepEqual(externalScripts.map(({ src }) => src), [
    "/wildertide/motion.js",
    "/wildertide/inspect.js",
  ]);
  const inspectionScript = localResource("/wildertide/inspect.js", route);
  const meshImport = read("wildertide/inspect.js").match(/import\(['"](\.\/mesh\.js)['"]\)/);
  assert.ok(meshImport, "Expected the coin mesh to load on demand");
  localResource(meshImport[1], inspectionScript);
});

test("The opening keeps the chest available without starting the ship or log", () => {
  const scripted = page.replace(/<noscript>[\s\S]*?<\/noscript>/gi, "");
  const images = tags(scripted, "img");
  const chest = images.find(image => image.src?.endsWith("/chest.webp"));
  assert.ok(chest?.srcset);
  assert.notEqual(chest.loading, "lazy");
  for (const name of ["swell-394", "logbook"]) {
    const image = images.find(img => img["data-src"]?.endsWith("/" + name + ".webp"));
    assert.ok(image?.["data-srcset"]);
    assert.ok(!image.src && !image.srcset);
    assert.ok(image.width && image.height);
    assert.ok(tags(page, "img").some(img => img.src === image["data-src"]));
  }
});

const entryPath = "/wildertide/captains-log/a-day-at-sea";
const entry = read(entryPath.slice(1) + "/index.html");
const media = "/media/wildertide/day-at-sea/";

test("Captain’s log links to the film without fetching its media on the landing page", () => {
  assert.ok(tags(page, "a").some(a => a.href === entryPath));
  assert.ok(!page.includes(media));
  assert.doesNotMatch(page, /Planned tech demo|Next entry/);
  assert.ok(tags(entry, "a").some(a => a.href === "/wildertide#captains-log"));
  assert.match(entry, /<video\b[^>]*\bcontrols\b/);
  assert.doesNotMatch(entry, /<video\b[^>]*\b(?:muted|autoplay)\b/);
  const [film] = tags(entry, "video");
  assert.equal(film.preload, "none");
  localResource(film.poster, route);
  assert.equal(tags(entry, "source")[0].src, media + "film.mp4");
  localResource(media + "film.mp4", route);
  const [track] = tags(entry, "track");
  assert.equal(track.kind, "captions");
  assert.match(read(localResource(track.src, route).pathname.slice(1)), /^WEBVTT/);
  assert.ok(entry.includes("Music and sea ambience generated with OpenAI Sound, edited and mixed for Wildertide by Alpe Games."));
});

test("All 17 stills have lightweight previews and full-size links without JavaScript", () => {
  const links = tags(entry, "a").map(a => a.href);
  const images = tags(entry, "img");
  for (let i = 1; i <= 17; i++) {
    const base = media + String(i).padStart(2, "0");
    assert.ok(links.includes(base + ".webp"));
    assert.ok(images.some(img => img.src === base + "-800.webp" && img.loading === "lazy"));
    localResource(base + ".webp", route);
    localResource(base + "-800.webp", route);
  }
});

# alpe.games

Site for Alpe, a tiny independent game studio. Plain static HTML, no dependencies. Everything that is served lives in `public/`; the rest of the repo (scripts, CI, config) is never deployed.

## Build

`node scripts/build.mjs` is the only build step (Vercel runs it on every deploy). It finds every HTML page in `public/` and fails if a page is neither indexable with a `<link rel="canonical">` matching its URL, nor explicitly hidden with `<meta name="robots" content="noindex">`. Then it writes `public/sitemap.xml` (generated, not committed). So a new page can't silently miss the sitemap, and a wrong canonical can't ship.

- `node --test scripts/*.test.mjs` checks the build and the Wildertide route.
- `node scripts/build.mjs --pages` prints the page list as JSON (used by CI).

## Files in `public/`

| File | What it is |
| --- | --- |
| `index.html`, `home.css`, `home.js` | Animated Alpine home. The scene follows the system colour scheme until the visitor chooses day or night. The choice is saved locally as `alpe-theme`. Reduced motion skips the intro and ambient motion. |
| `brand/` | Home-specific favicon, app icons, manifest and social preview. The other pages keep their existing assets. |
| `wildertide/` | Wildertide at `/wildertide`, linked from the blog. The four sections use local CSS, sea motion, coin geometry and inspection controls. The home call to action remains disabled. The Captain’s log links to `/wildertide/captains-log/a-day-at-sea`, with a one-minute film, English captions and 17 stills. Only the entry loads gallery previews. Full images and the video load on demand. |
| `blog/` | Studio blog index and individual entries. Each post has a directory with its own `index.html`. The first entry, `/blog/learning-to-read-the-sea`, includes a silent film with captions and a text alternative. The optional `player.js` keeps controls below the footage. |
| `studio.css`, `media/wildertide/` | Blog styling, local game artwork and footage. The Wildertide page uses its own stylesheet and responsive WebP delivery copies. Its coin geometry loads on demand. |
| `fonts/` | Self-hosted Inter, plus Source Sans 3 and Source Serif 4 in `fonts/wildertide/`. Each family includes its SIL Open Font License. |
| `favicon.svg`, `favicon.ico` | Browser tab icons; the SVG switches colours in dark mode |
| `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest` | Home-screen icons |
| `og-image.png` | 1200×630 preview image shown when the link is shared on X, Discord, Reddit, etc. |
| `legend/` | Game landing page at `/legend` (Reddit hook test). Signup form posts to Kit with the visitor's `utm_source`, `utm_campaign`, `utm_content` as custom fields; the headline switches to match `utm_content`. Config (Kit form ids, optionally one per hook; Umami id; hooks) sits at the top of the page script. No game name yet (`GAME_NAME` in the script). Own `og-image.png` |
| `privacy/` | Privacy policy at `/privacy` (newsletter via Kit, cookieless Umami, Vercel hosting). Linked from `/legend` |
| `robots.txt` | Allows everything and points to the sitemap |

The repository-level `brand/` directory contains day and night SVG and PNG logos, square avatars, covers and sharing cards. It is outside the deployed site.

At the repo root, `vercel.json` sets the build command, serves `public/`, and uses clean URLs without trailing slash, so `legend/index.html` serves at `/legend`.

## CI

`.github/workflows/lighthouse.yml` runs Lighthouse (desktop, 3 runs per page) on every push and pull request to `main`. A first job runs the build script's tests and the build (same checks as Vercel) and outputs the page list. Then each page gets its own matrix job on its own runner, so pages run in parallel without competing for CPU. New pages are picked up automatically. It warns if performance, accessibility, best practices or SEO drop below 90; the report link appears in the job log.

Lighthouse runs with reduced motion forced on, so it audits the finished page. Otherwise it would catch the intro animation halfway through and report false contrast failures on text that is still fading in.

## Deploy on Vercel

1. In Vercel: **Add New → Project**, import `alpegames/website`. Framework preset: **Other**. Build command and output directory come from `vercel.json`. Deploy.
2. In the project: **Settings → Domains**, add `alpe.games`. Add `www.alpe.games` too and set it to redirect to `alpe.games`.
3. Vercel will show "Invalid Configuration" for both: that's expected, because DNS lives on Cloudflare. Copy the values from each domain card.

## DNS on Cloudflare

In Cloudflare → `alpe.games` → **DNS → Records**, add:

| Type | Name | Content | Proxy status |
| --- | --- | --- | --- |
| A | `@` | `76.76.21.21` (or the value on Vercel's domain card) | **DNS only** (grey cloud) |
| CNAME | `www` | the value on Vercel's `www` domain card (e.g. `cname.vercel-dns.com`) | **DNS only** (grey cloud) |

- Keep the proxy **off**. The orange cloud blocks Vercel's verification and can cause redirect loops.
- Don't touch the MX and TXT records created by Email Routing: they keep `hello@alpe.games` working.
- If there is an old A or AAAA record on `@`, delete it first.

Within a few minutes Vercel marks both domains as valid and issues the HTTPS certificate. From then on, every push to `main` goes live automatically.

## Check

- https://alpe.games loads, https://www.alpe.games redirects to it.
- Run https://alpe.games through Google's Rich Results Test: it should detect the Organization data with no errors.
- Paste the URL in a post draft on X: the preview card shows `og-image.png`. If it doesn't, check it with any Open Graph preview tool.

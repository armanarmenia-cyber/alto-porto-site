# Instructions for Claude: alto porto website

You are editing the live website of **alto porto**, a restaurant at Rua de Cedofeita 333, Porto (https://altoporto.pt). Read this whole file before making any change.

## How this site works

- Pure static site: one `index.html` with inline CSS and JS. There is no build step and no framework.
- Hosted on **Netlify**, which auto-deploys from the `main` branch of this GitHub repo. Every push goes live in about 30 seconds.
- The person you are helping pushes changes with **GitHub Desktop** (Commit, then Push). You only edit the files. Never run `git push`, never ask for tokens or passwords.
- Always tell the person to **Pull** (Fetch origin) in GitHub Desktop before starting. The admin page commits to this repo too, so the local copy can be out of date.

## Files

| Path | What | Can you edit it? |
|---|---|---|
| `index.html` | The whole page: markup, styles, scripts | Yes, carefully |
| `data/site.json` | Menu, opening hours, contact details | Yes, but see "Menu and hours" below |
| `photos/` | Site photos | Yes (add, replace) |
| `og-image.jpg` | Preview image for links shared on WhatsApp, Facebook etc. | Yes |
| `Costigue.ttf` | Brand font | **No** |
| `llms.txt` | Plain-text summary for AI search engines | Keep in sync if you change menu/hours/contact by hand |
| `robots.txt`, `sitemap.xml` | SEO | Only if asked |
| `admin/` | Team admin page (password protected) | **No** |
| `netlify/functions/` | Backend of the admin page | **No** |
| `netlify.toml` | Hosting config | **No** |

## Menu and hours

- Menu, hours and contact live in `data/site.json`. The page reads that file on load. **Do not hardcode menu items or hours into `index.html`.**
- The easiest way for the team to change the menu or hours is the admin page at https://altoporto.pt/admin (no Claude needed). Suggest it if the person only wants a menu or hours change.
- If you do edit `site.json` by hand: keep the exact structure (`menu.dinner[]`, `menu.brunch[]`, each group has `title`, `chapter` (dinner only) and `items[]` with `name` and `price` as strings). Keep it valid JSON. Then update the matching sections in `llms.txt`.
- Dish names are **lowercase**, in the style `roasted sweetheart cabbage, tofu cream, feta & sesame`. Prices are numbers without the euro sign (`"18"`).

## Page structure (`index.html`)

Sections in order: `hero` (big photo, Travellers' Choice badge, "reserve a table"), `#christmas` (temporary, hides itself after 25 Dec 2026; delete it after that), `#story` (statement), quote band, `#menu` (dinner / brunch tabs, rendered by JS from site.json), wine note with link to `/wine-list.pdf`, `#scent` (Zielinski & Rozen), `#gallery` (photos), Instagram block ("lately"), footer with hours, contact and Tripadvisor badges.

- Elements with a `data-hours` attribute are filled from `site.json` by JS. Do not type hours into them.
- The Instagram block (`#instaGrid`) shows 4 photos from `photos/` that link to @alto.porto. The old WordPress feed (wp.altoporto.pt) was removed in Dec 2026 because that server went down. For live posts, set `BEHOLD_FEED_ID` in the script under the grid to a Behold JSON feed ID (behold.so); if the feed fails, the 4 photos stay.
- Elements with `data-hide-after="<ISO date>"` are removed by JS after that date (used for seasonal blocks).
- The `<head>` contains JSON-LD structured data (Restaurant schema, and a Menu schema filled by JS). If you change address, phone, email or booking link, update the JSON-LD too.

## Brand rules (do not break these)

- The name is always lowercase: **alto** / **alto porto**. Never "Alto" or "ALTO" in visible text.
- Positioning: "New Classic", relaxed upscale. **Not** heavy, formal or "Michelin". Keep copy short, warm and simple.
- Fonts: `Costigue` (brand, headings), `Inter` (body, light 300), `Cormorant Garamond` italic 300 (small accents only). Do not add new fonts.
- Colours (CSS variables in `:root`): `--ink #1a1612`, `--paper #ece3d0`, `--wine #bd3a26` (terracotta accent), `--gold #c39870`, `--gold-soft #e8b87a`. Use the variables, do not invent new colours.
- Do not use em dashes or en dashes in visible copy.

## Photos

- Put new photos in `photos/`. Resize before adding: about 2000px on the long side, JPEG, under ~500 KB. Use simple file names without spaces (`14.jpg`).
- `.gitignore` blocks everything in `photos/` except the files listed there. For every new photo, add a line like `!photos/14.jpg` to `.gitignore`, or it will never reach GitHub and the site will show a broken image.
- Always fill in a meaningful `alt` text.

## Before you finish

1. Open `index.html` locally (or describe what changed) and check the page still works on mobile: the hero "reserve a table" button must be visible without scrolling.
2. Make sure you did not touch `admin/`, `netlify/`, `Costigue.ttf` or the Instagram iframe.
3. Give the person a one-line summary they can use as the commit message in GitHub Desktop, then tell them to press **Commit to main** and **Push origin**.
4. If something breaks after deploy, the fix is to revert the last commit in GitHub Desktop (History, right-click the commit, Revert) and push again.

## Contacts

- Phone / WhatsApp: see `data/site.json` → `contact`
- Booking: TheFork widget link in `data/site.json` → `contact.booking_url`
- Owner: Arman. Ask him before big structural changes (new sections, removing sections, changing the hero).

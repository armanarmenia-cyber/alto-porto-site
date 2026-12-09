# alto porto — website

Static single-page site for **alto porto**, the restaurant at Rua de Cedofeita, 333, Porto.

## Stack

- Pure static HTML / CSS / vanilla JS — no build step.
- Hosted on **Netlify** (auto-deploys from this repo on every push to `main`).
- Editable content lives in `data/site.json` — the page fetches it on load.

## Files

| Path             | What                                                 |
|------------------|------------------------------------------------------|
| `index.html`     | The page itself — markup, styles, scripts inline.    |
| `data/site.json` | All editable content (menu, hours, contact).         |
| `Costigue.ttf`   | Brand display font.                                  |
| `robots.txt`     | Search-engine crawl rules.                           |
| `sitemap.xml`    | Sitemap for Google.                                  |
| `netlify.toml`   | Hosting / cache / header config.                     |

## How to edit the menu

Two ways:

1. **Admin page** at `/admin` — paste the menu, change hours, save → site updates in ~30 seconds.

> Editing the site with Claude? Read `CLAUDE.md` first.
2. **Directly edit `data/site.json`**, commit, push. Netlify redeploys in ~30 seconds.

## How to edit other things

Right now the brand statement, chef quote, wine note, gallery, and Instagram tiles are still hard-coded in `index.html`. They will move into `data/site.json` in a later iteration.

## Local preview

Open `index.html` in a browser, but use a tiny local web server so `fetch()` works:

```bash
cd site
python3 -m http.server 8000
# then open http://localhost:8000
```

(Opening as `file://...` will fail to load `data/site.json` due to browser security.)

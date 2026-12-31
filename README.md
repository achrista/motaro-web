# Motaro website and help

Public site for Motaro: product page, help articles and the AI help. The site text is German.

- `content/` start page, imprint, privacy notice, pictures and one Markdown file per help article
- `static/` styles, scripts and the self-hosted Inter font
- `build.mjs` builds everything into `docs/`, which GitHub Pages can serve (branch `main`, folder `/docs`)
- `server/` Cloudflare Worker that holds the API key and answers questions from the help articles
- `docs/hilfe/hilfe.json` all articles as data, for showing the same help inside Motaro

This repository is public. Never add API keys, real estimates, customer data, licensed price data or internal addresses, including in pictures.

## Build and check

Needs Node 22 or newer, no packages.

    node build.mjs
    node tools/check-terms.mjs path/to/Texts.de.txt   # bold labels must exist in Motaro
    cd server && npm ci && npm test                   # uses a stand-in for the Anthropic API

Commit `docs/` together with the change. Help links have the form `hilfe/?ort=estimate&frage=...`; `ort` is the area in Motaro.

## Turn on the AI help

Until this is done, the help page searches the articles in the browser only.

1. Create an API key in the Claude Console and set a monthly spend limit there.
2. In `server/`: `npx wrangler login`, `npx wrangler deploy`, `npx wrangler secret put ANTHROPIC_API_KEY`.
3. Put the address of the worker in `site.json` as `"ai"`, run `node build.mjs`, commit. This also adds the AI section to the privacy notice.

Allowed origins, model and daily limit are in `server/wrangler.jsonc`. Questions are not logged, only counts and token numbers.

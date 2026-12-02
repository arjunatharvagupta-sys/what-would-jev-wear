# What Would Jev Wear?

WWJW — "What would Jesus do?", but for your closet.

Type the occasion. Type your outfits. Wear the right thing.

A mobile-first, fashion-editorial web app that uses [Jev](https://docs.typesafe.ai) —
TypeSafe AI's System One decision model — to pick the best of 2–5 outfits for an
occasion. One API call per evaluation: every question (winner, per-dimension
scores, mismatch flags, issue-item classification) is asked atomically in
parallel and composed deterministically in code. No generated prose anywhere.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5213 (or 5173 if free)
```

The dev server proxies `/ask` (and legacy `/api/*`) to `api.typesafe.ai`, so the
browser never hits TypeSafe's CORS allowlist during development.

## The API key

The app always POSTs to the relative `/ask` route:

- **Development** — Vite's dev proxy forwards `/ask` to TypeSafe, forwarding the
  browser's own `Authorization` header. The key is resolved in
  `src/lib/config.ts` in this order: `window.__TYPESAFE_CONFIG__.apiKey`, then
  `VITE_TYPESAFE_API_KEY`, then `HARDCODED_API_KEY` at the top of `config.ts`.
  Paste your key into `HARDCODED_API_KEY` (or use 1/2) and dev is live.
- **here.now** — `.herenow/proxy.json` (published with the site) forwards `/ask`
  to `api.typesafe.ai/v1/systemone` and injects
  `Authorization: Bearer ${TYPESAFE_API_KEY}` **server-side** from your here.now
  Variables. The browser sends no auth header and never sees the key; TypeSafe's
  CORS allowlist never comes into play. Set `TYPESAFE_API_KEY` in your here.now
  Variables once and every deploy just works.

Note: the local dev key still ships inside the static bundle (deliberate, per
the original design), but it is **not used** on here.now — the proxy's
server-side variable is.

## Deploy to here.now

```bash
npm run build      # outputs dist/, including .herenow/proxy.json
zip -r what-would-jev-wear.zip .   # from inside dist/
```

Publish the zip's contents with `index.html` at the site root, **preserving the
hidden `.herenow/` folder**, and publish as an authenticated/owned site (here.now
disables proxy routes on anonymous sites). The `/ask` route is rate-limited to
20 requests/hour/IP by the manifest.

For other hosts: Netlify/Vercel/Cloudflare can use `public/_redirects` and
`vercel.json`, which map `/api/* → https://api.typesafe.ai/*`. Any host without
a same-origin proxy will hit TypeSafe's CORS allowlist — use a host that proxies
(such as here.now).

## Scripts

| Command          | What it does                     |
| ---------------- | -------------------------------- |
| `npm run dev`    | Vite dev server with proxy       |
| `npm run build`  | Typecheck + production bundle    |
| `npm test`       | Vitest unit suites (30 tests)    |
| `npm run preview`| Serve the production build       |

## How the decision works

- **State**: one structured object — `occasion` (event, dress code, location,
  weather context, vibe) and `outfits[]` with ids, labels, descriptions.
- **Questions** (all in one `POST /v1/systemone`):
  - `winner` — Choice over outfit ids
  - `fit_{id}` / `dress_{id}` — 0–5 Scores (occasion fit, dress code)
  - `weather_{id}` / `vibe_{id}` — 0–4 Scores (context, requested vibe)
  - `flag_{id}` — Noul: obvious internal mismatch?
  - `issue_{id}` — Choice: which category clashes (shoes, outerwear, …, none)
- **Composition** (`src/lib/compose.ts`): weighted composite
  (occasion 0.55 · dress 0.25 · weather 0.10 · vibe 0.10, re-normalized when
  fields are absent), confidence-gated verdict ("too close to call" below 0.5),
  flag threshold 0.6.
- **Copy** (`src/lib/format.ts`): every user-facing sentence is a template
  filled from typed answers — "Best fit for this occasion." / "Fits the dress
  code cleanly." / "Potential issue: the shoes …"

## "What would you change?"

A second small `systemOne` call judges a proposed change against the winner
with two independent Nouls — does it improve fit, does it preserve the vibe —
and returns one of three verdicts: worth changing / marginal / keep it as is.

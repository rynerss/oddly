# Oddly production web build — host settings

Oddly is a single-page app (the same `index.html` serves every route).
A host can serve it with the SPA fallback below. On `https://` the browser
can install it as a PWA and reopen it offline (pass-the-phone and
seed-link play). Online rooms run on the same host through the `/api/ws`
WebSocket function (see below); offline play needs no server at all.

## Build

```sh
npm i
npm run build:web        # = expo export -p web → dist/
```

Upload the contents of `dist/` to the host root. `dist/` contains:

| Path | What it is |
|---|---|
| `index.html` | App shell — serves every route (`/`, `/play`, `/modes/...`, `/join`, ...) |
| `manifest.json` | PWA install info (name, icons, `display: standalone`) |
| `sw.js` | Offline service worker — cache-first same-origin GETs, network fallback, navigations → cached shell. Never touches WebSocket traffic. |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | PWA install icons (from `assets/icon.png`; remake with `scripts/make-pwa-icons.ps1`) |
| `favicon.ico` | Browser tab icon (generated from `assets/favicon.png`) |
| `_expo/static/js/web/*.js` | Hashed JS bundles — cache for 1 year, immutable |
| `assets/...` | Hashed fonts and sounds — cache for 1 year, immutable |
| `metadata.json` | Expo build metadata (ignore) |
| `_headers`, `_redirects`, `_routes.json` | Static-host configs (Netlify / Cloudflare Pages). Copied from `public/` automatically. |

## Host settings (exact)

- **Publish directory:** `dist/`
- **Build command (if the host builds):** `npm run build:web`
- **SPA fallback:** every path that is not a real file → serve `/index.html` with status 200. Paths to exclude: `/_expo/*`, `/assets/*`, `/manifest.json`, `/sw.js`, `/favicon.ico`, `/icon-*.png`.
- **HTTPS:** required for install and offline. Serve the site on `https://`.
- **MIME types:** `.js` → `application/javascript`, `.json` (incl. `manifest.json`) → `application/json` (`manifest.json` also accepts `application/manifest+json`), `.png` → `image/png`, `.ttf` → `font/ttf`, `.wav` → `audio/wav`, `.html` → `text/html`.
- **Cache headers:**
  - `/index.html` → `Cache-Control: no-cache, must-revalidate`
  - `/sw.js` → `Cache-Control: no-cache, must-revalidate` and `Service-Worker-Allowed: /`
  - `/manifest.json` → `Cache-Control: public, max-age=86400`
  - `/_expo/static/*` and `/assets/*` → `Cache-Control: public, max-age=31536000, immutable`
  - `/icon-*.png`, `/favicon.ico` → `Cache-Control: public, max-age=604800`

Ready-made configs are in this repo:

- **Vercel:** `vercel.json` — build + `dist` output + rewrite + headers.
- **Netlify:** `netlify.toml` — build + `dist` publish + redirect + headers. (Also `public/_redirects` + `public/_headers`, which Netlify reads from the publish dir.)
- **Cloudflare Pages:** `public/_routes.json` + `public/_headers` (copied into `dist/`). Build command `npm run build:web`, output `dist`.
- **Other hosts (Nginx, Apache, S3+CloudFront):** apply the SPA fallback and cache rules above by hand.

## Online rooms (optional but recommended)

The web build reaches the relay at, in order:

1. `EXPO_PUBLIC_MULTIPLAYER_URL` — baked in at build time. For production set it **before** `npm run build:web`, e.g. `EXPO_PUBLIC_MULTIPLAYER_URL=wss://game.example.com`. Then rebuild.
2. Otherwise, on an `https://` page it defaults to `wss://<same-host>/api/ws`.

The deployed build serves the relay from the same origin: `api/ws.ts` is a
Vercel Function (Node `ws`) that exports the shared handler in
`server/src/handler.ts`. `api/health.ts` answers `GET /api/health`.
A socket lasts at most 300 seconds on the Hobby plan, so the client pings
every 25 seconds and reconnects with its guest token to resume its seat.

GitHub Pages / Netlify / Cloudflare Pages cannot hold a WebSocket function.
For those, run the relay as its own process and set
`EXPO_PUBLIC_MULTIPLAYER_URL=wss://<relay-host>` before building:

```sh
cd server && npm i
PORT=4174 npm start        # DATABASE_URL (Neon Postgres) optional; in-memory otherwise
```

On Vercel, connect Neon (Marketplace) so `DATABASE_URL` is set and rooms
survive function restarts. Without it the function keeps rooms in memory
for as long as it stays warm.

- Health: `GET /api/health` → `{"ok":true}` (local server: `/health`).
- WebSocket endpoint: `wss://<host>/api/ws` on Vercel; `wss://<host>/` for the standalone server.
- Do not cache WebSocket traffic. The service worker never intercepts it.

## Build-time env (all optional, public values only)

| Variable | Use |
|---|---|
| `EXPO_PUBLIC_MULTIPLAYER_URL` | `wss://...` relay address. Leave unset on `https://` to use the same-host `/api/ws` default. Do **not** set it to `ws://localhost:4174` in a production build. |
| `DATABASE_URL` | Neon Postgres connection string (Vercel Marketplace sets this). Optional; without it rooms live in memory. |
| `EXPO_PUBLIC_DONATE_PAYSTACK_URL` | Donation link (defaults in code). |
| `EXPO_PUBLIC_DONATE_NOWPAYMENTS_URL` | Donation link (defaults in code). |
| `EXPO_PUBLIC_DONATE_CURRENCY` | Donation display currency. |

## Verify after deploy

1. Open `https://<your-host>/` — home loads, no “Maximum update depth” error.
2. Open a deep page, e.g. `https://<your-host>/modes/gatherings` — loads the same app (SPA fallback).
3. `https://<your-host>/manifest.json` returns JSON; `.../sw.js` returns JavaScript.
4. In Chrome/Edge: install prompt appears (**Install app** / **Add to Home Screen**). After install, open the app offline — pass-the-phone play still works.

# Oddly production web build — host settings

Oddly is a single-page app (the same `index.html` serves every route).
A host can serve it with the SPA fallback below. On `https://` the browser
can install it as a PWA and reopen it offline (pass-the-phone and
challenge-link play). There is no online play and no account: one phone, passed around.

## Build

```sh
npm i
npm run build:web        # = expo export -p web → dist/
```

Upload the contents of `dist/` to the host root. `dist/` contains:

| Path | What it is |
|---|---|
| `index.html` | App shell — serves every route (`/`, `/play`, `/modes/...`, ...) |
| `manifest.json` | PWA install info (name, icons, `display: standalone`) |
| `sw.js` | Offline service worker — cache-first same-origin GETs, network fallback, navigations → cached shell. |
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

## Build-time env (all optional, public values only)

| Variable | Use |
|---|---|
| `EXPO_PUBLIC_DONATE_PAYSTACK_URL` | Donation link (defaults in code). |
| `EXPO_PUBLIC_DONATE_NOWPAYMENTS_URL` | Donation link (defaults in code). |
| `EXPO_PUBLIC_DONATE_CURRENCY` | Donation display currency. |

## Verify after deploy

1. Open `https://<your-host>/` — home loads, no “Maximum update depth” error.
2. Open a deep page, e.g. `https://<your-host>/modes/gatherings` — loads the same app (SPA fallback).
3. `https://<your-host>/manifest.json` returns JSON; `.../sw.js` returns JavaScript.
4. In Chrome/Edge: install prompt appears (**Install app** / **Add to Home Screen**). After install, open the app offline — pass-the-phone play still works.

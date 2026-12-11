# Payments — donations only (Paystack + NOWPayments)

Oddly is **completely free**: every mode, every pack, every seat count (up to the
lanes' maximums of 2 / 8 / 20). There is no paywall, no subscription, no account.

Support is funded by **optional, one-time tips** through two plain external
links. Nothing a tipper does can unlock or re-lock anything in the game — the
donation buys a thank-you and nothing else, so there is no entitlement to grant
or revoke, and therefore **no API integration, no webhooks, no secret keys in
the app, and no backend**.

## How it works

`src/platform/donationsCore.ts` holds two public donation links (used verbatim,
with no templating or prefill), read from Expo public env vars at build time:

| Env var | Purpose |
|---|---|
| `EXPO_PUBLIC_DONATE_PAYSTACK_URL` | Paystack (fiat: card / bank / USSD / mobile money) |
| `EXPO_PUBLIC_DONATE_NOWPAYMENTS_URL` | NOWPayments (crypto) |

The **Support screen** (`src/app/support.tsx`) is just title/body plus two large
buttons — **Tip with Paystack** and **Tip with NOWPayments** — that open the
configured links in the browser. There is no amount or email form in the app:
each provider's own page collects the amount and any details itself.

## Setting up Paystack

1. Create a Paystack account and a **Payment Page** (dashboard → *Payment Pages*)
   — or use a static payment link. Set the currency and, if the page supports a
   custom amount, leave the amount editable on Paystack's page.
2. Copy the public page URL.
3. Set `EXPO_PUBLIC_DONATE_PAYSTACK_URL` to that URL in `.env` (see `.env.example`),
   or leave it unset to use the shipped live link.

## Setting up NOWPayments

1. Create a NOWPayments account and a **donation / invoice link** for the
   campaign.
2. Copy the public link (e.g. `https://nowpayments.io/donation?...`).
3. Set `EXPO_PUBLIC_DONATE_NOWPAYMENTS_URL` in `.env`, or leave it unset to use
   the shipped live link.

## Why no API integration, no webhooks?

Because donations don't gate anything, the app never needs to know whether a
payment succeeded: no verification endpoint, no webhook signature checks, no
secret keys shipping in the bundle. Both providers handle receipts, refunds and
chargebacks on their own pages. If that ever changes (e.g. selling packs again),
the correct shape is a small server-side service holding the keys — never the
app binary. See the git history / `docs/CUTS.md` for the earlier subscription design.

## Testing locally

```bash
# .env (copy from .env.example) — optional; defaults are the live links
EXPO_PUBLIC_DONATE_PAYSTACK_URL=https://paystack.com/pay/oddly-test
EXPO_PUBLIC_DONATE_NOWPAYMENTS_URL=https://nowpayments.io/payment/?iid=42

npm test   # src/platform/donations.test.ts covers the link defaults + overrides
```

Env vars are inlined at build time by Expo — rebuild/restart the dev server
after changing them.

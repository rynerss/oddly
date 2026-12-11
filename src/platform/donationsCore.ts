/**
 * Pure donation link config — no React Native imports, so it is unit-testable
 * with plain `node --test` (see donations.test.ts). The app-facing module
 * `donations.ts` re-exports this file and adds `openDonationLink`.
 *
 * The game itself is completely free; supporters can optionally send a
 * one-time tip via plain clickable links: Paystack (fiat: card / bank / USSD /
 * mobile money) or NOWPayments (crypto). There is no amount/email form, no
 * prefill templating, no API integration, no webhooks, and no secret keys in
 * the app — each provider's page collects the amount and details itself.
 *
 * Env (optional overrides; defaults are the live links below):
 *   EXPO_PUBLIC_DONATE_PAYSTACK_URL    default https://paystack.shop/pay/fottidjbir
 *   EXPO_PUBLIC_DONATE_NOWPAYMENTS_URL default NOWPayments donation widget URL
 */

export type DonationProviderId = 'paystack' | 'nowpayments';

export interface DonationProvider {
  id: DonationProviderId;
  /** Public donation link opened in the browser, or '' when not configured. */
  url: string;
}

export interface DonationConfig {
  providers: DonationProvider[];
}

export interface DonationEnv {
  paystackUrl?: string;
  nowpaymentsUrl?: string;
}

const NOWPAYMENTS_DONATION_URL =
  'https://nowpayments.io/donation?api_key=cf09178f-8e90-4197-a7d7-9e666909d10b';

const PAYSTACK_DONATION_URL = 'https://paystack.shop/pay/fottidjbir';

const providerFromUrl = (id: DonationProviderId, url: string): DonationProvider => ({ id, url });

/** Build a config from env-like values (defaults to process.env). */
export function createDonationConfig(env: DonationEnv = {}): DonationConfig {
  if (!env.paystackUrl && !env.nowpaymentsUrl) {
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
    env = {
      paystackUrl: proc?.env?.EXPO_PUBLIC_DONATE_PAYSTACK_URL,
      nowpaymentsUrl: proc?.env?.EXPO_PUBLIC_DONATE_NOWPAYMENTS_URL,
    };
  }
  return {
    providers: [
      providerFromUrl('paystack', env.paystackUrl?.trim() ? env.paystackUrl : PAYSTACK_DONATION_URL),
      providerFromUrl('nowpayments', env.nowpaymentsUrl?.trim() ? env.nowpaymentsUrl : NOWPAYMENTS_DONATION_URL),
    ],
  };
}

/** The app's live config, read from EXPO_PUBLIC_* env vars at build time. */
export const config: DonationConfig = createDonationConfig();

export function getProvider(
  id: DonationProviderId,
  cfg: DonationConfig = config,
): DonationProvider {
  return cfg.providers.find((provider) => provider.id === id) ?? cfg.providers[0];
}

export function anyDonationConfigured(cfg: DonationConfig = config): boolean {
  return cfg.providers.some((provider) => provider.url.length > 0);
}

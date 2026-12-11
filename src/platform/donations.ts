/**
 * Donations — the game itself is completely free; supporters can optionally
 * send a one-time tip by tapping a plain link: Paystack (fiat: card / bank /
 * USSD / mobile money) or NOWPayments (crypto). No amount/email form, no
 * templating, no API keys or secrets in the app — each provider's page
 * collects the amount and details itself. See PAYMENTS.md.
 *
 * Env (optional overrides; defaults are the live links in donationsCore):
 *   EXPO_PUBLIC_DONATE_PAYSTACK_URL
 *   EXPO_PUBLIC_DONATE_NOWPAYMENTS_URL
 */
import { Linking, Platform } from 'react-native';

// Re-exported so screens/tests can import everything donation-related from
// '@/platform/donations' while the pure, testable logic lives in donationsCore.
export * from './donationsCore';

export async function openDonationLink(url: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      const opened = globalThis.open?.(url, '_blank', 'noopener');
      if (opened) return true;
      // Fall through to Linking below.
    }
    const supported = await Linking.canOpenURL(url).catch(() => false);
    if (supported || Platform.OS === 'web') {
      await Linking.openURL(url);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

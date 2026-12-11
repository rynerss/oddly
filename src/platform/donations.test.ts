import assert from 'node:assert/strict';
import { test } from 'node:test';

import { anyDonationConfigured, createDonationConfig, getProvider } from './donationsCore';

test('blank env falls back to the live Paystack + NOWPayments donation links', () => {
  const cfg = createDonationConfig({});
  assert.equal(getProvider('paystack', cfg).url, 'https://paystack.shop/pay/fottidjbir');
  assert.equal(
    getProvider('nowpayments', cfg).url,
    'https://nowpayments.io/donation?api_key=cf09178f-8e90-4197-a7d7-9e666909d10b',
  );
  assert.equal(anyDonationConfigured(cfg), true);
});

test('env overrides win over the defaults, links used verbatim', () => {
  const cfg = createDonationConfig({
    paystackUrl: 'https://paystack.com/pay/oddly-donate',
    nowpaymentsUrl: 'https://nowpayments.io/payment/?iid=42',
  });
  assert.equal(getProvider('paystack', cfg).url, 'https://paystack.com/pay/oddly-donate');
  assert.equal(getProvider('nowpayments', cfg).url, 'https://nowpayments.io/payment/?iid=42');
});

test('an explicit empty template is the only way to disable a provider', () => {
  const cfg = createDonationConfig({
    paystackUrl: 'https://example.com/pay',
    nowpaymentsUrl: 'https://example.com/crypto',
  });
  const disabled = { ...getProvider('paystack', cfg), url: '' };
  assert.equal(disabled.url, '');
  assert.equal(anyDonationConfigured({ providers: [disabled] }), false);
  assert.equal(anyDonationConfigured(cfg), true);
});

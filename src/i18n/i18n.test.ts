import assert from 'node:assert/strict';
import { test } from 'node:test';

import { en } from './en';
import { es } from './es';
import { localePercentComplete, translate } from './index';

test('interpolation handles multiple and missing vars', () => {
  assert.equal(translate('en', 'result.pickA', { a: 'Sam', b: 'Alex' }), 'Sam picked Alex');
  assert.equal(translate('en', 'setup.namePlaceholder', { count: 3 }), 'Player 3');
  assert.equal(translate('es', 'result.pickA', { a: 'Sam', b: 'Alex' }), 'Sam eligió a Alex');
});

test('spanish covers the whole interface', () => {
  const missing = Object.keys(en).filter((key) => !(key in es));
  assert.deepEqual(missing, [], `missing Spanish keys: ${missing.join(', ')}`);
  assert.equal(localePercentComplete('es'), 100);
});

test('no stale translation keys', () => {
  const stale = Object.keys(es).filter((key) => !(key in en));
  assert.deepEqual(stale, [], `stale Spanish keys: ${stale.join(', ')}`);
});

test('every english string is non-empty and has balanced placeholders', () => {
  for (const [key, value] of Object.entries(en)) {
    assert.ok(value.trim().length > 0, `${key} is empty`);
    const opens = (value.match(/\{\{/g) ?? []).length;
    const closes = (value.match(/\}\}/g) ?? []).length;
    assert.equal(opens, closes, `${key} has unbalanced placeholders`);
  }
});

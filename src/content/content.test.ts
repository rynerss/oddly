import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PACKS, defaultPackFor, packsForMode } from './index';
import { validatePack } from './validate';
import type { Lane, ModeId } from './types';

test('every shipped pack validates', () => {
  for (const pack of PACKS) {
    assert.deepEqual(validatePack(pack), [], `pack ${pack.id} has issues`);
  }
});

test('pack ids are unique and every pack has 30+ items', () => {
  const ids = new Set<string>();
  for (const pack of PACKS) {
    assert.equal(ids.has(pack.id), false, `duplicate pack id ${pack.id}`);
    ids.add(pack.id);
    assert.ok(pack.items.length >= 30, `${pack.id} only has ${pack.items.length} items`);
  }
});

test('Gatherings content is always family friendly', () => {
  for (const pack of PACKS) {
    if (pack.lanes.includes('gatherings')) {
      assert.equal(pack.familyFriendly, true, `${pack.id} would break the Gatherings filter`);
    }
    for (const item of pack.items) {
      assert.notEqual((item as { familyFriendly?: boolean }).familyFriendly, false, `${pack.id}/${item.id}`);
    }
  }
});

const FREE_MODES: Record<Lane, ModeId[]> = {
  couples: ['who-said-sorry-first', 'know-me'],
  friends: ['odd-one-out', 'same-question'],
  gatherings: ['odd-one-out', 'same-question'],
};

test('every free mode has a free, playable pack in its lane', () => {
  for (const [lane, modes] of Object.entries(FREE_MODES) as [Lane, ModeId[]][]) {
    for (const mode of modes) {
      const pack = defaultPackFor(mode, { familyFriendly: lane === 'gatherings' }, lane);
      assert.ok(pack, `${lane}/${mode} has no pack`);
      assert.equal(pack?.premium, false, `${lane}/${mode} would open the paywall on a free host`);
    }
  }
});

test('premium packs exist so the store and paywall have something to sell', () => {
  assert.ok(PACKS.some((pack) => pack.premium));
  assert.ok(PACKS.some((pack) => !pack.premium));
});

test('packsForMode never crosses lanes', () => {
  for (const pack of packsForMode('deeper', 'friends')) {
    assert.fail(`deeper should not be offered to friends (${pack.id})`);
  }
  assert.ok(packsForMode('deeper', 'couples').length > 0);
});

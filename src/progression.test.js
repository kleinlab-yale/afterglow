import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ITEMS, LEVEL_COUNT, getLook, getChapter, getProgressScenes, chapterForLevel, chapterEndLevel, equipItem, itemStatus, purchaseItem, recordWin,
  resetProgress, rewardForWin,
} from './progression.js';

test('the first clear pays for a repair and leaves early tailoring locked', () => {
  const first = recordWin(resetProgress(), 1, 10, 2500);
  assert.equal(first.firstWin, true);
  assert.equal(first.coins, 32);
  assert.deepEqual(
    ITEMS.filter(item => itemStatus(first.state, item) === 'available').map(({ id }) => id),
    ['fresh-patches'],
  );
  const repaired = purchaseItem(first.state, 'fresh-patches');
  assert.equal(getLook(repaired), 'patched');
  assert.equal(repaired.coins, 14);
  assert.equal(itemStatus({ ...repaired, coins: 10000 }, 'studio-tailoring'), 'locked');
  assert.equal(recordWin(repaired, 165, 0, 100).state, repaired);
});

test('the hutong lasts for 25 clears and reserves its wardrobe for everyday pieces', () => {
  let state = resetProgress();
  for (let level = 1; level < 25; level++) state = recordWin(state, level, 0, 1000).state;
  assert.equal(getChapter(state).id, 'hutong-beginnings');
  assert.equal(chapterEndLevel(getChapter(state)), 25);
  assert.equal(purchaseItem(state, 'chambray-workwear').equipped.look, 'chambray-workwear');
  assert.equal(itemStatus(state, 'studio-tailoring'), 'locked');
  assert.equal(itemStatus(state, 'wool-overcoat'), 'locked');
  state = recordWin(state, 25, 0, 1000).state;
  assert.equal(state.unlockedLevel, 26);
  assert.equal(getChapter(state).id, 'beijing-proper');
  assert.equal(getChapter(state).backdrop, 'play-beijing-roofs');
});

test('first-clear rewards fund each outfit, some accessories, and both major purchases', () => {
  const planned = new Set(['utility-tote', 'city-loafers', 'meridian', 'gold-coast-estate']);
  const purchases = ITEMS.filter(item => item.slot === 'look' || planned.has(item.id));
  assert.equal(LEVEL_COUNT, 365);
  let state = resetProgress();

  for (let level = 1; level <= LEVEL_COUNT; level++) {
    state = recordWin(state, level, 0, 1000).state;
    for (const item of purchases.filter(item => item.level === level)) {
      assert.equal(itemStatus(state, item), 'available', item.name);
      state = purchaseItem(state, item.id);
    }
  }

  assert.equal(state.owned.length, purchases.length);
  assert.equal(state.unlockedLevel, 365);
  assert.equal(state.equipped.car, 'meridian');
  assert.equal(state.equipped.home, 'gold-coast-estate');
});

test('first clears unlock and fund the rides in order alongside wardrobe purchases', () => {
  const rides = ITEMS.filter(item => item.slot === 'car').sort((a, b) => a.level - b.level);
  const rideIds = rides.map(item => item.id);
  assert.deepEqual(rideIds, ['city-bike', 'honda-civic', 'honda-pilot', 'land-rover-defender', 'meridian']);
  const wardrobe = new Set(['fresh-patches', 'utility-tote', 'chambray-workwear', 'pressed-linen', 'leather-satchel', 'manhattan-trench']);
  const purchases = ITEMS.filter(item => item.slot === 'car' || wardrobe.has(item.id));
  let state = resetProgress();

  for (let level = 1; level <= rides.at(-1).level; level++) {
    const unlock = purchases.filter(item => item.level === level);
    for (const item of unlock) assert.equal(itemStatus(state, item), 'locked', item.name);
    state = recordWin(state, level, 0, 1000).state;
    for (const item of unlock) {
      assert.equal(itemStatus(state, item), 'available', item.name);
      state = purchaseItem(state, item.id);
      assert.equal(state.equipped[item.slot], item.id);
    }
  }

  assert.deepEqual(state.owned.filter(id => rideIds.includes(id)), rideIds);
  assert.equal(equipItem(state, 'city-bike').equipped.car, 'city-bike');
  assert.equal(equipItem(state, 'honda-civic').equipped.car, 'honda-civic');
});

test('scenes follow chapter clears and equipped rides and properties', () => {
  let state = resetProgress();
  const clearThrough = target => {
    for (let level = state.unlockedLevel; level <= target; level++) state = recordWin(state, level, 0, 1000).state;
  };
  const expectScenes = (portrait, play, chapter) => {
    const scenes = getProgressScenes(state, chapter);
    assert.equal(scenes.portrait.art, portrait);
    assert.equal(scenes.play, play);
  };

  expectScenes('place-beijing', 'play-beijing');
  clearThrough(90);
  expectScenes('play-beijing-roofs', 'play-beijing-roofs');
  state = purchaseItem(state, 'honda-civic');
  expectScenes('honda-civic', 'honda-civic');
  expectScenes('place-beijing', 'play-beijing', chapterForLevel(1));

  clearThrough(202);
  expectScenes('place-new-york', 'play-new-york');
  state = purchaseItem(state, 'honda-pilot');
  expectScenes('honda-pilot', 'honda-pilot');
  state = purchaseItem(state, 'garment-district-loft');
  expectScenes('loft', 'loft');
  clearThrough(210);
  state = purchaseItem(state, 'land-rover-defender');
  expectScenes('loft', 'land-rover-defender');
  state = equipItem(state, 'honda-pilot');
  expectScenes('loft', 'loft');

  clearThrough(365);
  expectScenes('place-gold-coast', 'play-gold-coast');
  state = purchaseItem(state, 'gold-coast-estate');
  expectScenes('mansion', 'mansion');
});

test('a replay can replenish spending money and keeps the best recorded reward', () => {
  const initial = recordWin(resetProgress(), 1, 0, 1000);
  const retry = recordWin(initial.state, 1, 4, 1500);
  const later = recordWin(retry.state, 1, 0, 1200);

  assert.equal(retry.firstWin, false);
  assert.equal(retry.coins, 8 + 4);
  assert.equal(later.coins, 8);
  assert.deepEqual(later.state.completed[1], { ...rewardForWin(1, 4), movesLeft: 4, score: 1500 });
  assert.equal(later.state.unlockedLevel, 2);
});

test('a twelve-level draft save retains its existing money, purchases, and numbered progress', async () => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const saved = {
    avatarId: 'mei',
    coins: 116,
    unlockedLevel: 12,
    completed: Object.fromEntries(Array.from({ length: 12 }, (_, index) => [
      index + 1,
      { coins: 246, movesLeft: 12, score: 2640, stars: 3 },
    ])),
    owned: ['studio-tailoring', 'city-loafers'],
    equipped: { look: 'studio-tailoring' },
    sound: false,
  };
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => key === 'afterglow.progress.v1' ? JSON.stringify(saved) : null },
  });
  try {
    const prior = await import('./progression.js?legacy');
    const state = prior.loadProgress();
    assert.equal(state.coins, 116);
    assert.equal(state.unlockedLevel, 13);
    assert.equal(state.sound, false);
    assert.deepEqual(state.owned, ['studio-tailoring', 'city-loafers']);
    assert.equal(prior.getLook(state), 'starter');
    assert.equal(prior.itemStatus(state, 'studio-tailoring'), 'locked');
    assert.equal(prior.itemStatus(state, 'city-loafers'), 'locked');
    assert.equal(prior.itemStatus(state, 'gold-coast-estate'), 'locked');
    assert.equal(equipItem(state, 'studio-tailoring'), state);

    let arrived = state;
    for (let level = 13; level < 165; level++) arrived = recordWin(arrived, level, 0, 1000).state;
    assert.equal(itemStatus(arrived, 'studio-tailoring'), 'locked');
    arrived = recordWin(arrived, 165, 0, 1000).state;
    assert.equal(getChapter(arrived).id, 'beijing-proper');
    assert.equal(itemStatus(arrived, 'studio-tailoring'), 'owned');
    const wearing = equipItem(arrived, 'studio-tailoring');
    assert.equal(getLook(wearing), 'tailoring');
    assert.equal(wearing.coins, arrived.coins);
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else delete globalThis.localStorage;
  }
});

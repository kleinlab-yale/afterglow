import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import {
  CHAPTERS, ITEMS, LEVEL_COUNT, getLook, getChapter, getProgressScenes, chapterForLevel, chapterEndLevel, equipItem, itemStatus, purchaseItem, recordWin,
  resetProgress, rewardForWin, unequipItem,
} from './progression.js';
import { footwearPortrait } from './wardrobe-fits.js?v=2';

test('the first clear pays for a repair and leaves early tailoring locked', () => {
  const first = recordWin(resetProgress(), 1, 10, 2500);
  assert.equal(first.firstWin, true);
  assert.equal(first.coins, 32);
  assert.deepEqual(
    ITEMS.filter(item => itemStatus(first.state, item) === 'available').map(({ id }) => id),
    ['fresh-patches'],
  );
  const bought = purchaseItem(first.state, 'fresh-patches');
  assert.equal(getLook(bought), 'starter');
  assert.equal(itemStatus(bought, 'fresh-patches'), 'owned');
  assert.equal(bought.coins, 14);
  assert.equal(getLook(equipItem(bought, 'fresh-patches')), 'patched');
  assert.equal(itemStatus({ ...bought, coins: 10000 }, 'studio-tailoring'), 'locked');
  assert.equal(recordWin(bought, 165, 0, 100).state, bought);
});

test('the hutong lasts for 25 clears and reserves its wardrobe for everyday pieces', () => {
  let state = resetProgress();
  for (let level = 1; level < 25; level++) state = recordWin(state, level, 0, 1000).state;
  assert.equal(getChapter(state).id, 'hutong-beginnings');
  assert.equal(chapterEndLevel(getChapter(state)), 25);
  assert.equal(getLook(equipItem(purchaseItem(state, 'chambray-workwear'), 'chambray-workwear')), 'workwear');
  assert.equal(itemStatus(state, 'studio-tailoring'), 'locked');
  assert.equal(itemStatus(state, 'wool-overcoat'), 'locked');
  state = recordWin(state, 25, 0, 1000).state;
  assert.equal(state.unlockedLevel, 26);
  assert.equal(getChapter(state).id, 'beijing-proper');
  assert.equal(getChapter(state).backdrop, 'play-beijing-modern');
});

test('the journey visits all six locations in order as the player clears levels', () => {
  const route = [
    [1, 25, 'Beijing hutong'],
    [26, 169, 'Modern Beijing'],
    [170, 219, 'Philadelphia, PA'],
    [220, 274, 'Boston, MA'],
    [275, 334, 'Connecticut’s Gold Coast'],
    [335, 365, 'New York City'],
  ];
  assert.deepEqual(CHAPTERS.map(chapter => [chapter.level, chapterEndLevel(chapter), chapter.location]), route);
  let state = resetProgress();
  for (const [start, end, location] of route) {
    assert.equal(getChapter(state).location, location);
    for (let level = start; level <= end; level++) {
      assert.equal(chapterForLevel(level).location, location);
      state = recordWin(state, level, 0, 1000).state;
    }
  }
});

test('first-clear rewards fund each outfit, some accessories, and both major purchases', () => {
  const planned = new Set(['utility-tote', 'city-loafers', 'meridian']);
  const purchases = ITEMS.filter(item => item.slot === 'look' || planned.has(item.id));
  const estate = ITEMS.find(item => item.id === 'gold-coast-estate');
  assert.equal(LEVEL_COUNT, 365);
  let state = resetProgress();

  for (let level = 1; level <= LEVEL_COUNT; level++) {
    state = recordWin(state, level, 0, 1000).state;
    for (const item of purchases.filter(item => item.level === level)) {
      assert.equal(itemStatus(state, item), 'available', item.name);
      state = purchaseItem(state, item.id);
    }
    if (itemStatus(state, estate) === 'available') state = purchaseItem(state, estate.id);
  }

  assert.equal(state.owned.length, purchases.length + 1);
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
      assert.equal(itemStatus(state, item), item.slot === 'car' ? 'equipped' : 'owned');
    }
  }

  assert.deepEqual(state.owned.filter(id => rideIds.includes(id)), rideIds);
  assert.equal(equipItem(state, 'city-bike').equipped.car, 'city-bike');
  assert.equal(equipItem(state, 'honda-civic').equipped.car, 'honda-civic');
});

test('a necklace, earrings, bag and bow can be worn together with fitted shoes', () => {
  let state = resetProgress();
  for (let level = 1; level <= 105; level++) state = recordWin(state, level, 0, 1000).state;
  for (const id of ['new-laces', 'utility-tote', 'fabric-tie', 'silver-studs']) {
    state = equipItem(purchaseItem(state, id), id);
  }
  state = purchaseItem(state, 'jade-pendant');
  const otherItems = { shoes: 'new-laces', bag: 'utility-tote', jewelry: 'silver-studs' };
  assert.deepEqual(state.equipped, { ...otherItems, hair: 'fabric-tie' });
  state = equipItem(state, 'jade-pendant');
  assert.deepEqual(state.equipped, { ...otherItems, hair: 'fabric-tie', necklace: 'jade-pendant' });
  const removed = unequipItem(state, 'fabric-tie');
  assert.deepEqual(removed.equipped, { ...otherItems, necklace: 'jade-pendant' });
  assert.equal(itemStatus(removed, 'fabric-tie'), 'owned');
  assert.equal(removed.coins, state.coins);
});

test('a necklace worn in an older save moves to the necklace slot', async () => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const save = {
    completed: Object.fromEntries(Array.from({ length: 105 }, (_, index) => [index + 1, {}])),
    owned: ['jade-pendant', 'fabric-tie', 'utility-tote'],
    equipped: { jewelry: 'jade-pendant', hair: 'fabric-tie', bag: 'utility-tote' },
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => JSON.stringify(save) } });
  try {
    const prior = await import('./progression.js?necklace-save');
    assert.deepEqual(prior.loadProgress().equipped, { necklace: 'jade-pendant', hair: 'fabric-tie', bag: 'utility-tote' });
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else delete globalThis.localStorage;
  }
});

test('shoes need a full portrait with the worn outfit and remain owned after a change', () => {
  let state = resetProgress();
  for (let level = 1; level <= 72; level++) state = recordWin(state, level, 0, 1000).state;
  for (const id of ['city-loafers', 'cotton-layers', 'pressed-linen']) state = purchaseItem(state, id);

  state = equipItem(state, 'pressed-linen');
  state = equipItem(state, 'city-loafers');
  assert.equal(itemStatus(state, 'city-loafers'), 'equipped');
  state = equipItem(state, 'cotton-layers');
  assert.equal(itemStatus(state, 'city-loafers'), 'owned');
  assert.equal(equipItem(state, 'city-loafers'), state);
});

test('buying Terracotta Flats keeps Cotton Layers equipped, and the flats stay on across early outfits', () => {
  let state = resetProgress();
  for (let level = 1; level <= 23; level++) state = recordWin(state, level, 8, 1000).state;
  const looks = ['fresh-patches', 'cotton-layers', 'market-layers', 'chambray-workwear'];
  for (const id of looks) state = purchaseItem(state, id);
  state = equipItem(state, 'cotton-layers');
  state = purchaseItem(state, 'market-flats');
  assert.deepEqual(state.equipped, { look: 'cotton-layers' });
  state = equipItem(state, 'market-flats');
  assert.deepEqual(state.equipped, { look: 'cotton-layers', shoes: 'market-flats' });
  for (const look of looks) {
    state = equipItem(state, look);
    assert.deepEqual(state.equipped, { look, shoes: 'market-flats' });
  }
  state = unequipItem(state, 'chambray-workwear');
  assert.deepEqual(state.equipped, { shoes: 'market-flats' });
});

test('every pair has a fitted portrait for Worn Denim and for a second catalog outfit', () => {
  const outfits = ['starter', ...ITEMS.filter(item => item.slot === 'look').map(item => item.art)];
  for (const shoe of ITEMS.filter(item => item.slot === 'shoes')) {
    assert.ok(footwearPortrait('starter', shoe.id), shoe.name);
    const fits = outfits.map(look => footwearPortrait(look, shoe.id)).filter(Boolean);
    assert.ok(fits.length >= 2, shoe.name);
    for (const fit of fits) {
      const file = fit.startsWith('mei-starter-') ? `${fit}-worn` : fit;
      assert.ok(existsSync(new URL(`../assets/${file}.png`, import.meta.url)), fit);
    }
  }
});

test('the three Hutong shoes fit every Hutong outfit', () => {
  for (const shoe of ['new-laces', 'resoled-sneakers', 'market-flats']) {
    for (const look of ['starter', 'patched', 'cotton', 'market', 'workwear']) {
      assert.ok(footwearPortrait(look, shoe), `${shoe} fits ${look}`);
    }
  }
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
  expectScenes('play-beijing-modern', 'play-beijing-modern');
  state = purchaseItem(state, 'honda-civic');
  expectScenes('civic-beijing-modern', 'civic-beijing-modern');
  expectScenes('place-beijing', 'play-beijing', chapterForLevel(1));

  clearThrough(202);
  expectScenes('play-philadelphia', 'play-philadelphia');
  state = purchaseItem(state, 'honda-pilot');
  expectScenes('pilot-philadelphia', 'pilot-philadelphia');
  state = purchaseItem(state, 'garment-district-loft');
  expectScenes('loft-philadelphia', 'loft-philadelphia');
  clearThrough(210);
  state = purchaseItem(state, 'land-rover-defender');
  expectScenes('loft-philadelphia', 'defender-philadelphia');
  state = equipItem(state, 'honda-pilot');
  expectScenes('loft-philadelphia', 'loft-philadelphia');

  clearThrough(235);
  expectScenes('play-boston', 'play-boston');
  state = purchaseItem(state, 'meridian');
  expectScenes('meridian-boston', 'meridian-boston');

  clearThrough(324);
  expectScenes('place-gold-coast', 'play-gold-coast');
  assert.equal(itemStatus(state, 'gold-coast-estate'), 'locked');
  clearThrough(325);
  state = purchaseItem(state, 'gold-coast-estate');
  expectScenes('mansion', 'mansion');
  clearThrough(334);
  expectScenes('car', 'car');
  expectScenes('mansion', 'mansion', chapterForLevel(325));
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
    owned: ['studio-tailoring', 'city-loafers', 'fabric-tie'],
    equipped: { look: 'studio-tailoring', jewelry: 'fabric-tie' },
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
    assert.deepEqual(state.owned, ['studio-tailoring', 'city-loafers', 'fabric-tie']);
    assert.deepEqual(state.equipped, { hair: 'fabric-tie' });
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

import test from 'node:test';
import assert from 'node:assert/strict';
import { activityAttemptSeconds, claimActivityAttempt } from './bicycle-attempts.js';
import { eggDoneness, eggOrdersStart, ingredients, rateWokOrder, secondWokLevel, stirFryDoneness, wokShift } from './wok-rush-rules.js';

test('Wok Rush grows from three-ingredient orders to a faster, crowded final shift', () => {
  const opening = wokShift(26);
  const final = wokShift(169);
  assert.deepEqual([opening.orders.length, opening.duration, opening.queueSize], [5, 120_000, 1]);
  assert.deepEqual([final.orders.length, final.duration, final.queueSize], [5, 60_000, 2]);
  assert.equal(wokShift(secondWokLevel - 1).stationCount, 1);
  assert.equal(wokShift(secondWokLevel).stationCount, 2);
  assert.deepEqual([opening.cookTime, wokShift(60).cookTime, final.cookTime], [3_000, 4_000, 5_000]);
  assert.ok(final.waitGrace < opening.waitGrace);
  assert.ok(opening.orders.every(order => order.ingredients.length === 3));
  assert.ok(final.orders.every(order => order.ingredients.length === (order.egg ? 6 : 5)));
  assert.ok(final.orders.some(order => order.noChili));
  const pantry = new Set(ingredients.map(({ id }) => id));
  for (let level = 26; level <= 169; level++) {
    for (const order of wokShift(level).orders) {
      assert.equal(new Set(order.ingredients).size, order.ingredients.length);
      assert.ok(order.ingredients.every(id => pantry.has(id)));
      if (order.noChili) assert.ok(!order.ingredients.includes('chili'));
      assert.equal(order.ingredients.includes('egg'), Boolean(order.egg));
    }
  }
});

test('customer ratings distinguish small mistakes from the wrong dish', () => {
  const shift = wokShift(169);
  const order = shift.orders.find(order => order.noChili);
  const exact = new Set(order.ingredients);
  const rate = (selected, egg = order.egg) => rateWokOrder(shift, order, selected, egg, 0, shift.cookTime);
  assert.deepEqual(rate(exact), { stars: 5, notes: [] });
  assert.deepEqual(rate(new Set([...exact, 'chili'])), { stars: 4, notes: ['They asked for no chili.'] });
  assert.deepEqual(rate(new Set(order.ingredients.slice(1))), { stars: 4, notes: ['The ingredients didn’t match.'] });
  assert.equal(rate(new Set(order.ingredients.slice(2))).stars, 3);
  assert.equal(rate(new Set()).stars, 1);
  const opening = wokShift(26);
  assert.equal(rateWokOrder(opening, opening.orders[0], new Set(['chili']), null, 0, opening.cookTime).stars, 2);
});

test('an early stir-fry costs one star and a browned stir-fry stays cooked', () => {
  for (const level of [26, 60, 169]) {
    const shift = wokShift(level);
    const order = shift.orders.find(order => !order.egg);
    const selected = new Set(order.ingredients);
    const rate = age => rateWokOrder(shift, order, selected, null, 0, age);
    assert.equal(stirFryDoneness(shift, null), 'empty');
    assert.equal(stirFryDoneness(shift, 0), 'cooking');
    assert.equal(stirFryDoneness(shift, shift.cookTime - 1), 'cooking');
    assert.deepEqual(rate(shift.cookTime - 1), { stars: 4, notes: ['The stir-fry needed more time.'] });
    assert.equal(stirFryDoneness(shift, shift.cookTime), 'cooked');
    assert.deepEqual(rate(shift.cookTime), { stars: 5, notes: [] });
    assert.deepEqual(rate(30_000), { stars: 5, notes: [] });
  }
});

test('egg lessons cook the same recipe with two yolk requests', () => {
  const previous = wokShift(eggOrdersStart - 1);
  const first = wokShift(eggOrdersStart);
  const orders = first.orders.filter(order => order.egg);
  assert.ok(previous.orders.every(order => !order.egg));
  assert.equal(first.teachingEggs, true);
  assert.deepEqual(orders.map(order => order.egg), ['runny', 'firm']);
  assert.deepEqual(orders[0].ingredients, orders[1].ingredients);
  assert.ok(wokShift(169).orders.filter(order => order.egg).length > orders.length);
});

test('an egg goes from raw to runny at five seconds and firm at fifteen', () => {
  assert.equal(eggDoneness(0), 'raw');
  assert.equal(eggDoneness(4_999), 'raw');
  assert.equal(eggDoneness(5_000), 'runny');
  assert.equal(eggDoneness(14_999), 'runny');
  assert.equal(eggDoneness(15_000), 'firm');
  assert.equal(eggDoneness(50_000), 'firm');
});

test('egg doneness and the customer’s wait affect the rating independently', () => {
  const shift = wokShift(169);
  const runny = shift.orders.find(order => order.egg === 'runny');
  const firm = shift.orders.find(order => order.egg === 'firm');
  const rate = (order, egg, waited, age = shift.cookTime) =>
    rateWokOrder(shift, order, new Set(order.ingredients), egg, waited, age);
  assert.deepEqual(rate(runny, 'raw', 0), { stars: 3, notes: ['The egg white hadn’t set.'] });
  assert.deepEqual(rate(runny, 'firm', 0), { stars: 4, notes: ['They wanted a runny yolk.'] });
  assert.deepEqual(rate(firm, 'runny', 0), { stars: 4, notes: ['They wanted the yolk well done.'] });
  assert.equal(rate(runny, 'runny', shift.waitGrace - 1).stars, 5);
  assert.deepEqual(rate(firm, 'firm', shift.waitGrace), { stars: 4, notes: ['They waited too long.'] });
  assert.deepEqual(rate(runny, 'firm', shift.waitGrace), {
    stars: 3, notes: ['They wanted a runny yolk.', 'They waited too long.'],
  });
  assert.equal(rate(firm, 'firm', shift.waitGrace + shift.waitStep).stars, 3);
  assert.deepEqual(rate(firm, 'runny', 0, shift.cookTime - 1), {
    stars: 3, notes: ['The stir-fry needed more time.', 'They wanted the yolk well done.'],
  });
});

test('Wok Rush has an independent two-hour attempt window on each Modern Beijing level', async () => {
  const now = 3_000_000;
  assert.equal(await claimActivityAttempt('wok', 25, () => now), false);
  assert.equal(await claimActivityAttempt('wok', 170, () => now), false);
  assert.equal(await claimActivityAttempt('wok', 26, () => now), true);
  assert.equal(await claimActivityAttempt('wok', 26, () => now), false);
  assert.equal(activityAttemptSeconds('wok', 27, now), 0);
  assert.equal(activityAttemptSeconds('bicycle', 25, now), 0);
  assert.equal(await claimActivityAttempt('wok', 26, () => now + 7_200_000), true);
});

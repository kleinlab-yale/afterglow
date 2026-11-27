import test from 'node:test';
import assert from 'node:assert/strict';
import { activityAttemptSeconds, claimActivityAttempt } from './bicycle-attempts.js';
import { eggHeat, eggOrdersStart, ingredients, judgeWokOrder, wokHeat, wokShift } from './wok-rush-rules.js';

test('Wok Rush grows from three-ingredient orders to a faster, crowded final shift', () => {
  const opening = wokShift(26);
  const final = wokShift(169);
  assert.deepEqual([opening.goal, opening.orders.length, opening.queue], [5, 7, false]);
  assert.deepEqual([final.goal, final.orders.length, final.queue], [7, 8, true]);
  assert.ok(final.patience < opening.patience);
  assert.ok(final.burnedAt - final.readyAt < opening.burnedAt - opening.readyAt);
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

test('an order requires the exact ingredients and a cooked, unburned dish', () => {
  const shift = wokShift(169);
  const order = shift.orders.find(order => order.noChili);
  const exact = new Set(order.ingredients);
  const ready = wokHeat(shift, shift.readyAt, 310);
  assert.equal(judgeWokOrder(order, exact, ready, order.egg), '');
  assert.equal(judgeWokOrder(order, new Set([...exact, 'chili']), ready, order.egg), 'They asked for no chili.');
  assert.equal(judgeWokOrder(order, new Set(order.ingredients.slice(1)), ready, order.egg), 'The ingredients didn’t match.');
  assert.equal(judgeWokOrder(order, exact, wokHeat(shift, shift.readyAt, 309), order.egg), 'The dish needed more time.');
  assert.equal(judgeWokOrder(order, exact, wokHeat(shift, shift.burnedAt, 600), order.egg), 'The dish burned.');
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

test('egg doneness depends on its own age and both cooking windows must be met', () => {
  const shift = wokShift(169);
  const runny = shift.orders.find(order => order.egg === 'runny');
  const firm = shift.orders.find(order => order.egg === 'firm');
  const serveAt = shift.readyAt + 100;
  const ready = wokHeat(shift, serveAt, 900);
  const { setAt, firmAt, overcookedAt } = shift.eggTiming;
  assert.equal(judgeWokOrder(runny, new Set(runny.ingredients), ready, eggHeat(shift, setAt - 1)), 'The egg white hadn’t set.');
  assert.equal(judgeWokOrder(runny, new Set(runny.ingredients), ready, eggHeat(shift, serveAt)), 'They wanted a runny yolk.');
  assert.equal(judgeWokOrder(runny, new Set(runny.ingredients), ready, eggHeat(shift, setAt)), '');
  assert.equal(judgeWokOrder(firm, new Set(firm.ingredients), ready, eggHeat(shift, firmAt - 1)), 'They wanted the yolk well done.');
  assert.equal(judgeWokOrder(firm, new Set(firm.ingredients), ready, eggHeat(shift, firmAt)), '');
  assert.equal(judgeWokOrder(firm, new Set(firm.ingredients), ready, eggHeat(shift, overcookedAt)), 'The egg overcooked.');
  assert.equal(judgeWokOrder(firm, new Set(firm.ingredients), 'burned', 'firm'), 'The dish burned.');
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

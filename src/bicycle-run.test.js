import test from 'node:test';
import assert from 'node:assert/strict';
import { bicycleAttemptSeconds, claimBicycleAttempt } from './bicycle-attempts.js';
import { hutongRide } from './bicycle-run.js';

test('the hutong ride scales from an unobstructed delivery run to a faster route with obstacles', () => {
  assert.deepEqual(hutongRide(1), { speed: 112, radius: 27, goal: 5, obstacles: [] });
  assert.equal(hutongRide(5).obstacles.length, 0);
  assert.equal(hutongRide(6).obstacles.length, 2);
  assert.equal(hutongRide(13).goal, 6);
  const finale = hutongRide(25);
  assert.equal(finale.speed, 178);
  assert.equal(finale.radius, 18);
  assert.equal(finale.goal, 7);
  assert.equal(finale.obstacles.length, 6);
  assert.ok(finale.obstacles.every(({ at }, i) => i === 0 || at > finale.obstacles[i - 1].at));
});

test('each hutong level gets its own two-hour cooldown starting when the attempt is claimed', async () => {
  const startedAt = 2_000_000;
  const twoHours = 7_200_000;
  assert.equal(bicycleAttemptSeconds(5, startedAt), 0);
  assert.deepEqual(await Promise.all([
    claimBicycleAttempt(5, () => startedAt),
    claimBicycleAttempt(5, () => startedAt),
  ]), [true, false]);
  assert.equal(bicycleAttemptSeconds(5, startedAt), 7200);
  assert.equal(bicycleAttemptSeconds(5, startedAt + twoHours - 1), 1);
  assert.equal(bicycleAttemptSeconds(6, startedAt), 0);
  assert.equal(await claimBicycleAttempt(26, () => startedAt), false);
  assert.equal(await claimBicycleAttempt(5, () => startedAt + twoHours), true);
});

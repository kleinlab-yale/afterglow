import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, findHint, levelForSavedBoard, LEVELS, playSwap } from './engine.js?v=3';
import {
  MAX_LIVES, STARS_PER_SUPERNOVA, lifeStatus, loadPlayResources, loseLife,
  rewardCharge, savePlayResources, setRound, useCharge,
} from './play-resources.js';

const MINUTE = 60_000;
const fresh = () => ({ lives: MAX_LIVES, nextLifeAt: null, earnedStars: 0, supernovas: 0, round: null });

test('spent lives refill on one recurring 30-minute schedule', () => {
  const start = 100_000_000;
  const first = loseLife(fresh(), start);
  const nextLifeAt = start + 30 * MINUTE;
  assert.deepEqual(lifeStatus(first, start), { lives: 4, nextLifeAt, seconds: 1800 });

  let empty = first;
  for (let loss = 1; loss < MAX_LIVES; loss++) {
    empty = loseLife(empty, start + loss * MINUTE);
  }
  assert.equal(loseLife(empty, start + 10 * MINUTE), empty);
  assert.deepEqual(lifeStatus(empty, nextLifeAt - 1), { lives: 0, nextLifeAt, seconds: 1 });
  assert.deepEqual(lifeStatus(empty, nextLifeAt), { lives: 1, nextLifeAt: nextLifeAt + 30 * MINUTE, seconds: 1800 });
  assert.equal(lifeStatus(empty, start + 95 * MINUTE).lives, 3);
  assert.deepEqual(lifeStatus(empty, start + 150 * MINUTE), { lives: MAX_LIVES, nextLifeAt: null, seconds: 0 });
  assert.equal(loseLife(empty, start + 95 * MINUTE).lives, 2);
  assert.equal(loseLife(empty, start + 155 * MINUTE).nextLifeAt, start + 185 * MINUTE);
});

test('eligible stars carry past the threshold and charges can accumulate and be spent', () => {
  const below = rewardCharge(fresh(), STARS_PER_SUPERNOVA - 1);
  assert.equal(below.earned, 0);
  const over = rewardCharge(below.state, 3);
  assert.equal(over.earned, 1);
  assert.equal(over.state.earnedStars % STARS_PER_SUPERNOVA, 2);
  const stocked = rewardCharge(over.state, 2 * STARS_PER_SUPERNOVA);
  assert.equal(stocked.earned, 2);
  assert.equal(stocked.state.supernovas, 3);

  const spent = useCharge(useCharge(useCharge(stocked.state)));
  assert.equal(spent.supernovas, 0);
  assert.equal(spent.earnedStars, stocked.state.earnedStars);
  assert.equal(useCharge(spent), spent);
  assert.deepEqual(rewardCharge(spent, -3), { state: spent, earned: 0 });
});

test('in-flight and lost rounds use canonical levels and retain a complete snapshot', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let saved;
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => saved,
        setItem: (_, data) => { saved = data; },
      },
    });
    const opening = createGame(1);
    const result = playSwap(opening, ...findHint(opening.board, opening.remaining));
    assert.equal(result.game.status, 'playing');
    const snapshot = setRound(loseLife(fresh()), result.game, true);
    savePlayResources(snapshot);
    assert.equal(JSON.parse(saved).round.game.level, 1);

    const restored = loadPlayResources();
    assert.equal(restored.round.game.level, LEVELS[0]);
    assert.deepEqual(restored, snapshot);
    assert.equal(restored.round.boosted, true);

    const lost = { ...result.game, status: 'lost', moves: 0 };
    savePlayResources(setRound(snapshot, lost, true));
    assert.equal(loadPlayResources().round.game.status, 'lost');
    assert.equal(loadPlayResources().lives, 4);
    assert.equal(setRound(restored, null).round, null);

    const subject = JSON.parse(saved);
    subject.round.game.board[0].type = 'unknown';
    saved = JSON.stringify(subject);
    assert.equal(loadPlayResources().round, null);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  }
});

test('round validation drops inconsistent statuses, remaining counts and out-of-range levels', () => {
  const game = createGame(1);
  const invalid = [
    { ...game, level: { id: LEVELS.length + 1 } },
    { ...game, status: 'won' },
    { ...game, status: 'lost' },
    { ...game, moves: 0 },
    { ...game, rng: 0 },
    { ...game, remaining: { ...game.remaining, extra: 3 } },
    { ...game, remaining: { ...game.remaining, frost: game.remaining.frost - 1 } },
    { ...game, board: game.board.slice(0, -1) },
  ];
  for (const snapshot of invalid) assert.equal(setRound(fresh(), snapshot).round, null);
});

test('shaped rounds and earlier square saves for the same level both resume', () => {
  const shaped = createGame(4);
  const current = setRound(fresh(), shaped).round.game;
  assert.equal(current.level.shape, 'Fan');
  assert.ok(current.board.some(cell => cell?.power === 'firecracker'));
  assert.equal(current.board.filter(cell => cell === null).length, shaped.level.holes.length);

  const square = createGame(1);
  const level = levelForSavedBoard(4, square.board);
  const old = setRound(fresh(), {
    ...square, level, remaining: { ...level.goals },
    board: square.board.map((cell, index) => ({ ...cell, frost: level.frost.includes(index) })),
  }).round.game;
  assert.equal(old.level.id, 4);
  assert.equal(old.level.shape, undefined);
  assert.ok(old.board.every(Boolean));
});

test('resources still save for the session when storage is blocked', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get: () => { throw new Error('Storage unavailable'); },
    });
    const state = loseLife(fresh());
    savePlayResources(state);
    assert.deepEqual(loadPlayResources(), state);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, findHint, levelForSavedBoard, LEVELS, playSwap } from './engine.js?v=5';
import {
  MAX_LIVES, STARS_PER_SUPERNOVA, lifeStatus, loadPlayResources, loseLife,
  rewardCharge, savePlayResources, setRound, useCharge,
} from './play-resources.js';

const MINUTE = 60_000;
const fresh = () => ({ lives: MAX_LIVES, nextLifeAt: null, earnedStars: 0, supernovas: 0, firecrackers: 0, round: null });

test('three lives refill one at a time every two hours', () => {
  const start = 100_000_000;
  assert.equal(MAX_LIVES, 3);
  const first = loseLife(fresh(), start);
  const interval = 120 * MINUTE;
  const nextLifeAt = start + interval;
  assert.deepEqual(lifeStatus(first, start), { lives: 2, nextLifeAt, seconds: 7200 });

  let empty = first;
  for (let loss = 1; loss < MAX_LIVES; loss++) {
    empty = loseLife(empty, start + loss * MINUTE);
  }
  assert.equal(loseLife(empty, start + 10 * MINUTE), empty);
  assert.deepEqual(lifeStatus(empty, nextLifeAt - 1), { lives: 0, nextLifeAt, seconds: 1 });
  assert.deepEqual(lifeStatus(empty, nextLifeAt), { lives: 1, nextLifeAt: nextLifeAt + interval, seconds: 7200 });
  assert.equal(lifeStatus(empty, start + 245 * MINUTE).lives, 2);
  assert.deepEqual(lifeStatus(empty, start + 360 * MINUTE), { lives: 3, nextLifeAt: null, seconds: 0 });
  assert.equal(loseLife(empty, start + 245 * MINUTE).lives, 1);
  assert.equal(loseLife(empty, start + 365 * MINUTE).nextLifeAt, start + 485 * MINUTE);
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
    const snapshot = setRound({ ...loseLife(fresh()), firecrackers: 3 }, result.game, true);
    savePlayResources(snapshot);
    assert.equal(JSON.parse(saved).round.game.level, 1);
    assert.equal(JSON.parse(saved).round.intro, true);

    const restored = loadPlayResources();
    assert.equal(restored.round.game.level, LEVELS[0]);
    assert.deepEqual(restored, snapshot);
    assert.equal(restored.round.boosted, true);

    const lost = { ...result.game, status: 'lost', moves: 0 };
    savePlayResources(setRound(snapshot, lost, true));
    assert.equal(loadPlayResources().round.game.status, 'lost');
    assert.equal(loadPlayResources().lives, 2);
    assert.equal(setRound(restored, null).round, null);

    const subject = JSON.parse(saved);
    subject.round.game.board[0].type = 'unknown';
    saved = JSON.stringify(subject);
    assert.equal(loadPlayResources().round, null);

    const legacy = { ...snapshot, round: null, lives: 1, nextLifeAt: 100_000_000 };
    saved = JSON.stringify(legacy);
    const migrated = loadPlayResources();
    assert.equal(migrated.lives, 1);
    assert.equal(migrated.nextLifeAt, legacy.nextLifeAt + 90 * MINUTE);
    savePlayResources(migrated);
    assert.deepEqual(loadPlayResources(), migrated);

    saved = JSON.stringify({ ...legacy, lives: 5, nextLifeAt: null });
    const capped = loadPlayResources();
    assert.equal(capped.lives, 3);

    const legacyLevel = levelForSavedBoard(1, opening.board);
    const legacyGame = { ...opening, level: 1, moves: 26, remaining: legacyLevel.goals,
      board: opening.board.map(cell => ({ ...cell, frost: true })) };
    saved = JSON.stringify({ ...legacy, round: { game: legacyGame, boosted: false } });
    const legacyRound = loadPlayResources().round;
    assert.equal(legacyRound.game.level.legacyOpening, true);
    assert.equal(legacyRound.game.moves, 26);
    assert.equal(legacyRound.game.remaining.frost, 49);
    assert.equal(capped.nextLifeAt, null);

    const updated = createGame(33);
    const previousLevel = levelForSavedBoard(33, updated.board, false, true);
    const previousGame = { ...updated, level: 33, moves: previousLevel.moves - 1, remaining: previousLevel.goals };
    saved = JSON.stringify({ ...fresh(), version: 2, firecrackers: 2, round: { game: previousGame, boosted: false } });
    const previous = loadPlayResources();
    assert.equal(previous.round.game.moves, 30);
    assert.ok(previous.round.game.level.previousBalance);
    assert.deepEqual(previous.round.game.remaining, { frost: 16 });
    assert.deepEqual(previous.round.game.board, updated.board.map(cell => cell && ({ ...cell, power: undefined })));
    assert.equal(previous.firecrackers, 2);

    const turn = playSwap(previous.round.game, ...findHint(previous.round.game.board, previous.round.game.remaining));
    const resumed = savePlayResources(setRound(previous, turn.game));
    assert.equal(JSON.parse(saved).version, 3);
    assert.equal(JSON.parse(saved).round.previousBalance, true);
    assert.deepEqual(loadPlayResources(), resumed);

    savePlayResources(setRound(resumed, updated));
    assert.equal(JSON.parse(saved).round.previousBalance, undefined);
    assert.deepEqual(loadPlayResources().round.game.remaining, { mint: 18, frost: 16 });
    assert.equal(loadPlayResources().round.game.moves, 19);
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
    ...square, level, moves: level.moves, remaining: { ...level.goals },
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

import { LEVELS, SIZE, TILES, levelForSavedBoard } from './engine.js?v=5';

export const MAX_LIVES = 3;
export const LIFE_REFILL_HOURS = 2;
export const STARS_PER_SUPERNOVA = 24;

const RECOVERY_MS = LIFE_REFILL_HOURS * 60 * 60 * 1000;
const LEGACY_RECOVERY_MS = 30 * 60 * 1000;
const STORAGE_KEY = 'afterglow.play.v1';
const SAVE_VERSION = 3;
const tileTypes = new Set(TILES.map(({ id }) => id));
const powers = new Set(['row', 'column', 'burst', 'prism', 'firecracker']);
let sessionSave;
let sessionOnly = false;

function integerBetween(value, min, max) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}

function count(value) {
  return integerBetween(value, 0, Number.MAX_SAFE_INTEGER) ? value : 0;
}

function normalizeRound(round, previousBalance = false) {
  const game = round?.game;
  const levelId = typeof game?.level === 'number' ? game.level : game?.level?.id;
  if (!integerBetween(levelId, 1, LEVELS.length) || typeof round.boosted !== 'boolean') return null;

  if (!Array.isArray(game.board) || game.board.length !== SIZE * SIZE) return null;
  const level = levelForSavedBoard(
    levelId, game.board, round.intro === true || game.level?.intro === true,
    previousBalance || round.previousBalance === true || game.level?.previousBalance === true,
  );
  if (!['playing', 'lost'].includes(game.status) ||
      !integerBetween(game.moves, 0, level.moves) ||
      (game.status === 'lost') !== (game.moves === 0) ||
      !integerBetween(game.score, 0, Number.MAX_SAFE_INTEGER) ||
      !integerBetween(game.rng, 1, 0xffffffff)) return null;

  const remaining = game.remaining;
  if (!remaining || typeof remaining !== 'object' || Array.isArray(remaining)) return null;
  const goals = Object.keys(level.goals);
  if (Object.keys(remaining).length !== goals.length ||
      !goals.every(goal => Object.hasOwn(remaining, goal) && integerBetween(remaining[goal], 0, level.goals[goal])) ||
      !goals.some(goal => remaining[goal] > 0)) return null;

  const markedSlots = new Set(level.frost);
  const holes = new Set(level.holes);
  const board = [];
  let marked = 0;
  for (let index = 0; index < game.board.length; index++) {
    const cell = game.board[index];
    if (holes.has(index)) {
      if (cell !== null) return null;
      board.push(null);
      continue;
    }
    if (!cell || !tileTypes.has(cell.type) ||
        (cell.power !== undefined && !powers.has(cell.power)) ||
        typeof cell.frost !== 'boolean' ||
        (cell.frost && !markedSlots.has(index))) return null;

    if (cell.frost) marked++;
    board.push({ type: cell.type, power: cell.power, frost: cell.frost });
  }
  if (marked !== (remaining.frost ?? 0)) return null;

  return {
    boosted: round.boosted,
    game: { level, board, rng: game.rng, moves: game.moves, remaining: { ...remaining }, score: game.score, status: game.status },
  };
}

function normalizeResources(value, previousBalance = false) {
  const lives = integerBetween(value?.lives, 0, Number.MAX_SAFE_INTEGER) ? Math.min(value.lives, MAX_LIVES) : MAX_LIVES;
  const nextLifeAt = lives === MAX_LIVES ? null
    : integerBetween(value?.nextLifeAt, 1, Number.MAX_SAFE_INTEGER) ? value.nextLifeAt
      : Date.now() + RECOVERY_MS;
  return {
    lives,
    nextLifeAt,
    earnedStars: count(value?.earnedStars),
    supernovas: count(value?.supernovas),
    firecrackers: count(value?.firecrackers),
    round: normalizeRound(value?.round, previousBalance),
  };
}

export function loadPlayResources() {
  if (sessionOnly) return normalizeResources(sessionSave);
  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!saved) return normalizeResources(sessionSave);
    const value = JSON.parse(saved);
    if (value?.version === undefined && integerBetween(value?.nextLifeAt, 1, Number.MAX_SAFE_INTEGER)) {
      // Keep the timer's original start and apply the new refill interval.
      value.nextLifeAt += RECOVERY_MS - LEGACY_RECOVERY_MS;
    }
    return normalizeResources(value, value?.version === undefined || value.version < SAVE_VERSION);
  } catch {
    return normalizeResources(sessionSave);
  }
}

export function savePlayResources(resources) {
  const state = normalizeResources(resources);
  sessionSave = state;
  try {
    const storage = globalThis.localStorage;
    const round = state.round ? {
      boosted: state.round.boosted,
      ...(state.round.game.level.intro && { intro: true }),
      ...(state.round.game.level.previousBalance && { previousBalance: true }),
      game: { ...state.round.game, level: state.round.game.level.id },
    } : null;
    storage?.setItem(STORAGE_KEY, JSON.stringify({ ...state, round, version: SAVE_VERSION }));
    sessionOnly = !storage;
  } catch {
    sessionOnly = true;
  }
  return state;
}

export function lifeStatus(resources, now = Date.now()) {
  let { lives, nextLifeAt } = resources;
  if (lives < MAX_LIVES) {
    nextLifeAt ??= now + RECOVERY_MS;
    if (nextLifeAt <= now) {
      const recovered = Math.min(MAX_LIVES - lives, Math.floor((now - nextLifeAt) / RECOVERY_MS) + 1);
      lives += recovered;
      nextLifeAt += recovered * RECOVERY_MS;
    }
  }
  if (lives === MAX_LIVES) return { lives, nextLifeAt: null, seconds: 0 };
  return { lives, nextLifeAt, seconds: Math.ceil((nextLifeAt - now) / 1000) };
}

export function loseLife(resources, now = Date.now()) {
  const { lives, nextLifeAt } = lifeStatus(resources, now);
  if (!lives) return resources;
  return { ...resources, lives: lives - 1, nextLifeAt: nextLifeAt ?? now + RECOVERY_MS };
}

export function rewardCharge(resources, stars) {
  const earnedStars = resources.earnedStars + count(stars);
  if (earnedStars === resources.earnedStars || !Number.isSafeInteger(earnedStars)) {
    return { state: resources, earned: 0 };
  }
  const earned = Math.floor(earnedStars / STARS_PER_SUPERNOVA) - Math.floor(resources.earnedStars / STARS_PER_SUPERNOVA);
  return {
    state: { ...resources, earnedStars, supernovas: resources.supernovas + earned },
    earned,
  };
}

export function useCharge(resources) {
  if (!resources.supernovas) return resources;
  return { ...resources, supernovas: resources.supernovas - 1 };
}

export function setRound(resources, game, boosted = false) {
  return { ...resources, round: normalizeRound({ game, boosted }) };
}

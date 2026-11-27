import { CHAPTERS } from './journey.js?v=1';
import { LIFE_REFILL_HOURS } from './play-resources.js?v=6';

const WAIT_MS = LIFE_REFILL_HOURS * 60 * 60 * 1000;
const sessionDeadlines = new Map();
const attemptKey = level => `afterglow.bicycle.v1.${level}`;

function isHutongLevel(level) {
  return Number.isInteger(level) && level >= CHAPTERS[0].level && level < CHAPTERS[1].level;
}

export function bicycleAttemptSeconds(level, now = Date.now()) {
  if (!isHutongLevel(level)) return 0;
  let deadline = sessionDeadlines.get(level) ?? 0;
  try {
    const stored = Number(globalThis.localStorage?.getItem(attemptKey(level)));
    if (Number.isSafeInteger(stored)) deadline = Math.max(deadline, stored);
  } catch {
    // Storage can be blocked in a private or embedded session.
  }
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export async function claimBicycleAttempt(level, clock = Date.now) {
  if (!isHutongLevel(level)) return false;
  function reserve() {
    const now = clock();
    if (bicycleAttemptSeconds(level, now)) return false;
    const deadline = now + WAIT_MS;
    sessionDeadlines.set(level, deadline);
    try {
      globalThis.localStorage?.setItem(attemptKey(level), String(deadline));
    } catch {
      // The in-memory deadline still protects the current session.
    }
    return true;
  }
  const locks = globalThis.navigator?.locks;
  try {
    if (locks) return await locks.request(attemptKey(level), reserve);
  } catch {
    // Some embedded browsers expose locks but disallow acquiring one.
  }
  return reserve();
}

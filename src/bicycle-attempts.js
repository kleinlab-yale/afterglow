import { CHAPTERS } from './journey.js?v=1';
import { LIFE_REFILL_HOURS } from './play-resources.js?v=6';

const WAIT_MS = LIFE_REFILL_HOURS * 60 * 60 * 1000;
const sessionDeadlines = new Map();
const attemptKey = (activity, level) => `afterglow.${activity}.v1.${level}`;
const activityChapters = { bicycle: 0, wok: 1 };

function hasActivity(activity, level) {
  const chapter = activityChapters[activity];
  return Number.isInteger(chapter) && Number.isInteger(level)
    && level >= CHAPTERS[chapter].level && level < CHAPTERS[chapter + 1].level;
}

export function activityAttemptSeconds(activity, level, now = Date.now()) {
  if (!hasActivity(activity, level)) return 0;
  const key = attemptKey(activity, level);
  let deadline = sessionDeadlines.get(key) ?? 0;
  try {
    const stored = Number(globalThis.localStorage?.getItem(key));
    if (Number.isSafeInteger(stored)) deadline = Math.max(deadline, stored);
  } catch {
    // Storage can be blocked in a private or embedded session.
  }
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export async function claimActivityAttempt(activity, level, clock = Date.now) {
  if (!hasActivity(activity, level)) return false;
  const key = attemptKey(activity, level);
  function reserve() {
    const now = clock();
    if (activityAttemptSeconds(activity, level, now)) return false;
    const deadline = now + WAIT_MS;
    sessionDeadlines.set(key, deadline);
    try {
      globalThis.localStorage?.setItem(key, String(deadline));
    } catch {
      // The in-memory deadline still protects the current session.
    }
    return true;
  }
  const locks = globalThis.navigator?.locks;
  try {
    if (locks) return await locks.request(key, reserve);
  } catch {
    // Some embedded browsers expose locks but disallow acquiring one.
  }
  return reserve();
}

// Keep the original exports available to cached Bicycle Run builds.
export const bicycleAttemptSeconds = (level, now) => activityAttemptSeconds('bicycle', level, now);
export const claimBicycleAttempt = (level, clock) => claimActivityAttempt('bicycle', level, clock);

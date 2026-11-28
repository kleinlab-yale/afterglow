import { LEVELS } from './engine.js?v=5';
import { CHAPTERS, chapterForLevel } from './journey.js?v=1';
import { footwearPortrait } from './wardrobe-fits.js?v=2';

export { CHAPTERS, chapterForLevel };

export const LEVEL_COUNT = LEVELS.length;

export const AVATARS = [
  {
    id: 'mei',
    name: 'Mei',
    pronouns: 'she/her',
    description: 'A Beijing seamstress who gives secondhand clothes a new life.',
  },
];

const inventory = [
  {
    id: 'fresh-patches', name: 'Fresh Patches', slot: 'look',
    level: 1, cost: 18, art: 'patched', accent: '#9183a9',
    description: 'Mei mends her torn jacket and jeans with cloth patches and fresh stitching.',
  },
  {
    id: 'fabric-tie', name: 'Fabric Hair Tie', slot: 'hair',
    level: 3, cost: 30, art: 'fabric-tie', accent: '#987295',
    description: 'A simple plum ribbon made from an offcut.',
  },
  {
    id: 'new-laces', name: 'Fresh Laces', slot: 'shoes',
    level: 4, cost: 34, art: 'laces', accent: '#d7c6b7',
    description: 'Fresh lavender laces for Mei’s worn canvas shoes.',
  },
  {
    id: 'utility-tote', name: 'Utility Tote', slot: 'bag',
    level: 6, cost: 65, art: 'utility-tote', accent: '#cab48b',
    description: 'An unbleached canvas tote for groceries and fabric scraps.',
  },
  {
    id: 'cotton-layers', name: 'Plain Cotton Layers', slot: 'look',
    level: 8, cost: 100, art: 'cotton', accent: '#ddcdb6',
    description: 'A fresh ivory cotton shirt with carefully repaired dark jeans.',
  },
  {
    id: 'resoled-sneakers', name: 'Resoled Sneakers', slot: 'shoes',
    level: 10, cost: 92, art: 'canvas-shoes', accent: '#e2caa8',
    description: 'Old canvas uppers fitted with new rubber soles.',
  },
  {
    id: 'market-tote', name: 'Market Tote', slot: 'bag',
    level: 15, cost: 130, art: 'tote', accent: '#e89596',
    description: 'A roomy rose canvas tote for days in the city.',
  },
  {
    id: 'market-layers', name: 'Market Layers', slot: 'look',
    level: 16, cost: 140, art: 'market', accent: '#b67559',
    description: 'A secondhand rust cardigan worn with indigo denim.',
  },
  {
    id: 'market-flats', name: 'Terracotta Flats', slot: 'shoes',
    level: 19, cost: 146, art: 'market-flats', accent: '#b97461',
    description: 'Easy terracotta flats for long walks between market stalls.',
  },
  {
    id: 'denim-tote', name: 'Upcycled Denim Tote', slot: 'bag',
    level: 24, cost: 168, art: 'denim-tote', accent: '#788cae',
    description: 'Faded denim scraps sewn into a sturdy carryall.',
  },
  {
    id: 'chambray-workwear', name: 'Chambray Workwear', slot: 'look',
    level: 23, cost: 192, art: 'workwear', accent: '#82967a',
    description: 'A clean chambray overshirt and sturdy olive trousers for everyday wear.',
  },
  {
    id: 'street-trainers', name: 'Street Trainers', slot: 'shoes',
    level: 32, cost: 180, art: 'street-trainers', accent: '#c6c8d1',
    description: 'Crisp white and grey sneakers for everyday wear.',
  },
  {
    id: 'canvas-crossbody', name: 'Canvas Crossbody', slot: 'bag',
    level: 36, cost: 232, art: 'crossbody', accent: '#92956d',
    description: 'An olive crossbody that leaves both hands free.',
  },
  {
    id: 'silver-studs', name: 'Silver Studs', slot: 'jewelry',
    level: 42, cost: 240, art: 'silver-studs', accent: '#ccd0e0',
    description: 'Simple silver studs for Mei’s everyday outfits.',
  },
  {
    id: 'pressed-linen', name: 'Pressed Linen', slot: 'look',
    level: 45, cost: 256, art: 'linen', accent: '#e2c9ad',
    description: 'Soft cream linen separates, pressed and hemmed by Mei.',
  },
  {
    id: 'work-boots', name: 'Workshop Boots', slot: 'shoes',
    level: 53, cost: 244, art: 'work-boots', accent: '#9d7055',
    description: 'Sturdy brown boots that can handle a day in the workshop.',
  },
  {
    id: 'leather-satchel', name: 'Leather Satchel', slot: 'bag',
    level: 55, cost: 245, art: 'leather-satchel', accent: '#b78a60',
    description: 'A caramel leather satchel for swatches and order books.',
  },
  {
    id: 'city-bike', name: 'Delivery Bicycle', slot: 'car',
    level: 55, cost: 330, art: 'bike-beijing-modern', accent: '#bba4ca',
    description: 'A refurbished lilac bicycle for deliveries between Beijing’s design shops.',
  },
  {
    id: 'city-loafers', name: 'City Loafers', slot: 'shoes',
    level: 72, cost: 340, art: 'loafers', accent: '#eab68f',
    description: 'Polished oxblood leather with brass hardware.',
  },
  {
    id: 'wool-overcoat', name: 'Wool Overcoat', slot: 'look',
    level: 85, cost: 560, art: 'wool', accent: '#9793aa',
    description: 'A charcoal wool overcoat and clean boots for cold days.',
  },
  {
    id: 'honda-civic', name: 'Honda Civic', slot: 'car',
    level: 90, cost: 650, art: 'civic-beijing-modern', accent: '#91a7c0',
    description: 'Mei’s first car, a silver-blue sedan for fabric runs across Beijing.',
  },
  {
    id: 'designer-portfolio', name: 'Designer Portfolio', slot: 'bag',
    level: 95, cost: 410, art: 'portfolio', accent: '#96739c',
    description: 'A slim structured plum case sized for fashion drawings.',
  },
  {
    id: 'jade-pendant', name: 'Jade Pendant', slot: 'necklace',
    level: 105, cost: 455, art: 'jade-charm', accent: '#86c9ab',
    description: 'A pale jade pendant on a fine chain.',
  },
  {
    id: 'silk-appointment', name: 'Embroidered Silk', slot: 'look',
    level: 112, cost: 690, art: 'silk', accent: '#56a6a4',
    description: 'An embroidered teal silk top and tailored trousers for fittings.',
  },
  {
    id: 'ankle-boots', name: 'Polished Ankle Boots', slot: 'shoes',
    level: 120, cost: 450, art: 'ankle-boots', accent: '#82818d',
    description: 'Black ankle boots with a neat heel and a polished finish.',
  },
  {
    id: 'studio-clutch', name: 'Studio Clutch', slot: 'bag',
    level: 132, cost: 465, art: 'clutch', accent: '#ebc382',
    description: 'A sculpted evening bag with a brushed gold clasp.',
  },
  {
    id: 'gold-hoops', name: 'Gold Hoops', slot: 'jewelry',
    level: 160, cost: 525, art: 'gold-hoops', accent: '#e2b575',
    description: 'Fine gold hoops from a small bench jeweler.',
  },
  {
    id: 'studio-tailoring', name: 'Studio Tailoring', slot: 'look',
    level: 165, cost: 1350, art: 'tailoring', accent: '#ba9aff',
    description: 'Mei’s first custom plum suit, finished at Vale Atelier near the end of her Beijing chapter.',
  },
  {
    id: 'honda-pilot', name: 'Honda Pilot', slot: 'car',
    level: 175, cost: 1050, art: 'pilot-philadelphia', accent: '#62758f',
    description: 'A roomy graphite-blue SUV for garment racks and bolts of fabric.',
  },
  {
    id: 'manhattan-trench', name: 'Center City Trench', slot: 'look',
    level: 181, cost: 1050, art: 'city', accent: '#c29572',
    description: 'A camel trench and smart shoes for fittings around Center City.',
  },
  {
    id: 'city-day-bag', name: 'City Day Bag', slot: 'bag',
    level: 191, cost: 650, art: 'city-bag', accent: '#878194',
    description: 'A structured black day bag with space for a sketchbook.',
  },
  {
    id: 'patent-pumps', name: 'Patent Pumps', slot: 'shoes',
    level: 200, cost: 720, art: 'patent-pumps', accent: '#a46878',
    description: 'Oxblood patent pumps for gallery openings and dinners.',
  },
  {
    id: 'garment-district-loft', name: 'Philadelphia Studio Loft', slot: 'home',
    level: 202, cost: 1450, art: 'loft-philadelphia', accent: '#c7ad9f',
    description: 'A light-filled sewing studio in a converted Philadelphia loft.',
  },
  {
    id: 'land-rover-defender', name: 'Land Rover Defender', slot: 'car',
    level: 210, cost: 1500, art: 'defender-philadelphia', accent: '#9da88b',
    description: 'A sage Defender 110 with a cream roof for weekends along the Schuylkill.',
  },
  {
    id: 'beijing-runway-look', name: 'Philadelphia Runway Look', slot: 'look',
    level: 218, cost: 1060, art: 'runway', accent: '#b696c9',
    description: 'A dramatic black and plum ensemble for Mei’s Philadelphia runway show.',
  },
  {
    id: 'meridian', name: 'The Meridian', slot: 'car',
    level: 235, cost: 2300, art: 'meridian-boston', accent: '#bd9de7',
    sceneByChapter: { 'new-york-nights': 'car' },
    description: 'A grand-touring coupe with room for a weekend away.',
  },
  {
    id: 'pearl-necklace', name: 'Pearl Necklace', slot: 'necklace',
    level: 245, cost: 880, art: 'pearl-necklace', accent: '#edd3c5',
    description: 'A short strand of pearls for evening outfits.',
  },
  {
    id: 'leather-weekender', name: 'Leather Weekender', slot: 'bag',
    level: 265, cost: 925, art: 'weekender', accent: '#aa7958',
    description: 'A caramel leather travel bag with room for a change of clothes.',
  },
  {
    id: 'vesper-eveningwear', name: 'Vesper Eveningwear', slot: 'look',
    level: 275, cost: 1900, art: 'luxury', accent: '#f8cf8d',
    description: 'A made-to-measure evening look from the House of Vesper.',
  },
  {
    id: 'pearl-heels', name: 'Pearl Heels', slot: 'shoes',
    level: 290, cost: 1030, art: 'heels', accent: '#e2c6ee',
    description: 'A pair of pearl satin heels with a low sculptural heel.',
  },
  {
    id: 'coastal-separates', name: 'Coastal Separates', slot: 'look',
    level: 320, cost: 1320, art: 'coastal', accent: '#efe1ca',
    description: 'Elegant cream separates for an evening by the water.',
  },
  {
    id: 'sapphire-earrings', name: 'Sapphire Drops', slot: 'jewelry',
    level: 340, cost: 1250, art: 'sapphire-drops', accent: '#87a5e8',
    description: 'Sapphire drop earrings set for a special occasion.',
  },
  {
    id: 'gold-coast-estate', name: 'Gold Coast Estate', slot: 'home',
    level: 325, cost: 3700, art: 'mansion', accent: '#f5ce8d',
    description: 'A waterfront estate with a terrace and views over Long Island Sound.',
  },
];

export const ITEMS = inventory.map(item => ({
  ...item,
  chapter: chapterForLevel(item.level).id,
}));

const STORAGE_KEY = 'afterglow.progress.v1';
const ITEMS_BY_ID = new Map(ITEMS.map(item => [item.id, item]));
const AVATARS_BY_ID = new Map(AVATARS.map(avatar => [avatar.id, avatar]));
let sessionSave;

function startingProgress() {
  return {
    avatarId: AVATARS[0].id,
    coins: 0,
    unlockedLevel: 1,
    completed: {},
    owned: [],
    equipped: {},
    sound: true,
  };
}

function nonnegativeInteger(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

function validLevel(level) {
  return Number.isInteger(level) && level >= 1 && level <= LEVEL_COUNT;
}

function validSpareMoves(level, movesLeft) {
  const { moves, previousMoves = moves } = LEVELS[level - 1];
  return Math.min(Math.max(moves, previousMoves), nonnegativeInteger(movesLeft));
}

function keepFittedShoes(equipped) {
  const look = ITEMS_BY_ID.get(equipped.look)?.art ?? 'starter';
  if (equipped.shoes && !footwearPortrait(look, equipped.shoes)) delete equipped.shoes;
  return equipped;
}

function normalizeProgress(value) {
  const state = startingProgress();
  if (!value || typeof value !== 'object') return state;

  if (AVATARS_BY_ID.has(value.avatarId)) state.avatarId = value.avatarId;
  state.coins = nonnegativeInteger(value.coins);
  state.sound = value.sound !== false;

  for (let level = 1; level <= LEVEL_COUNT; level++) {
    const result = value.completed?.[level];
    if (!result || typeof result !== 'object') break;
    const movesLeft = validSpareMoves(level, result.movesLeft);
    state.completed[level] = {
      ...rewardForWin(level, movesLeft),
      movesLeft,
      score: nonnegativeInteger(result.score),
    };
    state.unlockedLevel = Math.min(level + 1, LEVEL_COUNT);
  }

  if (Array.isArray(value.owned)) {
    state.owned = [...new Set(value.owned.filter(id => ITEMS_BY_ID.has(id)))];
  }
  for (const id of state.owned) {
    const { slot, level } = ITEMS_BY_ID.get(id);
    const legacyJewelry = (slot === 'hair' || slot === 'necklace') && !value.equipped?.[slot]
      && value.equipped?.jewelry === id;
    const wasWearing = value.equipped?.[slot] === id || legacyJewelry;
    if (state.completed[level] && wasWearing) state.equipped[slot] = id;
  }

  keepFittedShoes(state.equipped);
  return state;
}

export function loadProgress() {
  if (sessionSave !== undefined) return normalizeProgress(sessionSave);

  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
    return normalizeProgress(saved ? JSON.parse(saved) : null);
  } catch {
    return startingProgress();
  }
}

export function saveProgress(state) {
  sessionSave = normalizeProgress(state);
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(sessionSave));
  } catch {
    // Keep the latest snapshot available for the session if storage is blocked or full.
  }
  return state;
}

export function resetProgress() {
  const state = startingProgress();
  sessionSave = state;
  try {
    globalThis.localStorage?.removeItem(STORAGE_KEY);
  } catch {
    // The session still resets if the browser blocks storage access.
  }
  return state;
}

export function selectAvatar(state, id) {
  if (!AVATARS_BY_ID.has(id) || state.avatarId === id) return state;
  return { ...state, avatarId: id };
}

export function getAvatar(state) {
  return AVATARS_BY_ID.get(state.avatarId) ?? AVATARS[0];
}

export function getLook(state) {
  return getEquippedItem(state, 'look')?.art ?? 'starter';
}

export function getEquippedItem(state, slot) {
  const item = ITEMS_BY_ID.get(state.equipped[slot]);
  if (item?.slot === slot && state.completed[item.level] && state.owned.includes(item.id)) return item;
  return null;
}

export function chapterEndLevel(chapter) {
  return (CHAPTERS[CHAPTERS.indexOf(chapter) + 1]?.level ?? LEVEL_COUNT + 1) - 1;
}

export function getChapter(state) {
  return chapterForLevel(state.unlockedLevel);
}

export function getProgressScenes(state, chapter = getChapter(state)) {
  const ride = getEquippedItem(state, 'car');
  const home = getEquippedItem(state, 'home');
  const touringScene = ride?.sceneByChapter?.[chapter.id];
  const localRide = touringScene ? { ...ride, art: touringScene } : ride?.chapter === chapter.id ? ride : null;
  const localHome = home?.chapter === chapter.id ? home : null;
  // The wardrobe is based at Mei's local home. Play highlights the later of the equipped milestones.
  const playUpgrade = (localRide?.level ?? 0) > (localHome?.level ?? 0) ? localRide : localHome;
  return {
    ride: localRide ?? ride,
    home,
    portrait: localHome ?? localRide ?? { name: chapter.location, art: chapter.backdrop },
    play: playUpgrade?.art ?? chapter.playBackdrop,
  };
}

export function itemStatus(state, itemOrId) {
  const item = ITEMS_BY_ID.get(typeof itemOrId === 'string' ? itemOrId : itemOrId?.id);
  if (!item || !state.completed[item.level]) return 'locked';
  if (state.equipped[item.slot] === item.id) return 'equipped';
  if (state.owned.includes(item.id)) return 'owned';
  return state.coins >= item.cost ? 'available' : 'unaffordable';
}

export function equipItem(state, id) {
  const item = ITEMS_BY_ID.get(id);
  if (!item || itemStatus(state, item) !== 'owned') return state;
  if (item.slot === 'shoes' && !footwearPortrait(getLook(state), id)) return state;
  const equipped = keepFittedShoes({ ...state.equipped, [item.slot]: id });
  return { ...state, equipped };
}

export function unequipItem(state, id) {
  const item = ITEMS_BY_ID.get(id);
  if (!item || itemStatus(state, item) !== 'equipped') return state;
  const equipped = { ...state.equipped };
  delete equipped[item.slot];
  return { ...state, equipped: keepFittedShoes(equipped) };
}

export function purchaseItem(state, id) {
  const item = ITEMS_BY_ID.get(id);
  if (!item || itemStatus(state, item) !== 'available') return state;
  const useOnPurchase = item.slot === 'car' || item.slot === 'home';
  return {
    ...state,
    coins: state.coins - item.cost,
    owned: [...state.owned, id],
    equipped: useOnPurchase ? { ...state.equipped, [item.slot]: id } : state.equipped,
  };
}

export function rewardForWin(level, movesLeft) {
  if (!validLevel(level)) return { coins: 0, stars: 0 };
  const spareMoves = validSpareMoves(level, movesLeft);
  const stars = 1 + Number(spareMoves >= 4) + Number(spareMoves >= 8);
  const coins = 24 + 2 * Math.floor((level - 1) / 20) + Math.min(spareMoves, 8);
  return { coins, stars };
}

export function recordWin(state, level, movesLeft, score) {
  if (!validLevel(level) || level > state.unlockedLevel) {
    return { state, coins: 0, stars: 0, firstWin: false };
  }

  const previous = state.completed[level];
  const spareMoves = validSpareMoves(level, movesLeft);
  const bestMoves = Math.max(previous?.movesLeft ?? 0, spareMoves);
  const bestScore = Math.max(previous?.score ?? 0, nonnegativeInteger(score));
  const { coins, stars } = rewardForWin(level, spareMoves);
  const bestReward = rewardForWin(level, bestMoves);
  // Replaying can replenish the wallet, while cleared-level requirements control unlocks.
  const repeat = 8 + Math.floor((level - 1) / 12);
  const earned = previous ? repeat + Math.max(0, coins - previous.coins) : coins;
  const next = {
    ...state,
    coins: state.coins + earned,
    unlockedLevel: Math.min(LEVEL_COUNT, Math.max(state.unlockedLevel, level + 1)),
    completed: {
      ...state.completed,
      [level]: { ...bestReward, movesLeft: bestMoves, score: bestScore },
    },
  };

  return { state: next, coins: earned, stars, firstWin: !previous };
}

export function setSound(state, enabled) {
  return { ...state, sound: Boolean(enabled) };
}

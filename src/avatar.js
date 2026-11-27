import { footwearPortrait } from './wardrobe-fits.js?v=1';

const SIZE = 960;

// Each rectangle encloses one transparent item in a shared artwork sheet.
const bagArt = {
  'utility-tote': { crop: [63, 31, 212, 275], width: 14, grip: [.49, .06] },
  tote: { crop: [357, 30, 247, 275], width: 15, grip: [.51, .06] },
  'denim-tote': { crop: [681, 30, 226, 276], width: 14.5, grip: [.49, .06] },
  crossbody: { crop: [45, 397, 242, 174], width: 14 },
  'leather-satchel': { crop: [356, 359, 246, 220], width: 14, grip: [.52, .07] },
  portfolio: { crop: [670, 393, 250, 175], width: 14, grip: [.73, .19] },
  clutch: { crop: [35, 712, 264, 172], width: 10, grip: [.59, .19] },
  'city-bag': { crop: [348, 651, 260, 264], width: 14.5, grip: [.49, .06] },
  weekender: { crop: [654, 671, 273, 232], width: 18, grip: [.55, .08] },
};

const detailArt = {
  'fabric-tie': { crop: [38, 58, 261, 238], width: 6.4 },
  'silver-studs': { crop: [433, 125, 92, 93], width: 1.3 },
  'jade-charm': { crop: [659, 45, 255, 241], width: 8.5 },
  'gold-hoops': { crop: [98, 375, 152, 220], width: 1.8 },
  'pearl-necklace': { crop: [348, 362, 265, 208], width: 9.5 },
  'sapphire-drops': { crop: [739, 348, 97, 256], width: 1.4 },
};

// Coordinates are percentages of the square portrait. Shoe position is only a camera anchor.
const poses = {
  starter: { bow: [44, 9], ear: [55.8, 12.3], neck: [52, 19], hand: [42, 40], shoeFocus: 48 },
  patched: { bow: [43.8, 9], ear: [55.7, 12.5], neck: [51.9, 19], hand: [42, 40], shoeFocus: 48 },
  cotton: { bow: [43.4, 9], ear: [54.6, 12.5], neck: [51.1, 19.6], hand: [42.5, 43], shoeFocus: 47 },
  market: { bow: [42.6, 8.7], ear: [52.5, 12.2], neck: [49.4, 19.5], hand: [41.5, 43], shoeFocus: 46 },
  workwear: { bow: [46, 9], ear: [57.1, 12.5], neck: [53.3, 19.8], hand: [43.5, 42.8], shoeFocus: 48 },
  linen: { bow: [43.3, 8.7], ear: [54.5, 12.3], neck: [50.7, 20], hand: [41.3, 42.5], shoeFocus: 45 },
  wool: { bow: [42.4, 8.6], ear: [53.3, 12.2], neck: [50, 20], hand: [39.7, 42.7], shoeFocus: 44 },
  silk: { bow: [44.5, 8.6], ear: [55.4, 12.2], neck: [51.4, 19], hand: [41.2, 55] },
  tailoring: { bow: [43.8, 8.7], ear: [54.7, 12.3], neck: [51.2, 18.7], hand: [43.3, 43.5] },
  city: { bow: [44.4, 8.6], ear: [55.8, 12.3], neck: [51.3, 20], hand: [40.5, 55] },
  runway: { bow: [44, 8.6], ear: [54.6, 12.3], neck: [51.4, 19.1], hand: [39.4, 55], shoeFocus: 47 },
  luxury: { bow: [44.4, 8.1], ear: [55.6, 12.1], neck: [51.7, 18.5], hand: [40.5, 54], shoeFocus: 51 },
  coastal: { bow: [43.9, 8.2], ear: [54.9, 12.1], neck: [50.7, 23], hand: [40.1, 55.2] },
};

const cleanPortraits = new Set(['patched', 'silk', 'city', 'runway', 'luxury', 'coastal']);
const relaxedArms = new Set(['silk', 'city', 'runway', 'luxury', 'coastal']);

// Separate corrections for the head, neckline, and grip of fitted portraits.
const fitOffsets = {
  'mei-starter-market-flats': [[-1, 0], [-1, 0], [-1, .5]],
  'mei-cotton-resoled-sneakers': [[0, 0], [0, -.5], [-.5, -.5]],
  'mei-market-market-flats': [[0, 0], [0, 0], [0, -.5]],
  'mei-workwear-street-trainers': [[-.5, 0], [-.5, 0], [0, 0]],
  'mei-workwear-work-boots': [[-.5, 0], [-.5, 0], [-.5, 0]],
  'mei-runway-patent-pumps': [[0, 0], [0, 0], [0, -1]],
  'mei-luxury-pearl-heels': [[0, 0], [0, 0], [-.5, .5]],
};

function portraitPose(lookArt, portrait) {
  const pose = poses[lookArt];
  const offsets = fitOffsets[portrait];
  if (!offsets) return pose;
  const [head, neck, hand] = offsets;
  const move = ([x, y], [dx, dy]) => [x + dx, y + dy];
  return { ...pose, bow: move(pose.bow, head), ear: move(pose.ear, head), neck: move(pose.neck, neck), hand: move(pose.hand, hand) };
}

function box(x, y, width, height) {
  return `left:${x}%;top:${y}%;width:${width}%;height:${height}%`;
}

function sprite(sheet, crop, item, x, y, width, height, transform = '') {
  const [sourceX, sourceY, sourceWidth, sourceHeight] = crop;
  const scale = `${SIZE / sourceWidth * 100}% ${SIZE / sourceHeight * 100}%`;
  const offset = `${sourceX / (SIZE - sourceWidth) * 100}% ${sourceY / (SIZE - sourceHeight) * 100}%`;
  return `<span class="avatar-sprite" data-worn="${item.id}" data-slot="${item.slot}" aria-hidden="true" style="${box(x, y, width, height)};background:url('./assets/avatar-${sheet}.png') ${offset} / ${scale} no-repeat;${transform}"></span>`;
}

function bagLayer(item, pose, portrait, lookArt) {
  const { crop, width, grip } = bagArt[item.art];
  const height = width * crop[3] / crop[2];
  const [handX, handY] = pose.hand;
  if (grip) {
    const [gripX, gripY] = grip;
    const relaxed = relaxedArms.has(lookArt);
    const rotation = `transform-origin:${gripX * 100}% ${gripY * 100}%;transform:rotate(${relaxed ? -5 : -10}deg)`;
    const bag = sprite('bags', crop, item, handX - width * gripX, handY - height * gripY, width, height, rotation);
    // Reuse the matching hand pixels in front of the handle so the grip stays visible.
    const hand = `ellipse(${relaxed ? '1.12% 1.55%' : '1.55% 1.04%'} at ${handX}% ${handY}%)`;
    return `${bag}<img class="avatar-grip" src="${portrait}" alt="" aria-hidden="true" style="clip-path:${hand}">`;
  }

  const x = pose.neck[0] + 3;
  const y = 40;
  const shoulderX = pose.neck[0] - 8.4;
  const shoulderY = pose.neck[1] + .4;
  const dx = x + width * .86 - shoulderX;
  const dy = y + 1.6 - shoulderY;
  const length = Math.hypot(dx, dy);
  const degrees = Math.atan2(dy, dx) * 180 / Math.PI;
  const strap = `<span class="avatar-strap" aria-hidden="true" style="${box(shoulderX, shoulderY, length, .78)};transform:rotate(${degrees}deg)"></span>`;
  return strap + sprite('bags', crop, item, x, y, width, height);
}

function detailLayer(item, pose) {
  const { crop, width } = detailArt[item.art];
  const necklace = item.slot === 'necklace';
  const height = width * crop[3] / crop[2];
  if (item.slot === 'hair') {
    const [x, y] = pose.bow;
    return sprite('details', crop, item, x - width / 2, y - height * .43, width, height, 'transform-origin:50% 43%;transform:rotate(-16deg)');
  }
  const [x, y] = necklace ? pose.neck : pose.ear;
  return sprite('details', crop, item, x - width / 2, y - (necklace ? 0 : .3), width, height);
}

function closeUp(pose, item) {
  switch (item.slot) {
    case 'look': return [50, 34, 2.45];
    case 'hair': return [pose.bow[0] + 4, 13, 3.25];
    case 'necklace': return [pose.neck[0], pose.neck[1] + 4, 3.05];
    case 'jewelry': return [pose.neck[0], 14, 3.2];
    case 'bag': return [item.art === 'crossbody' ? 57 : pose.hand[0], pose.hand[1] + 5, 2.25];
    case 'shoes': return [pose.shoeFocus ?? 50, 90, 3.1];
    default: return [50, 50, 1];
  }
}

export function avatarMarkup(look, worn = [], { description = '', focus = null } = {}) {
  const shoe = worn.find(item => item.slot === 'shoes');
  const fitted = footwearPortrait(look.art, shoe?.id);
  const base = `mei-${look.art}${cleanPortraits.has(look.art) ? '-v2' : ''}`;
  const portrait = `./assets/${fitted ?? base}.png`;
  const pose = portraitPose(look.art, fitted ?? base);
  const fittedShoe = fitted ? ` data-worn="${shoe.id}"` : '';
  const body = `<img class="avatar-body" src="${portrait}" alt="${description}" width="625" height="625"${description ? '' : ' loading="lazy"'}${fittedShoe}>`;
  const layers = worn.filter(item => item.slot !== 'shoes').map(item =>
    item.slot === 'bag' ? bagLayer(item, pose, portrait, look.art) : detailLayer(item, pose)
  ).join('');
  const zoom = focus ? closeUp(pose, focus) : null;
  const framing = zoom ? ` style="--focus-x:${zoom[0]}%;--focus-y:${zoom[1]}%;--avatar-zoom:${zoom[2]}"` : '';
  return `<div class="avatar-figure"${framing}>${body}${layers}</div>`;
}

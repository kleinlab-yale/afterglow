import { SIZE, TILES, LEVELS, createGame, findHintPreview, playSwap, useSupernova, firecrackerArea, useFirecracker } from './engine.js?v=5';
import { createBicycleRun } from './bicycle-run.js?v=5';
import { activityAttemptSeconds, claimActivityAttempt } from './bicycle-attempts.js?v=3';
import { createWokRush } from './wok-rush.js?v=5';
import {
  CHAPTERS, ITEMS, loadProgress, saveProgress, getAvatar, getEquippedItem,
  chapterForLevel, chapterEndLevel, getChapter, getProgressScenes,
  itemStatus, equipItem, unequipItem, purchaseItem, recordWin, setSound,
} from './progression.js?v=12';
import { avatarMarkup } from './avatar.js?v=5';
import { footwearPortrait } from './wardrobe-fits.js?v=2';
import { unlockAudio, releaseAudio, playSound } from './audio.js?v=8';
import { icon } from './icons.js?v=4';
import { bindBoardGestures } from './gestures.js?v=2';
import { showLightning } from './lightning.js';
import {
  MAX_LIVES, LIFE_REFILL_HOURS, STARS_PER_SUPERNOVA, loadPlayResources, savePlayResources,
  lifeStatus, loseLife, rewardCharge, useCharge, setRound,
} from './play-resources.js?v=7';

const byId = id => document.getElementById(id);
const board = byId('board');
const stage = board.parentElement;
const effects = byId('board-effects');
const combo = byId('combo-callout');
const dialog = byId('game-dialog');
const message = byId('game-message');
const themeColor = document.querySelector('meta[name="theme-color"]');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const stageEffects = ['big-drop', 'power-hit', 'major-hit', 'supernova-charging', 'supernova-hit', 'supernova-landing'];
const supernovaChargeMs = 350;
const supernovaHitMs = 690;
const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const defaultPieces = Object.fromEntries(TILES.map(tile => [tile.id, tile]));
const chapterPieces = {
  philadelphia: { orange: { name: 'Liberty Bell', plural: 'Liberty Bells', art: 'liberty-bell' } },
  boston: { rose: { name: 'Red baseball socks', plural: 'Pairs of red baseball socks', art: 'red-baseball-socks' } },
  'the-gold-coast': { orange: { name: 'Nutmeg', plural: 'Nutmegs', art: 'nutmeg' } },
  'new-york-nights': { gold: { name: 'Golden apple', plural: 'Golden apples', art: 'golden-apple' } },
};
const powers = {
  row: { name: 'Row beam', fired: 'Row cleared!', tip: 'Slide it to clear the row it lands in.' },
  column: { name: 'Column beam', fired: 'Column cleared!', tip: 'Slide it to clear the column it lands in.' },
  firecracker: { name: 'Firecracker', fired: 'Firecracker!', tip: 'Slide it to pop its four neighbors.' },
  burst: { name: 'Firecracker bundle', fired: 'Firecracker burst!', tip: 'Slide it to clear a 3×3 area.' },
  prism: { name: 'Prism', fired: 'Color cleared!', tip: 'Slide it into a piece to clear that color.' },
};
const powerMarks = { row: '↔', column: '↕', prism: '✦' };
const swapDirections = { 1: ['→', 'right'], '-1': ['←', 'left'], [SIZE]: ['↓', 'down'], [-SIZE]: ['↑', 'up'] };
const tileSpark = { rose: '#ff97c6', violet: '#e1a6ff', mint: '#86ffda', gold: '#ffe477', blue: '#a4e5ff', orange: '#ffc49c' };
const defaultInstructions = 'Swap neighbors to match 3 in a row or column.';
const defaultLook = { id: 'starter', name: 'Worn Denim', description: 'Mei’s torn work jacket, frayed jeans, and well-worn sneakers.', art: 'starter', cost: 0 };
const stock = [{ ...defaultLook, slot: 'look' }, ...ITEMS].sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
const accessorySlots = ['shoes', 'bag', 'necklace', 'jewelry', 'hair'];
const pageSize = 15;
const coin = '<span class="coin" aria-hidden="true">✦</span>';

let progress = loadProgress();
let resources = loadPlayResources();
let betweenRounds = Boolean(progress.completed[1]);
let game;
let pieces = defaultPieces;
let usedSupernova = false;
let view = 'play';
let filter = 'all';
let journeyChapter = null;
let journeyPage = 0;
let selected = null;
let hint = null;
let busy = false;
let outcome;
let focusIndex = 0;
let toastTimer;
let comboTimer;
let impactTimer;
let armedBooster = null;
let boosterTarget = null;
let boosterDrag = null;
let ignoreBoosterClick = false;

const cells = Array.from({ length: SIZE * SIZE }, (_, index) => {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'tile';
  cell.dataset.index = index;
  cell.tabIndex = index === focusIndex ? 0 : -1;
  board.append(cell);
  return cell;
});

document.querySelectorAll('[data-icon]').forEach(node => {
  node.innerHTML = icon(node.dataset.icon);
});

byId('install-button').hidden = !appleMobile || navigator.standalone === true ||
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

function activateSound(event) {
  if (!event.isTrusted || !progress.sound || document.hidden || navigator.userActivation?.isActive === false) return;
  if (event.type === 'pointerdown' && (event.pointerType !== 'mouse' || event.button !== 0)) return;
  if (event.type === 'pointerup' && event.pointerType === 'mouse') return;
  unlockAudio({ mediaPlayback: appleMobile });
}

for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
  window.addEventListener(type, activateSound, { capture: true, passive: true });
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseAudio();
});
window.addEventListener('pagehide', releaseAudio);

function gem(type, power) {
  const mark = powerMarks[power];
  const badge = mark || power === 'burst' ? `<span class="power-mark ${power}">${mark ?? ''}</span>` : '';
  const art = pieces[type].art;
  const style = art ? ` style="--tile-image:url('./assets/piece-${art}.png')"` : '';
  return `<span class="gem ${type}${power ? ` is-${power}` : ''}"${style} aria-hidden="true">${badge}</span>`;
}

function imagePath(filename) {
  return `./assets/${filename}.jpg`;
}

function showToast(text) {
  const toast = byId('toast');
  clearTimeout(toastTimer);
  toast.textContent = text;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2700);
}

function sound(event, detail) {
  if (progress.sound) playSound(event, detail);
}

function setMessage(text, spokenText = '') {
  message.textContent = text;
  message.classList.toggle('is-hint', Boolean(spokenText));
  if (spokenText) {
    const content = document.createElement('span');
    content.className = 'sr-only';
    content.textContent = ` ${spokenText}`;
    message.append(content);
  }
}

function updateSoundButton() {
  const button = byId('sound-toggle');
  const label = progress.sound ? 'Mute sound' : 'Unmute sound';
  button.innerHTML = icon(progress.sound ? 'sound' : 'mute');
  button.setAttribute('aria-label', label);
  button.title = label;
}

function clockText(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const remainder = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}` : `${minutes}:${remainder}`;
}

function renderResources() {
  const { lives, seconds } = lifeStatus(resources);
  const clock = clockText(seconds);
  const detail = `${lives} of ${MAX_LIVES} lives${seconds ? `. Next life in ${clock}` : ''}`;
  byId('lives-count').textContent = lives;
  byId('lives-clock').hidden = !seconds;
  byId('lives-clock').textContent = clock;
  byId('lives-button').setAttribute('aria-label', detail);
  byId('lives-button').title = detail;
  for (const [kind, name, count] of [
    ['firecracker', 'Large Firecracker', resources.firecrackers],
    ['supernova', 'Supernova', resources.supernovas],
  ]) {
    const button = byId(kind + '-button');
    byId(kind + '-count').textContent = '×' + count;
    button.setAttribute('aria-label', name + ', ' + count + ' available');
    button.disabled = busy || game?.status !== 'playing' || count === 0;
  }
  const countdown = byId('dialog-life-time');
  if (countdown) countdown.textContent = seconds ? `Next life in ${clock}.` : 'Lives full.';
  const retry = dialog.querySelector('[data-action="retry"]');
  if (retry) retry.disabled = lives === 0;
  const summary = dialog.querySelector('[data-life-summary]');
  if (summary) summary.textContent = lives ? `${lives} of ${MAX_LIVES} lives left.` : 'The next round opens when a life refills.';
  renderActivityControls();
}

function renderActivityControls() {
  const chapter = game && chapterForLevel(game.level.id);
  for (const [id, activity] of sideGames) {
    const { button, clock, availability } = activity;
    button.hidden = chapter?.id !== activity.chapter.id;
    if (button.hidden) continue;
    const seconds = activityAttemptSeconds(id, game.level.id);
    clock.hidden = !seconds;
    if (seconds) clock.textContent = clockText(seconds);
    button.disabled = busy || seconds > 0;
    button.title = seconds ? `Next ${availability} in ${clock.textContent}` : 'One attempt every two hours for this level';
  }
}

function updateResources(next) {
  resources = savePlayResources(next);
  renderResources();
}

function clothLevel() {
  return game.level.surface === 'fabric';
}

function renderBoard(colors) {
  colors.forEach((cell, index) => {
    const node = cells[index];
    node.disabled = !cell;
    if (!cell) {
      node.className = 'tile blocked';
      node.innerHTML = '';
      node.tabIndex = -1;
      node.setAttribute('aria-hidden', 'true');
      node.removeAttribute('aria-label');
      delete node.dataset.shape;
      delete node.dataset.power;
      return;
    }
    node.removeAttribute('aria-hidden');
    node.tabIndex = index === focusIndex ? 0 : -1;
    const piece = pieces[cell.type];
    const shape = `${cell.type}/${cell.power ?? ''}/${piece.art ?? ''}`;
    if (node.dataset.shape !== shape) {
      node.dataset.shape = shape;
      node.innerHTML = gem(cell.type, cell.power);
    }
    node.className = `tile${cell.frost ? clothLevel() ? ' fabric' : ' frosted' : ''}`;
    if (cell.power) node.dataset.power = cell.power;
    else delete node.dataset.power;
    const name = cell.power ? powers[cell.power].name : piece.name;
    const matchType = cell.power === 'burst' ? ` (matches ${piece.plural.toLowerCase()})` : '';
    const marking = cell.frost ? clothLevel() ? ' over stitched cloth' : ' over frost' : '';
    node.setAttribute('aria-label', `${name}${matchType}${marking}, row ${Math.floor(index / SIZE) + 1}, column ${index % SIZE + 1}`);
  });
  renderSelection();
}

function renderSelection() {
  const blastTargets = new Set(hint?.blasts?.flatMap(({ targets }) => targets));
  const targets = boosterTarget === null || armedBooster !== 'firecracker'
    ? [] : firecrackerArea(game.board, boosterTarget);
  cells.forEach((node, index) => {
    if (node.disabled) return;
    const isSelected = selected === index;
    const isHintStart = hint?.from === index;
    const isHintEnd = hint?.to === index;
    node.classList.toggle('selected', isSelected);
    node.classList.toggle('hint-from', isHintStart);
    node.classList.toggle('hint-to', isHintEnd);
    node.classList.toggle('hint-match', !isHintStart && !isHintEnd && Boolean(hint?.match?.cells.includes(index)));
    node.classList.toggle('hint-blast', blastTargets.has(index));
    node.classList.toggle('hint-patch', Boolean(hint?.patches.includes(index)));
    node.classList.toggle('booster-target', targets.includes(index) || (armedBooster === 'supernova' && boosterTarget !== null));
    node.classList.toggle('booster-center', index === boosterTarget);
    if (isHintStart) {
      const [arrow, direction] = swapDirections[hint.to - hint.from];
      node.dataset.hint = arrow;
      node.dataset.hintDirection = direction;
    } else {
      delete node.dataset.hint;
      delete node.dataset.hintDirection;
    }
    node.setAttribute('aria-pressed', isSelected);
  });
}

function showHintMessage() {
  const { from, to, match, triggered } = hint;
  const [, direction] = swapDirections[to - from];
  const { type, power } = game.board[from];
  const piece = (power ? powers[power].name : pieces[type].name).toLowerCase();
  const action = selected === null ? `Slide the ${piece} one space ${direction}` : 'Tap the other gold-outlined piece';
  let effect = `fire the ${piece}`;
  if (match) {
    const pattern = match.direction === 'square' ? 'make a 2×2 square' : `match ${match.cells.length} in a ${match.direction}`;
    const blast = triggered.length ? ` and fire the ${powers[triggered[0].power].name.toLowerCase()}` : '';
    effect = `${pattern}${blast}`;
  } else if (power === 'row' || power === 'column') {
    const line = power === 'row' ? Math.floor(to / SIZE) : to % SIZE;
    effect = `clear ${power} ${line + 1}`;
  }
  const coords = index => `row ${Math.floor(index / SIZE) + 1}, column ${index % SIZE + 1}`;
  setMessage(`${action} to ${effect}.`, `Swap ${coords(from)} with ${coords(to)}.`);
}

function renderHud(remaining = game.remaining, score = game.score) {
  const movesCount = byId('moves-count');
  movesCount.textContent = game.moves;
  movesCount.parentElement.classList.toggle('is-low', game.moves <= 4);
  byId('score-count').textContent = score.toLocaleString();
  byId('goals').innerHTML = Object.entries(remaining).map(([type, count]) => {
    const label = type === 'frost' ? clothLevel() ? 'Cloth squares' : 'Frost squares' : pieces[type].plural;
    const picture = type === 'frost' ? `<span class="${clothLevel() ? 'fabric' : 'frost'}-sample" aria-hidden="true"></span>` : gem(type);
    return `<span class="goal${count ? '' : ' is-done'}" title="${count ? `${count} ${label} remaining` : `${label} goal complete`}"><span class="sr-only">${label} ${count ? `${count} remaining` : 'goal complete'}</span>${picture}<span aria-hidden="true">${count || '✓'}</span></span>`;
  }).join('');
}

function startLevel(level, focus = true, cached) {
  if (busy || level > progress.unlockedLevel || !LEVELS[level - 1]) return;
  if (!cached && lifeStatus(resources).lives === 0) {
    showLives(level);
    return;
  }
  game = cached?.game ?? createGame(level);
  const chapter = chapterForLevel(game.level.id);
  pieces = { ...defaultPieces, ...chapterPieces[chapter.id] };
  usedSupernova = cached?.boosted ?? false;
  betweenRounds = game.status === 'lost' && Boolean(progress.completed[1]);
  outcome = game.status === 'lost' ? { status: 'lost' } : null;
  if (!cached) updateResources(setRound(resources, game));
  selected = null;
  armedBooster = null;
  boosterTarget = null;
  focusIndex = game.board.findIndex(Boolean);
  gestures.cancel();
  clearTimeout(comboTimer);
  clearTimeout(impactTimer);
  stage.classList.remove(...stageEffects);
  effects.replaceChildren();
  combo.textContent = '';
  combo.classList.remove('pop');
  hint = level === 1 && !game.level.legacyOpening && game.status === 'playing' && game.moves === game.level.moves
    ? findHintPreview(game.board, game.remaining) : null;
  board.setAttribute('aria-label', game.level.shape
    ? `${game.level.shape}-shaped board, ${game.board.filter(Boolean).length} playable positions`
    : '7 by 7 puzzle board');
  document.body.dataset.chapter = chapter.art;
  document.body.dataset.district = chapter.id;
  byId('level-number').textContent = `Level ${level}`;
  byId('level-title').textContent = game.level.title;
  byId('level-location').textContent = chapter.location;
  const hasMarkers = Boolean(game.level.goals.frost);
  byId('goals-label').textContent = hasMarkers ? Object.keys(game.level.goals).length === 1 ? 'Clear the board' : 'Clear and collect' : 'Collect';
  const objective = byId('puzzle-objective');
  objective.hidden = !hasMarkers;
  objective.textContent = clothLevel() ? 'Match or blast over each stitched patch.' : 'Match or blast over each frosted patch.';
  const openingTip = game.level.legacyOpening && game.status === 'playing'
    ? 'Tap Restart to try the easier layout for free.'
    : game.level.shape && game.moves === game.level.moves
    ? game.level.id === 4 ? 'Slide the firecracker. Match 2×2 to make another.' : 'Match 2×2 for a firecracker.'
    : defaultInstructions;
  if (hint) showHintMessage();
  else setMessage(game.status === 'lost' ? 'Round finished. Try the level again.' : openingTip);
  renderBoard(game.board);
  renderHud();
  updateControls();
  showView('play', focus);
  if (game.status === 'lost') showOutcome();
}

function updateControls() {
  const finished = game.status !== 'playing';
  byId('hint-button').disabled = busy || finished;
  byId('restart-button').disabled = busy;
  byId('supernova-button').disabled = busy || finished || !resources.supernovas;
  byId('firecracker-button').disabled = busy || finished || !resources.firecrackers;
  byId('play-wardrobe').disabled = busy || (finished && !betweenRounds);
  renderActivityControls();
  board.setAttribute('aria-busy', busy);
  stage.querySelector('.finish-panel')?.remove();
  if (finished && !busy && !dialog.open) {
    const finish = document.createElement('div');
    finish.className = 'finish-panel';
    finish.innerHTML = `<button type="button" class="button button-primary" data-action="result">${game.status === 'won' ? 'See rewards' : 'Try again'}</button>`;
    stage.append(finish);
  }
}

function itemPhoto(item) {
  return imagePath(item.art);
}

function outfitPhoto(look, chapter, { scene, worn = [], focus } = {}) {
  const description = scene ? `Mei wearing ${[look.name, ...worn.map(item => item.name)].join(', ')}` : '';
  return `<div class="outfit-composite" style="--outfit-scene:url('${imagePath(scene?.art ?? chapter.backdrop)}')">${avatarMarkup(look, worn, { description, focus })}</div>`;
}

function activeLook() {
  return getEquippedItem(progress, 'look') ?? defaultLook;
}

function needsFittedOutfit(item) {
  return item.slot === 'shoes' && !footwearPortrait(activeLook().art, item.id);
}

function ownedShoeFits(shoe) {
  return stock.filter(look => look.slot === 'look' && footwearPortrait(look.art, shoe.id)
    && ['owned', 'equipped'].includes(wardrobeStatus(look)));
}

function currentWardrobe(preview, fit) {
  let look = preview?.slot === 'look' ? preview : activeLook();
  if (preview?.slot === 'shoes') {
    const choices = ownedShoeFits(preview);
    look = choices.find(option => option.id === fit) ?? choices.find(option => option.id === look.id) ?? choices.at(-1) ?? look;
  }
  const worn = accessorySlots.map(slot => preview?.slot === slot ? preview : getEquippedItem(progress, slot))
    .filter(item => item && (item.slot !== 'shoes' || footwearPortrait(look.art, item.id)));
  return { look, worn };
}

function portrait(chapter) {
  const avatar = getAvatar(progress);
  const { look, worn } = currentWardrobe();
  const scenes = getProgressScenes(progress, chapter);
  const lifestyle = [scenes.ride, scenes.home].filter(Boolean);
  const portraitContent = `<section class="panel portrait-panel" aria-label="Mei’s current look">
    <div class="portrait-stage${scenes.portrait.slot === 'car' ? ' with-ride' : ''}">
      ${outfitPhoto(look, chapter, { scene: scenes.portrait, worn })}
      <span class="photo-label">${icon('pin')} ${scenes.portrait.name}</span>
    </div>
    <div class="portrait-caption">
      <div><p class="eyebrow">Current look</p><h2>${avatar.name}</h2><p class="portrait-look">${look.name} · ${look.description}</p></div>
    </div>
    ${worn.length ? `<div class="equipped-detail" aria-label="Worn accessories">${worn.map(item => `<span>${item.name}</span>`).join('')}</div>` : ''}
  </section>`;
  if (!lifestyle.length) return portraitContent;
  return portraitContent + `<div class="owned-vistas">${lifestyle.map(item => {
    return `<article class="panel vista"><img src="${itemPhoto(item)}" alt="" loading="lazy"><div><h3>${item.name}</h3><p>${item.slot === 'car' ? 'Mei’s ride' : 'Mei’s space'}</p></div></article>`;
  }).join('')}</div>`;
}

function wearable(item) {
  return item.slot === 'look' || accessorySlots.includes(item.slot);
}

function wardrobeStatus(item) {
  if (item.id !== 'starter') return itemStatus(progress, item);
  return activeLook().id === 'starter' ? 'equipped' : 'owned';
}

function wardrobeButton(item, status, { detail, fit } = {}) {
  const starter = item.id === 'starter';
  const canWear = wearable(item);
  const alternate = fit && fit.id !== activeLook().id;
  const chooseFit = status === 'owned' && !fit && needsFittedOutfit(item);
  const action = {
    equipped: { label: starter ? 'Currently worn' : canWear ? 'Remove' : 'In use', id: 'unequip', disabled: starter || !canWear },
    owned: chooseFit ? { label: 'Choose outfit', id: 'try-on' }
      : { label: alternate ? `Wear with ${fit.name}` : canWear ? 'Wear this' : 'Equip', id: 'equip' },
    available: { label: `Buy ${coin} ${item.cost.toLocaleString()} <span class="sr-only">coins</span>`, id: 'purchase' },
    unaffordable: { label: `${coin} ${item.cost.toLocaleString()} needed`, disabled: true },
    locked: { label: `${icon('lock')} Clear Level ${item.level}`, disabled: true },
  }[status];
  const label = action.id === 'purchase' ? `Buy ${item.name} for ${item.cost} coins` : `${item.name}: ${action.label.replace(/<[^>]+>/g, '').trim()}`;
  const primary = status === 'available' || (detail !== undefined && action.id === 'equip');
  return `<button type="button" class="button ${primary ? 'button-primary' : 'button-secondary'}" data-action="${action.id ?? ''}" data-item="${item.id}"${detail === undefined ? '' : ` data-detail="${Number(detail)}"`}${fit ? ` data-fit="${fit.id}"` : ''}${chooseFit ? ' aria-haspopup="dialog"' : ''} aria-label="${label}" ${action.disabled ? 'disabled' : ''}>${action.label}</button>`;
}

function shopCard(item, chapter, preview = false) {
  const status = wardrobeStatus(item);
  const badge = preview ? `${icon('lock')} Next unlock`
    : status === 'equipped' ? `${icon('check')} ${wearable(item) ? 'Wearing' : 'Equipped'}` : status === 'owned' ? 'Owned' : '';
  const hasTryOn = wearable(item) && status !== 'locked' && !(status === 'owned' && needsFittedOutfit(item));
  const tryOn = hasTryOn ? `<button type="button" class="button button-quiet" data-action="try-on" data-item="${item.id}" aria-label="Try on ${item.name}" aria-haspopup="dialog">Try on</button>` : '';
  return `<article class="panel shop-card${status === 'equipped' ? ' is-worn' : ''}${preview ? ' is-preview' : ''}">
    <div class="shop-photo">
      ${item.slot === 'look' ? outfitPhoto(item, chapter) : `<img src="${itemPhoto(item)}" alt="" width="510" height="510" loading="lazy">`}
      ${badge ? `<span class="shop-status">${badge}</span>` : ''}
    </div>
    <h3>${item.name}</h3><p>${item.description}</p>
    <div class="shop-actions">${tryOn}${wardrobeButton(item, status)}</div>
  </article>`;
}

function renderShop() {
  const chapter = getChapter(progress);
  const chapterEnd = chapterEndLevel(chapter);
  const clearedHere = Math.max(0, Object.keys(progress.completed).length - chapter.level + 1);
  const nextLevel = stock.find(item => item.chapter === chapter.id && itemStatus(progress, item) === 'locked')?.level;
  byId('wardrobe-portrait').innerHTML = portrait(chapter);
  byId('wardrobe-chapter').textContent = chapter.name;
  byId('wardrobe-chapter-progress').textContent = `${clearedHere} of ${chapterEnd - chapter.level + 1} cleared`;
  byId('wardrobe-milestone').textContent = nextLevel ? `Next reward after Level ${nextLevel}`
    : chapterEnd < LEVELS.length ? `Next chapter after Level ${chapterEnd}` : 'Every reward is available to collect.';
  const selection = stock.filter(item => filter === 'all' || item.slot === filter
    || (filter === 'jewelry' && ['hair', 'necklace'].includes(item.slot))
    || (filter === 'lifestyle' && ['car', 'home'].includes(item.slot)));
  const cards = selection.map(item => {
    const locked = item.id !== 'starter' && itemStatus(progress, item) === 'locked';
    const preview = locked && item.level === nextLevel;
    return locked && !preview ? '' : shopCard(item, chapter, preview);
  });
  if (cards.some(card => !card)) {
    cards.push(`<article class="panel shop-card mystery-reward">
      <div class="shop-photo mystery-art">${icon('lock')}</div><h3>Locked rewards</h3>
      <p>Clear more levels to reveal them.</p>
    </article>`);
  }
  byId('shop-grid').innerHTML = cards.join('');
  document.querySelectorAll('[data-filter]').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.filter === filter);
  });
}

function starsMarkup(count) {
  return `<span class="stars" aria-label="${count} of 3 stars">${['1', '2', '3'].map((_, index) => `<span aria-hidden="true" class="${index < count ? 'filled' : 'empty'}">${index < count ? '★' : '☆'}</span>`).join('')}</span>`;
}

function renderJourney() {
  const cleared = Object.keys(progress.completed).length;
  byId('journey-progress').textContent = `${cleared} of ${LEVELS.length} levels cleared`;
  const unlockedChapter = CHAPTERS.indexOf(getChapter(progress));
  if (journeyChapter === null) {
    journeyChapter = unlockedChapter;
    journeyPage = Math.floor((progress.unlockedLevel - CHAPTERS[journeyChapter].level) / pageSize);
  }
  const visibleChapters = CHAPTERS.slice(0, unlockedChapter + 1);
  const chapterCards = visibleChapters.map((chapter, index) => {
    const last = chapterEndLevel(chapter);
    const count = last - chapter.level + 1;
    const wins = Math.max(0, Math.min(cleared, last) - chapter.level + 1);
    return `<button class="panel chapter-card" type="button" data-chapter-index="${index}" aria-pressed="${journeyChapter === index}">
      <span class="chapter-photo"><img src="${imagePath(chapter.backdrop)}" alt="" width="625" height="625" loading="lazy"><span>${chapter.location}</span></span>
      <span class="chapter-body"><strong class="chapter-name">${chapter.name}</strong><span class="chapter-summary">${wins} / ${count} cleared</span></span>
    </button>`;
  });
  if (visibleChapters.length < CHAPTERS.length) {
    chapterCards.push(`<div class="panel chapter-card mystery-chapter"><div class="chapter-photo mystery-art">${icon('lock')}</div>
      <div class="chapter-body"><strong class="chapter-name">Next chapter</strong><span class="chapter-summary">Clear Level ${chapterEndLevel(CHAPTERS[unlockedChapter])}</span></div>
    </div>`);
  }
  byId('journey-grid').innerHTML = chapterCards.join('');
  const chapter = CHAPTERS[journeyChapter];
  const limit = chapterEndLevel(chapter);
  const lastPage = Math.floor((limit - chapter.level) / pageSize);
  journeyPage = Math.min(lastPage, Math.max(0, journeyPage));
  const first = chapter.level + journeyPage * pageSize;
  const last = Math.min(limit, first + pageSize - 1);
  const levels = LEVELS.slice(first - 1, last).map(level => {
    const locked = level.id > progress.unlockedLevel;
    const best = progress.completed[level.id];
    const preview = level.id === progress.unlockedLevel + 1;
    const name = locked && !preview ? 'Locked' : level.title;
    return `<button class="level-button${preview ? ' is-preview' : locked ? ' is-locked' : ''}" type="button" data-level="${level.id}" ${locked ? 'disabled' : ''} ${progress.unlockedLevel === level.id ? 'aria-current="step"' : ''} aria-label="Level ${level.id}, ${name}${preview ? ', locked' : best ? `, ${best.stars} stars` : ''}">
      <span class="level-num">${level.id}</span><span class="level-name">${name}</span>
      ${locked ? icon('lock') : best ? starsMarkup(best.stars) : icon('arrow')}
    </button>`;
  }).join('');
  byId('journey-chapter').innerHTML = `<section class="panel chapter-levels" aria-label="${chapter.name} levels">
    <div class="chapter-levels-head"><div><h2>${chapter.name}</h2><p>Levels ${first}–${last}</p></div>
      <div class="journey-paging">
        <button type="button" class="icon-button previous" data-page="-1" aria-label="Previous levels" ${journeyPage === 0 ? 'disabled' : ''}>${icon('arrow')}</button>
        <button type="button" class="icon-button" data-page="1" aria-label="Next levels" ${journeyPage >= lastPage ? 'disabled' : ''}>${icon('arrow')}</button>
      </div>
    </div><div class="level-list">${levels}</div>
  </section>`;
}

function renderProgress() {
  byId('wallet-count').textContent = progress.coins.toLocaleString();
  if (view === 'wardrobe') renderShop();
  if (view === 'journey') renderJourney();
}

function showView(next, focus = true) {
  const activeRound = game?.status === 'playing';
  if (next === 'journey' && !betweenRounds) return;
  if (next === 'wardrobe' && (busy || (!activeRound && !betweenRounds))) return;
  const changed = view !== next;
  if (changed && view === 'play') {
    gestures.cancel();
    cancelBooster();
  }
  view = next;
  const playing = view === 'play';
  document.body.classList.toggle('view-play', playing);
  themeColor.content = playing ? '#241726' : '#f7f4fc';
  byId('world-nav').hidden = playing || activeRound;
  byId('wallet').hidden = playing;
  byId('world-footer').hidden = playing;
  for (const name of ['play', 'wardrobe', 'journey']) byId(`${name}-view`).hidden = name !== view;
  document.querySelectorAll('.nav [data-view]').forEach(button => {
    if (button.dataset.view === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (playing) {
    const chapter = chapterForLevel(game.level.id);
    document.body.style.setProperty('--play-scene', `url('${imagePath(getProgressScenes(progress, chapter).play)}')`);
  } else {
    const label = activeRound ? `Resume Level ${game.level.id}`
      : progress.completed[LEVELS.length] ? 'Replay final level' : `Play Level ${progress.unlockedLevel}`;
    byId(`${view}-return`).innerHTML = `${label} ${icon(activeRound ? 'puzzle' : 'arrow')}`;
  }
  if (view === 'wardrobe') renderShop();
  if (view === 'journey') renderJourney();
  if (changed || playing) {
    if (focus) byId(playing ? 'level-title' : `${view}-title`).focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function showTryOn(item, closeUp = item.slot !== 'shoes', selectedFit) {
  let status = wardrobeStatus(item);
  if (!wearable(item) || status === 'locked') return;
  const chapter = getChapter(progress);
  const { look, worn } = currentWardrobe(item, selectedFit);
  const { portrait: scene } = getProgressScenes(progress, chapter);
  const fit = item.slot === 'shoes' ? look : null;
  if (fit && fit.id !== activeLook().id && status === 'equipped') status = 'owned';
  const canZoom = item.slot !== 'look' || item.art === 'patched';
  const detail = canZoom && closeUp;
  const mode = status === 'equipped' ? 'Wearing now' : status === 'owned' ? 'Trying on · Owned' : 'Trying on';
  const choices = fit ? ownedShoeFits(item) : [];
  const currentShoes = getEquippedItem(progress, 'shoes');
  let fitControl = '';
  if (choices.length > 1) {
    fitControl = `<div class="fit-options" role="group" aria-label="Choose a fitted outfit">${choices.map(option =>
      `<button type="button" class="button button-quiet" data-action="try-on-fit" data-item="${item.id}" data-fit="${option.id}" data-detail="${Number(detail)}" aria-pressed="${option.id === fit.id}">${option.name}</button>`
    ).join('')}</div>`;
  } else if (fit) {
    fitControl = `<p class="fit-note">Styled with ${fit.name}</p>`;
  } else if (item.slot === 'look' && currentShoes && !footwearPortrait(look.art, currentShoes.id)) {
    fitControl = '<p class="fit-note">Mei will wear the shoes that come with this outfit.</p>';
  }
  const zoomButton = canZoom ? `<button type="button" class="button button-quiet" data-action="try-on-zoom" data-item="${item.id}" data-detail="${Number(!detail)}"${fit ? ` data-fit="${fit.id}"` : ''}>${detail ? 'Full look' : 'Close-up'}</button>` : '';
  openDialog(`<p class="eyebrow">${mode}</p><h2 id="dialog-title">${item.name}</h2>
    <div class="try-on-portrait${detail ? ' is-close-up' : ''}${fitControl ? ' with-fit-controls' : ''}">${outfitPhoto(look, chapter, { scene, worn, focus: detail ? item : null })}</div>
    ${fitControl}
    <div class="modal-actions">${zoomButton}${wardrobeButton(item, status, { detail, fit })}</div>`);
}

function wearLook(state, look) {
  return look.id === 'starter' ? unequipItem(state, state.equipped.look) : equipItem(state, look.id);
}

function shopAction(button) {
  if (view !== 'wardrobe') return;
  const { action, item: id, fit, detail } = button.dataset;
  const item = stock.find(piece => piece.id === id);
  if (!item) return;
  if (action === 'try-on' || action === 'try-on-zoom' || action === 'try-on-fit') {
    showTryOn(item, detail === undefined ? undefined : detail === '1', fit);
    if (action === 'try-on-zoom') dialog.querySelector('[data-action="try-on-zoom"]')?.focus({ preventScroll: true });
    if (action === 'try-on-fit') dialog.querySelector('[data-action="try-on-fit"][aria-pressed="true"]')?.focus({ preventScroll: true });
    return;
  }
  const fromTryOn = dialog.open && dialog.contains(button);
  const before = progress;
  if (action === 'purchase') progress = purchaseItem(progress, id);
  else if (action === 'unequip') progress = unequipItem(progress, id);
  else if (action === 'equip') {
    const current = activeLook();
    const shoe = getEquippedItem(progress, 'shoes');
    if (!fromTryOn && (needsFittedOutfit(item) || (item.slot === 'look' && shoe && !footwearPortrait(item.art, shoe.id)))) {
      showTryOn(item);
      return;
    }
    if (item.slot === 'look') progress = wearLook(progress, item);
    else if (item.slot === 'shoes') {
      const { look } = currentWardrobe(item, fit);
      const outfit = look.id === current.id ? progress : wearLook(progress, look);
      const dressed = itemStatus(outfit, item) === 'equipped' ? outfit : equipItem(outfit, id);
      if (itemStatus(dressed, item) === 'equipped') progress = dressed;
    } else progress = equipItem(progress, id);
  }
  if (progress === before) return;
  saveProgress(progress);
  renderProgress();
  if (fromTryOn && action !== 'unequip') {
    showTryOn(item, detail === '1', fit);
    (dialog.querySelector('[data-action="equip"], [data-action="unequip"]:not(:disabled)') ?? dialog.querySelector('.modal-close'))?.focus({ preventScroll: true });
  } else {
    if (fromTryOn) dialog.close();
    byId('shop-grid').querySelector(`.shop-actions button[data-item="${id}"]:not(.button-quiet, :disabled)`)?.focus({ preventScroll: true });
  }
  sound(action === 'purchase' ? 'purchase' : 'swap');
  const { name } = item;
  if (action === 'purchase') showToast(`${name} added to your collection.`);
  else showToast(action === 'equip' ? `${name} equipped.` : `${name} returned to your wardrobe.`);
}

function openDialog(content) {
  byId('dialog-content').innerHTML = `<div class="modal-card"><button type="button" class="icon-button modal-close" data-action="close" aria-label="Close">${icon('close')}</button>${content}</div>`;
  if (!dialog.open) dialog.showModal();
  renderResources();
}

function showInstallGuide() {
  if (busy) return;
  openDialog(`<h2 id="dialog-title">Play like an app</h2>
    <p>Open Afterglow without Safari’s address and tab bars.</p>
    <ol class="modal-rules">
      <li>Hold your iPhone upright and open Safari’s <strong>Share</strong> menu.</li>
      <li>Choose <strong>Add to Home Screen</strong> under <strong>View More</strong> if needed.</li>
      <li>Turn on <strong>Open as Web App</strong> if shown, tap <strong>Add</strong>, then launch Afterglow from its icon.</li>
    </ol>
    <p class="install-note">The Home Screen app keeps its own save.</p>
    <div class="modal-actions"><button type="button" class="button button-primary" data-action="close">Got it</button></div>`);
}

function showLives(level) {
  const { lives } = lifeStatus(resources);
  openDialog(`<p class="eyebrow">Lives</p><h2 id="dialog-title">${lives ? `${lives} of ${MAX_LIVES} lives` : 'Out of lives'}</h2>
    <p>Each failed round uses one life. One life refills every ${LIFE_REFILL_HOURS} hours.</p>
    <p id="dialog-life-time"></p>
    <div class="modal-actions">${level
      ? `<button type="button" class="button button-primary" data-action="retry" data-retry-level="${level}">Play Level ${level}</button>`
      : '<button type="button" class="button button-primary" data-action="close">Got it</button>'}</div>`);
}

const puzzleSurfaces = [byId('main'), document.querySelector('.topbar')];
const sideGames = new Map([
  ['bicycle', { chapter: CHAPTERS[0], availability: 'ride', create: createBicycleRun, screen: 'bicycle-view' }],
  ['wok', { chapter: CHAPTERS[1], availability: 'shift', create: createWokRush, screen: 'wok-view', template: 'wok-station-template' }],
].filter(([, activity]) => byId(activity.screen) && (!activity.template || byId(activity.template))));
for (const [id, activity] of sideGames) {
  activity.button = byId(id + '-button');
  activity.clock = byId(id + '-clock');
  activity.game = activity.create(byId(activity.screen), {
    sound,
    clockText,
    async onStart(level) {
      const allowed = await claimActivityAttempt(id, level);
      renderActivityControls();
      return allowed;
    },
    onWin() {
      updateResources({ ...resources, firecrackers: resources.firecrackers + 1 });
    },
    onExit() {
      for (const surface of puzzleSurfaces) surface.inert = false;
      document.body.classList.remove('view-ride');
      const button = activity.button;
      (button.disabled ? byId('level-title') : button).focus({ preventScroll: true });
    },
  });
}

function openActivity(id) {
  const activity = sideGames.get(id);
  if (!activity || !game || busy || view !== 'play' || activity.button.hidden || activityAttemptSeconds(id, game.level.id)) return;
  cancelBooster();
  gestures.cancel();
  for (const surface of puzzleSurfaces) surface.inert = true;
  document.body.classList.add('view-ride');
  activity.game.open(game.level.id);
}

function cancelBooster() {
  if (!armedBooster) return;
  byId(armedBooster + '-button').setAttribute('aria-pressed', 'false');
  armedBooster = null;
  boosterTarget = null;
  setMessage(defaultInstructions);
  renderSelection();
}

function armBooster(kind) {
  cancelBooster();
  armedBooster = kind;
  hint = null;
  selected = null;
  byId(kind + '-button').setAttribute('aria-pressed', 'true');
  renderSelection();
}

function useBooster(index) {
  if (busy || !armedBooster || game?.status !== 'playing') return;
  const kind = armedBooster;
  const result = kind === 'supernova' ? useSupernova(game) : useFirecracker(game, index);
  if (!result.valid) return;
  cancelBooster();
  if (kind === 'supernova') {
    usedSupernova = true;
    resources = useCharge(resources);
  } else {
    resources = { ...resources, firecrackers: resources.firecrackers - 1 };
  }
  void animateRound(result);
}

const boosterTray = byId('board-boosters');
const boosterGhost = document.createElement('div');
boosterGhost.className = 'booster-ghost';
boosterGhost.setAttribute('aria-hidden', 'true');
boosterGhost.hidden = true;
document.body.append(boosterGhost);

boosterTray.addEventListener('pointerdown', event => {
  const button = event.target.closest('[data-booster]:not(:disabled)');
  if (!button || event.button !== 0 || event.isPrimary === false || boosterDrag) return;
  ignoreBoosterClick = false;
  boosterDrag = { id: event.pointerId, button, x: event.clientX, y: event.clientY, moved: false };
  button.setPointerCapture(event.pointerId);
});

boosterTray.addEventListener('pointermove', event => {
  if (boosterDrag?.id !== event.pointerId) return;
  if (!boosterDrag.moved) {
    if (Math.hypot(event.clientX - boosterDrag.x, event.clientY - boosterDrag.y) < 7) return;
    boosterDrag.moved = true;
    armBooster(boosterDrag.button.dataset.booster);
    boosterGhost.replaceChildren(boosterDrag.button.firstElementChild.cloneNode(true));
    boosterGhost.hidden = false;
    setMessage('Drop on a tile to use this booster.');
  }
  boosterGhost.style.transform = 'translate(' + event.clientX + 'px,' + event.clientY + 'px) translate(-50%,-50%)';
  const tile = tileIndex(document.elementFromPoint(event.clientX, event.clientY));
  if (tile === boosterTarget) return;
  boosterTarget = tile;
  renderSelection();
});

function endBoosterDrag(event, drop) {
  if (boosterDrag?.id !== event.pointerId) return;
  const moved = boosterDrag.moved;
  boosterDrag = null;
  if (!moved) return;
  ignoreBoosterClick = true;
  boosterGhost.hidden = true;
  const index = drop ? tileIndex(document.elementFromPoint(event.clientX, event.clientY)) : null;
  if (index === null) cancelBooster();
  else useBooster(index);
}

boosterTray.addEventListener('pointerup', event => endBoosterDrag(event, true));
boosterTray.addEventListener('pointercancel', event => endBoosterDrag(event, false));
boosterTray.addEventListener('lostpointercapture', event => endBoosterDrag(event, false));
boosterTray.addEventListener('click', event => {
  const button = event.target.closest('[data-booster]:not(:disabled)');
  if (!button || (ignoreBoosterClick && event.detail > 0)) return;
  const kind = button.dataset.booster;
  if (armedBooster === kind) {
    cancelBooster();
    return;
  }
  armBooster(kind);
  setMessage('Choose a tile, then tap it again to use the booster.');
  if (event.detail === 0) focusTile(focusIndex, true);
});

function restartLevel() {
  if (busy || !game) return;
  cancelBooster();
  if (game.status !== 'playing' || game.level.legacyOpening || (game.moves === game.level.moves && !usedSupernova)) {
    startLevel(game.level.id);
    return;
  }
  openDialog(`<p class="eyebrow">Level ${game.level.id}</p><h2 id="dialog-title">Restart this round?</h2>
    <p>Restarting a round you’ve already played uses one life.</p>
    <div class="modal-actions"><button type="button" class="button button-secondary" data-action="close">Keep playing</button>
    <button type="button" class="button button-primary" data-action="confirm-restart">Restart round</button></div>`);
}

function unlockPreviews(level) {
  const chapter = getChapter(progress);
  const previews = ITEMS.filter(item => item.level === level).map(item => ({
    name: item.name,
    photo: item.slot === 'look' ? outfitPhoto(item, chapter) : `<img src="${itemPhoto(item)}" alt="">`,
  }));
  if (chapter.level === level + 1) {
    previews.push({ name: chapter.name, photo: `<img src="${imagePath(chapter.backdrop)}" alt="">` });
  }
  return previews.length ? `<ul class="reward-previews" aria-label="New unlocks">${previews.map(({ name, photo }) =>
    `<li><div class="reward-photo">${photo}</div><span>${name} unlocked</span></li>`
  ).join('')}</ul>` : '';
}

function showOutcome() {
  if (!outcome) return;
  const number = game.level.id;
  if (outcome.status === 'lost') {
    const { lives } = lifeStatus(resources);
    openDialog(`<p class="eyebrow">Level ${number}</p><h2 id="dialog-title">${lives ? 'Out of moves' : 'Out of lives'}</h2>
      <p><span data-life-summary></span> <span id="dialog-life-time"></span></p>
      <div class="modal-actions"><button type="button" class="button button-primary" data-action="retry" data-retry-level="${number}">Retry Level ${number}</button>
      ${betweenRounds ? '<button type="button" class="button button-secondary" data-action="reward-wardrobe">Visit wardrobe</button>' : ''}</div>`);
    return;
  }
  const last = number === LEVELS.length;
  const shopReady = ITEMS.some(item => itemStatus(progress, item) === 'available');
  const previews = outcome.firstWin ? unlockPreviews(number) : '';
  const reward = outcome.coins
    ? `<div class="modal-reward">${coin} +${outcome.coins.toLocaleString()} <span class="sr-only">Style Coins</span></div>`
    : '<p>Your best reward for this level is already in your wallet.</p>';
  openDialog(`<p class="eyebrow">Level ${number} complete</p><h2 id="dialog-title">${last ? 'Journey complete!' : 'Level cleared!'}</h2>
    <div>${starsMarkup(outcome.stars)}</div>${reward}
    ${outcome.supernovas ? '<p class="booster-progress">✷ Supernova earned</p>' : ''}
    ${last ? `<p>You’ve cleared all ${LEVELS.length} levels.</p>` : ''}
    ${previews || (shopReady && !last ? '<p>Mei has an upgrade available in the wardrobe.</p>' : '')}
    <div class="modal-actions">
    <button type="button" class="button ${shopReady || last ? 'button-primary' : 'button-secondary'}" data-action="reward-wardrobe">${icon('hanger')} Visit wardrobe</button>
    ${last ? '<button type="button" class="button button-secondary" data-action="reward-journey">View journey</button>' : `<button type="button" class="button ${shopReady ? 'button-secondary' : 'button-primary'}" data-action="next">Play Level ${progress.unlockedLevel} ${icon('arrow')}</button>`}</div>`);
}

function showHelp() {
  const powerGuide = [
    ['row', 'violet', 'Match 4 across', 'Clears left to right in the row it lands in'],
    ['column', 'blue', 'Match 4 down', 'Clears top to bottom in the column it lands in'],
    ['firecracker', 'rose', 'Match 2 × 2 on a shaped board', 'Pops its four neighbors'],
    ['burst', 'orange', 'Match in a T or L', 'Clears a 3 × 3 area'],
    ['prism', 'rose', 'Match 5 in a line', 'Clears the color it swaps with'],
  ];
  openDialog(`<h2 id="dialog-title">How to play</h2>
    <p>Swap two neighbors to line up 3 or more matching pieces in a row or column. Finish the goals before you run out of moves.</p>
    <h3 class="rules-title">Power pieces</h3>
    <p>Slide a power piece one space to fire it, even without a match. A match or blast can also set one off. A firecracker bundle matches the piece on its badge.</p>
    <ul class="rules-powers">${powerGuide.map(([power, type, create, effect]) =>
      `<li>${gem(type, power)}<span><strong>${powers[power].name}</strong><small>${create} · ${effect}</small></span></li>`
    ).join('')}</ul>
    <ul class="modal-rules">
      <li>The gold hint arrow shows where to move. Blue squares show what the blast will hit.</li>
      <li>Match or blast the pieces on top of stitched cloth or frost to clear those patches.</li>
      <li>Losing a round costs one life. A life refills every ${LIFE_REFILL_HOURS} hours.</li>
      <li>You can also tap two neighbors. On a keyboard, use arrow keys and Enter or Space.</li>
    </ul>
    <div class="modal-actions"><button type="button" class="button button-primary" data-action="close">Got it</button></div>`);
}

function cellCoords(index) {
  return [index % SIZE, Math.floor(index / SIZE)];
}

function gridPoint(index) {
  const cell = cells[index];
  return { x: cell.offsetLeft + cell.offsetWidth / 2, y: cell.offsetTop + cell.offsetHeight / 2 };
}

function boardStepSize() {
  return cells[1].offsetLeft - cells[0].offsetLeft;
}

function effectElement(className, index) {
  const element = document.createElement('span');
  const { x, y } = gridPoint(index);
  element.className = className;
  element.style.setProperty('--x', `${x}px`);
  element.style.setProperty('--y', `${y}px`);
  effects.append(element);
  setTimeout(() => element.remove(), 980);
  return element;
}

function sparks(step, impactDelays, strong = false) {
  if (motionPreference.matches) return;
  if (step.supernova) effectElement('blast supernova', Math.floor(SIZE * SIZE / 2));
  for (const { index, power } of step.triggered) effectElement(`blast ${power}`, index);
  const radius = boardStepSize() * (step.supernova ? 1.65 : strong ? 1.12 : impactDelays ? .91 : .63);
  for (const index of step.cleared) {
    const color = tileSpark[cells[index].dataset.shape.split('/')[0]];
    const delay = impactDelays?.get(index) ?? 0;
    if (impactDelays) {
      const flare = effectElement('blast-contact', index);
      flare.style.setProperty('--effect-delay', `${delay}ms`);
      flare.style.setProperty('--spark-color', color);
    }
    const count = step.cleared.length > 15 ? 3 : strong ? 7 : 5;
    for (let number = 0; number < count; number++) {
      const spark = effectElement('spark', index);
      const angle = number * Math.PI * 2 / count + index * 1.8;
      const distance = radius * (1 + number * .15);
      spark.style.setProperty('--spark-color', color);
      spark.style.setProperty('--effect-delay', `${delay}ms`);
      spark.style.setProperty('--scatter-x', `${Math.sin(angle) * distance}px`);
      spark.style.setProperty('--scatter-y', `${Math.cos(angle) * distance}px`);
    }
  }
}

function callout(text, points = 0, style = '') {
  if (motionPreference.matches) return;
  clearTimeout(comboTimer);
  combo.innerHTML = `<span class="combo-title">${text}</span>${points ? `<span class="combo-points">+${points.toLocaleString()}</span>` : ''}`;
  combo.classList.remove('pop', 'is-special', 'is-showstopper', 'is-supernova');
  void combo.offsetWidth;
  combo.classList.add('pop');
  if (style) combo.classList.add(style);
  comboTimer = setTimeout(() => { combo.textContent = ''; }, 760);
}

function pulseStage(effect, duration = 700) {
  if (motionPreference.matches) return;
  clearTimeout(impactTimer);
  stage.classList.remove(...stageEffects);
  void stage.offsetWidth;
  stage.classList.add(effect);
  impactTimer = setTimeout(() => stage.classList.remove(effect), duration);
}

function vibrate(pattern) {
  if (!motionPreference.matches && !document.hidden) navigator.vibrate?.(pattern);
}

function prepareClear(step, impactDelays) {
  for (const index of step.cleared) {
    const cell = cells[index];
    cell.classList.add('clearing');
    cell.style.setProperty('--effect-delay', `${impactDelays?.get(index) ?? 0}ms`);
    if (impactDelays) cell.classList.add('blast-clearing');
  }
  if (clothLevel()) step.frostCleared.forEach(index => cells[index].classList.add('fabric-clearing'));
}

async function animatePowerHit(step, detail) {
  const strong = detail.powers.length > 1 || detail.powers.includes('burst') || detail.powers.includes('prism');
  const title = detail.powers.length > 1
    ? 'Lightning chain!' : powers[detail.powers[0]].fired;
  const blasts = step.blasts;
  const delays = new Map();
  const edges = [];
  const cleared = new Set(step.cleared);
  const stride = boardStepSize();
  for (const [order, { source, targets }] of blasts.entries()) {
    const from = gridPoint(source);
    cells[source].classList.add('charging');
    for (const target of targets) {
      if (!cleared.has(target)) continue;
      const to = gridPoint(target);
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const delay = Math.min(165, order * 34 + distance / stride * (strong ? 24 : 18));
      delays.set(target, Math.min(delays.get(target) ?? Infinity, delay));
      if (source !== target && edges.length < 55) edges.push({ from, to, delay });
    }
  }

  sound('charge', { ...detail, strong });
  await pause(strong ? 190 : 110);
  for (const { source } of blasts) cells[source].classList.remove('charging');
  pulseStage(strong ? 'major-hit' : 'power-hit');
  prepareClear(step, delays);
  sparks(step, delays, strong);
  if (!motionPreference.matches) showLightning(effects, edges, strong);
  vibrate(strong ? [35, 25, 55] : 25);
  sound('blast', { ...detail, strong });
  setMessage(title);
  await pause(strong ? 175 : 115);
  callout(title, step.points, 'is-special');
  await pause(strong ? 430 : 260);
  return title;
}

async function animateSupernova(step) {
  const title = 'Supernova!';
  const center = Math.floor(SIZE * SIZE / 2);
  const from = gridPoint(center);
  const stride = Math.max(1, boardStepSize());
  const delays = new Map();
  const edges = [];
  for (const index of step.cleared) {
    const to = gridPoint(index);
    const delay = Math.round(Math.hypot(to.x - from.x, to.y - from.y) / stride * 48);
    delays.set(index, delay);
    if (index !== center) edges.push({ from, to, delay });
  }

  if (!motionPreference.matches) {
    setMessage('Supernova charging…');
    pulseStage('supernova-charging', supernovaChargeMs + 50);
    const core = effectElement('supernova-core', center);
    sound('supernova-charge');
    vibrate(32);
    await pause(supernovaChargeMs);
    core.remove();
  }

  setMessage(title);
  sound('supernova-blast');
  vibrate([110, 48, 70, 45, 45, 56, 30]);
  pulseStage('supernova-hit', supernovaHitMs + 120);
  prepareClear(step, delays);
  sparks(step, delays, true);
  if (!motionPreference.matches) showLightning(effects, edges, true);
  await pause(90);
  callout(title, step.points, 'is-supernova');
  await pause(supernovaHitMs - 90);
  return title;
}

function animateSwap(from, to, dragFraction = 0) {
  const stride = boardStepSize() * (1 - dragFraction);
  const [fromColumn, fromRow] = cellCoords(from);
  const [toColumn, toRow] = cellCoords(to);
  const delta = [(toColumn - fromColumn) * stride, (toRow - fromRow) * stride];
  for (const [index, direction] of [[from, 1], [to, -1]]) {
    cells[index].style.setProperty('--from-x', `${delta[0] * direction}px`);
    cells[index].style.setProperty('--from-y', `${delta[1] * direction}px`);
    cells[index].classList.add('swapping');
  }
}

function pause(ms) {
  return motionPreference.matches ? Promise.resolve() : new Promise(resolve => setTimeout(resolve, ms));
}

function saveRoundResult(next) {
  game = next;
  if (game.status === 'playing') {
    updateResources(setRound(resources, game, usedSupernova));
    return;
  }
  if (game.status === 'won') {
    const result = recordWin(progress, game.level.id, game.moves, game.score);
    progress = saveProgress(result.state);
    const charge = result.firstWin && !usedSupernova
      ? rewardCharge(resources, result.stars)
      : { state: resources, earned: 0 };
    betweenRounds = true;
    outcome = { status: 'won', ...result, supernovas: charge.earned };
    updateResources(setRound(charge.state, null));
  } else {
    outcome = { status: 'lost' };
    betweenRounds = Boolean(progress.completed[1]);
    updateResources(setRound(loseLife(resources), game, usedSupernova));
  }
}

function finishRound() {
  if (game.status === 'won') {
    sound('win');
    setMessage(clothLevel() ? 'Every stitched square cleared!' : 'All goals complete!');
    renderProgress();
  } else {
    sound('lose');
    setMessage('Out of moves. One life used.');
  }
  if (view === 'play' && !dialog.open) showOutcome();
}

function applyMove(from, to, dragFraction = 0) {
  if (busy || armedBooster || game.status !== 'playing') return;
  const result = playSwap(game, from, to);
  if (result.swappedBoard !== null) void animateRound(result, { from, to, dragFraction });
}

async function animateRound(result, swap) {
  const previous = game;
  selected = null;
  if (hint) setMessage(defaultInstructions);
  hint = null;
  renderSelection();
  busy = true;
  if (result.valid) saveRoundResult(result.game);
  updateControls();
  try {
    if (swap) {
      const { from, to, dragFraction } = swap;
      renderBoard(result.swappedBoard);
      animateSwap(from, to, dragFraction);
      sound(result.valid ? 'swap' : 'invalid');
      await pause(dragFraction > .8 ? 80 : 125);
      if (!result.valid) {
        renderBoard(previous.board);
        animateSwap(from, to);
        setMessage(game.level.shape ? 'Match 3 in a line or 4 in a square.' : defaultInstructions);
        await pause(125);
        return;
      }
    }
    renderHud(previous.remaining, previous.score);
    let summary = '';
    for (const step of result.steps) {
      if (step.shuffled) {
        summary = 'No matches available. The pieces reshuffled.';
        callout('Reshuffled!');
        renderBoard(step.board);
        continue;
      }
      const triggered = step.triggered.map(({ power }) => power);
      const created = step.created.map(({ power }) => power);
      const detail = { cascade: step.cascade, cleared: step.cleared.length, powers: triggered };
      const bigDrop = step.cascade >= 3 || step.cleared.length >= 8 || step.falls.some(fall => fall.distance >= 4);
      const blastStep = step.supernova || triggered.length > 0;
      if (step.supernova) {
        summary = await animateSupernova(step);
      } else if (blastStep) {
        summary = await animatePowerHit(step, detail);
      } else {
        prepareClear(step);
        sparks(step);
        sound('match', detail);
        if (step.cascade > 1) {
          callout(`Cascade ×${step.cascade}`, step.points, bigDrop ? 'is-showstopper' : '');
          if (!summary) summary = 'Cascade! The falling pieces made another match.';
        }
        await pause(165);
      }
      renderBoard(step.board);
      renderHud(step.remaining, step.score);
      const stride = boardStepSize();
      for (const { to: index, distance } of step.falls) {
        cells[index].style.setProperty('--fall-y', `${-Math.min(distance, 7) * stride}px`);
        cells[index].classList.add('falling');
      }
      if (created.length) {
        for (const { index } of step.created) {
          const landing = step.falls.find(fall => fall.from === index)?.to ?? index;
          cells[landing].classList.add('power-created');
        }
        const power = powers[created[0]];
        summary = `${power.name} ready. ${power.tip}`;
        if (!blastStep && step.cascade < 3) callout(`${power.name} ready!`, step.points, 'is-special');
        sound('create', { ...detail, powers: created });
      }
      if (step.supernova && !motionPreference.matches) {
        await pause(176);
        pulseStage('supernova-landing', 360);
        sound('supernova-landing');
        vibrate([55, 36, 27]);
        await pause(230);
      } else if (!step.supernova && (bigDrop || step.cascade > 1)) {
        await pause(120);
        if (bigDrop && !blastStep) pulseStage('big-drop');
        sound('drop', { ...detail, cleared: bigDrop ? Math.max(detail.cleared, 8) : detail.cleared });
        await pause(113);
      } else {
        await pause(205);
      }
    }
    setMessage(summary || defaultInstructions);
    if (game.status !== 'playing') finishRound();
  } finally {
    busy = false;
    renderBoard(game.board);
    renderHud();
    updateControls();
  }
}

function tileIndex(element) {
  const cell = element?.closest('.tile');
  return cell && !cell.disabled ? Number(cell.dataset.index) : null;
}

function neighbor(index, x, y) {
  const [column, row] = cellCoords(index);
  const targetColumn = column + x;
  const targetRow = row + y;
  if (targetColumn < 0 || targetColumn >= SIZE || targetRow < 0 || targetRow >= SIZE) return null;
  return targetRow * SIZE + targetColumn;
}

function tilesTouch(from, to) {
  const [x, y] = cellCoords(from);
  const [otherX, otherY] = cellCoords(to);
  return Math.abs(x - otherX) + Math.abs(y - otherY) === 1;
}

function focusTile(index, moveFocus = false) {
  cells[focusIndex].tabIndex = -1;
  cells[index].tabIndex = 0;
  focusIndex = index;
  if (moveFocus) cells[index].focus({ preventScroll: true });
}

function choose(index) {
  if (busy || game.status !== 'playing') return;
  focusTile(index);
  if (armedBooster) {
    if (boosterTarget === index) useBooster(index);
    else {
      boosterTarget = index;
      renderSelection();
      setMessage('Tap the highlighted tile again to use the booster.');
    }
    return;
  }
  if (selected !== null && tilesTouch(selected, index)) {
    void applyMove(selected, index);
    return;
  }
  const previousPower = game.board[selected]?.power;
  selected = selected === index ? null : index;
  const dismissedHint = hint && index !== hint.from && index !== hint.to;
  if (dismissedHint) hint = null;
  if (hint) showHintMessage();
  else {
    const power = game.board[selected]?.power;
    if (power) setMessage(`Tap a neighboring piece to fire the ${powers[power].name.toLowerCase()}.`);
    else if (dismissedHint || previousPower) setMessage(defaultInstructions);
  }
  renderSelection();
}

const gestures = bindBoardGestures(board, {
  cells,
  size: SIZE,
  canStart: () => view === 'play' && !dialog.open && !busy && game?.status === 'playing',
  onTap: choose,
  onSwap: (from, to, fraction) => {
    focusTile(from);
    applyMove(from, to, fraction);
  },
});

board.addEventListener('click', event => {
  const index = tileIndex(event.target);
  if (index !== null && event.detail === 0) choose(index);
});

board.addEventListener('keydown', event => {
  if (event.key === 'Escape' && armedBooster) {
    event.preventDefault();
    cancelBooster();
    return;
  }
  const direction = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] }[event.key];
  if (!direction) return;
  event.preventDefault();
  let destination = neighbor(focusIndex, ...direction);
  while (destination !== null && !game.board[destination]) destination = neighbor(destination, ...direction);
  if (destination !== null) focusTile(destination, true);
});

byId('hint-button').addEventListener('click', () => {
  if (busy || game.status !== 'playing') return;
  cancelBooster();
  hint = findHintPreview(game.board, game.remaining);
  if (!hint) return;
  selected = null;
  renderSelection();
  showHintMessage();
});

byId('restart-button').addEventListener('click', restartLevel);
byId('help-button').addEventListener('click', showHelp);
byId('install-button').addEventListener('click', showInstallGuide);
byId('lives-button').addEventListener('click', () => showLives());
dialog.addEventListener('close', () => {
  if (dialog.open || view !== 'play' || !game || game.status === 'playing') return;
  updateControls();
  stage.querySelector('.finish-panel button')?.focus();
});
byId('sound-toggle').addEventListener('click', () => {
  progress = saveProgress(setSound(progress, !progress.sound));
  updateSoundButton();
  if (progress.sound) {
    unlockAudio({ mediaPlayback: appleMobile });
    sound('swap');
  } else releaseAudio();
});

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const { view: next, filter: category, level, action, item, chapterIndex, page } = button.dataset;
  if (next) {
    showView(next);
    return;
  }
  if (category) {
    if (view !== 'wardrobe') return;
    filter = category;
    renderShop();
    return;
  }
  if (view === 'journey' && (chapterIndex !== undefined || page !== undefined)) {
    if (chapterIndex !== undefined) {
      journeyChapter = Number(chapterIndex);
      const start = CHAPTERS[journeyChapter].level;
      const end = chapterEndLevel(CHAPTERS[journeyChapter]);
      journeyPage = Math.floor(Math.max(0, Math.min(progress.unlockedLevel, end) - start) / pageSize);
    } else {
      journeyPage += Number(page);
    }
    renderJourney();
    const selector = chapterIndex !== undefined ? `[data-chapter-index="${chapterIndex}"]` : `[data-page="${page}"]:not(:disabled)`;
    (document.querySelector(selector) ?? document.querySelector('[data-page]:not(:disabled)'))?.focus({ preventScroll: true });
    return;
  }
  if (level) {
    if (view === 'journey' && betweenRounds) startLevel(Number(level));
    return;
  }
  if (item && action) {
    shopAction(button);
    return;
  }
  switch (action) {
    case 'close':
      dialog.close();
      break;
    case 'result':
      showOutcome();
      break;
    case 'retry':
      dialog.close();
      startLevel(Number(button.dataset.retryLevel));
      break;
    case 'confirm-restart': {
      if (busy || game?.status !== 'playing') break;
      const level = game.level.id;
      saveRoundResult({ ...game, status: 'lost', moves: 0 });
      dialog.close();
      if (lifeStatus(resources).lives) startLevel(level);
      else {
        setMessage('Restarting used the last life.');
        renderHud();
        updateControls();
        showOutcome();
      }
      break;
    }
    case 'bicycle-start': // Cached versions of the puzzle page use the original action.
      openActivity('bicycle');
      break;
    case 'activity-start':
      openActivity(button.dataset.activity);
      break;
    case 'next':
      if (!betweenRounds) break;
      dialog.close();
      startLevel(progress.unlockedLevel);
      break;
    case 'reward-wardrobe':
      if (!betweenRounds) break;
      dialog.close();
      if (game?.status === 'lost') updateResources(setRound(resources, null));
      filter = 'all';
      showView('wardrobe');
      break;
    case 'reward-journey':
      if (!betweenRounds) break;
      dialog.close();
      showView('journey');
      break;
    case 'return-play':
      if (view === 'play') break;
      if (game?.status === 'playing') showView('play');
      else if (betweenRounds) startLevel(progress.unlockedLevel);
      break;
  }
});

renderProgress();
updateSoundButton();
renderResources();
const savedRound = resources.round;
if (savedRound?.game.level.id <= progress.unlockedLevel) startLevel(savedRound.game.level.id, false, savedRound);
else if (betweenRounds) showView('wardrobe', false);
else startLevel(1, false);
setInterval(renderResources, 1000);

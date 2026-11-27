import { eggHeat, ingredients, judgeWokOrder, wokHeat, wokShift } from './wok-rush-rules.js?v=2';

const labelById = new Map(ingredients.map(({ id, label }) => [id, label]));
const crowdWait = 2_300;
const responseTime = 750;
const positions = [
  [30, 52, -19], [62, 62, 16], [42, 74, -12], [71, 33, 21],
  [47, 32, -24], [24, 70, 12], [78, 63, 6], [54, 49, -8],
];

function ingredientArt(id, eggState = 'shell') {
  const appearance = id === 'egg' ? ' data-egg-art="' + eggState + '"' : '';
  return '<i class="wok-ingredient-art" data-food="' + id + '"' + appearance + ' aria-hidden="true"></i>';
}

function orderIcons(order) {
  return order.ingredients.map(id => {
    const label = id !== 'egg' ? labelById.get(id) : order.egg === 'runny' ? 'Runny yolk' : 'Well-done egg';
    return '<span class="wok-order-ingredient">' + ingredientArt(id, order.egg) + '<span>' + label + '</span></span>';
  }).join('');
}

export function createWokRush(root, { onStart, onWin, onExit, sound }) {
  const query = selector => root.querySelector(selector);
  const action = query('#wok-action');
  const overlay = query('.wok-overlay');
  const heading = query('#wok-result');
  const status = query('#wok-instructions');
  const score = query('#wok-score');
  const counter = query('#wok-customer-count');
  const serve = query('#wok-serve');
  const clear = query('#wok-clear');
  const board = query('.wok-station');
  const tray = query('#wok-tray');
  const dish = query('#wok-dish');
  const heat = query('#wok-heat');
  const update = query('#wok-feedback');
  const orderName = query('#wok-order-name');
  const orderList = query('#wok-order-list');
  const restriction = query('#wok-restriction');
  const patience = query('#wok-patience');
  const guest = query('#wok-guest');
  const queue = query('#wok-queue');
  const queueGuest = query('#wok-queue-guest');
  const queueList = query('#wok-queue-list');
  const queueRestriction = query('#wok-queue-restriction');
  const queuePatience = query('#wok-queue-patience');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  tray.innerHTML = ingredients.map(({ id, label }, index) => '<button type="button" class="wok-stock" data-ingredient="' +
    id + '" aria-pressed="false" title="' + label + ' (' + (index + 1) + ')">' + ingredientArt(id) +
    '<span>' + label + '</span></button>').join('');
  const stock = [...tray.querySelectorAll('button')];
  const eggButton = tray.querySelector('[data-ingredient="egg"]');
  const eggStatus = query('#wok-egg-heat');
  const eggTip = query('#wok-egg-tip');

  let phase = 'ready';
  let pausedPhase;
  let level;
  let shift;
  let frame;
  let lastFrame;
  let openingId = 0;
  let orderIndex;
  let delivered;
  let elapsed;
  let patienceBudget;
  let response;
  let selected;
  let cookStart;
  let eggStart;
  let eggInPan;
  let lastAdded;
  let nextSizzle;

  function changePhase(next) {
    phase = next;
    root.dataset.phase = next;
    overlay.hidden = next === 'service' || next === 'feedback';
  }

  function updateButtons() {
    serve.setAttribute('aria-disabled', String(phase !== 'service' || !selected.size));
    clear.disabled = phase !== 'service' || !selected.size;
  }

  function resetWok() {
    selected = new Set();
    cookStart = null;
    eggStart = null;
    eggInPan = null;
    lastAdded = 0;
    nextSizzle = 0;
    dish.replaceChildren();
    board.dataset.heat = 'empty';
    board.dataset.egg = 'none';
    heat.textContent = 'Wok empty';
    eggStatus.hidden = true;
    for (const button of stock) button.setAttribute('aria-pressed', 'false');
    updateButtons();
  }

  function queueTime() {
    return shift.queue ? Math.min(shift.patience * .43, Math.max(0, elapsed - crowdWait) * .68) : 0;
  }

  function drawPatience() {
    patience.value = Math.max(0, (patienceBudget - elapsed) / shift.patience);
    queuePatience.value = 1 - queueTime() / shift.patience;
    queue.hidden = !shift.queue || orderIndex + 1 === shift.orders.length || elapsed < crowdWait;
  }

  function beginOrder(waited = 0) {
    const order = shift.orders[orderIndex];
    const next = shift.orders[orderIndex + 1];
    elapsed = 0;
    patienceBudget = shift.patience - waited;
    counter.textContent = `Customer ${orderIndex + 1} / ${shift.orders.length}`;
    score.textContent = `${delivered} / ${shift.goal} served`;
    guest.dataset.guest = order.guest;
    orderName.textContent = order.name;
    orderList.innerHTML = orderIcons(order);
    restriction.hidden = !order.noChili;
    eggTip.hidden = !shift.teachingEggs || !order.egg;
    if (!eggTip.hidden) eggTip.textContent = order.egg === 'runny'
      ? 'Crack the egg late, then let the white set.'
      : 'Crack the egg early so the yolk has time to set.';
    if (next && shift.queue) {
      queueGuest.dataset.guest = next.guest;
      queueList.innerHTML = orderIcons(next);
      queueRestriction.hidden = !next.noChili;
    }
    update.textContent = '';
    update.dataset.result = '';
    changePhase('service');
    resetWok();
    drawPatience();
  }

  function animateIngredient(button, id) {
    if (reducedMotion.matches) return;
    const bit = document.createElement('span');
    bit.className = 'wok-toss';
    bit.innerHTML = ingredientArt(id);
    const from = button.querySelector('i').getBoundingClientRect();
    const to = dish.getBoundingClientRect();
    bit.style.left = (from.left + from.width / 2) + 'px';
    bit.style.top = (from.top + from.height / 2) + 'px';
    const dx = to.left + to.width / 2 - from.left - from.width / 2;
    const dy = to.top + to.height / 2 - from.top - from.height / 2;
    root.append(bit);
    bit.animate([
      { transform: 'translate(-50%, -50%) scale(.92)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * .64}px), calc(-50% + ${dy * .6 - 57}px)) rotate(22deg) scale(1.06)`, opacity: 1, offset: .62 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(48deg) scale(.52)`, opacity: .18 },
    ], { duration: 385, easing: 'ease-out' }).finished.then(() => bit.remove(), () => bit.remove());
  }

  function heatStatus() {
    return cookStart === null ? 'empty' : wokHeat(shift, elapsed - cookStart, elapsed - lastAdded);
  }

  function eggStatusAt() {
    return eggStart === null ? 'none' : eggHeat(shift, elapsed - eggStart);
  }

  function drawHeat() {
    const state = heatStatus();
    if (board.dataset.heat !== state) {
      board.dataset.heat = state;
      heat.textContent = {
        empty: 'Wok empty',
        warming: 'Cooking',
        ready: shift.orders[orderIndex].egg ? 'Stir-fry ready' : 'Ready to serve',
        burned: 'Burned',
      }[state];
      if (state === 'ready') sound('wok-ready');
      if (state === 'burned') sound('wok-burn');
    }
    const egg = eggStatusAt();
    if (board.dataset.egg === egg) return;
    board.dataset.egg = egg;
    eggInPan.dataset.eggArt = egg;
    eggStatus.hidden = false;
    eggStatus.textContent = { unset: 'Egg white setting', runny: 'Runny yolk', firm: 'Firm yolk', overcooked: 'Egg overcooked' }[egg];
    if (state === 'empty') heat.textContent = 'Stir-fry pending';
    if (egg === 'overcooked') sound('wok-burn');
  }

  function add(button) {
    const id = button.dataset.ingredient;
    if (phase !== 'service' || button.hidden || selected.has(id)) return;
    const stirFryCount = selected.size - Number(selected.has('egg'));
    if (!selected.size) nextSizzle = elapsed + 480;
    selected.add(id);
    button.setAttribute('aria-pressed', 'true');
    animateIngredient(button, id);
    const piece = document.createElement('span');
    piece.className = 'wok-in-pan';
    if (id === 'egg') {
      eggStart = elapsed;
      piece.classList.add('wok-pan-egg');
      piece.innerHTML = ingredientArt(id, 'unset');
      eggInPan = piece.firstElementChild;
      sound('wok-egg-crack');
    } else {
      cookStart ??= elapsed;
      lastAdded = elapsed;
      const [x, y, rotation] = positions[stirFryCount];
      piece.innerHTML = ingredientArt(id);
      piece.style.left = x + '%';
      piece.style.top = y + '%';
      piece.style.transform = `translate(-50%, -50%) rotate(${rotation}deg)`;
      sound('wok-toss');
    }
    dish.append(piece);
    drawHeat();
    updateButtons();
  }

  function settle(message) {
    const correct = !message;
    if (correct) {
      delivered++;
      score.textContent = `${delivered} / ${shift.goal} served`;
      navigator.vibrate?.(18);
    }
    update.dataset.result = correct ? 'good' : 'miss';
    update.textContent = correct ? 'Order served!' : message;
    sound(correct ? 'wok-served' : 'wok-miss');
    response = 0;
    changePhase('feedback');
    updateButtons();
  }

  function finish() {
    const won = delivered >= shift.goal;
    changePhase(won ? 'won' : 'short');
    heading.textContent = won ? 'Shift complete!' : 'Shift ended';
    status.textContent = won ? `${delivered} orders served. Large Firecracker earned.`
      : `You served ${delivered} of the ${shift.goal} orders needed.`;
    action.textContent = 'Back to puzzle';
    if (won) {
      onWin();
      sound('win');
    }
    action.focus({ preventScroll: true });
  }

  function tick(time) {
    const dt = Math.min(60, lastFrame === undefined ? 0 : time - lastFrame);
    lastFrame = time;
    if (phase === 'service') {
      elapsed += dt;
      drawPatience();
      drawHeat();
      const stirFrySizzling = cookStart !== null && elapsed - cookStart < shift.burnedAt;
      const eggSizzling = eggStart !== null && eggStatusAt() !== 'overcooked';
      if ((stirFrySizzling || eggSizzling) && elapsed >= nextSizzle) {
        sound('wok-sizzle');
        nextSizzle += 620;
      }
      if (elapsed >= patienceBudget) settle('The customer left.');
    } else if (phase === 'feedback') {
      response += dt;
      if (response >= responseTime) {
        const waited = queueTime();
        orderIndex++;
        if (orderIndex === shift.orders.length) {
          finish();
          return;
        }
        beginOrder(waited);
      }
    } else {
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  function open(puzzleLevel) {
    openingId++;
    level = puzzleLevel;
    shift = wokShift(level);
    const hasEggs = shift.orders.some(order => order.egg);
    eggButton.hidden = !hasEggs;
    tray.dataset.eggs = String(hasEggs);
    board.setAttribute('aria-label', `Cooking station. Press 1 through ${hasEggs ? 9 : 8} to add ingredients and Enter to serve.`);
    orderIndex = 0;
    delivered = 0;
    pausedPhase = null;
    changePhase('ready');
    root.hidden = false;
    resetWok();
    query('#wok-preview-guest').dataset.guest = shift.orders[0].guest;
    heading.textContent = 'Wok Rush';
    status.textContent = `Tap the ingredients in each order, then serve when the wok is ready. Serve ${shift.goal} of ${shift.orders.length} customers.`;
    action.textContent = 'Start shift';
    action.disabled = false;
    action.focus({ preventScroll: true });
  }

  function close() {
    if (root.hidden) return;
    openingId++;
    cancelAnimationFrame(frame);
    for (const toss of root.querySelectorAll('.wok-toss')) toss.remove();
    root.hidden = true;
    onExit();
  }

  action.addEventListener('click', async () => {
    if (phase === 'ready') {
      const id = openingId;
      action.disabled = true;
      const allowed = await onStart(level);
      if (id !== openingId) return;
      action.disabled = false;
      if (!allowed) {
        changePhase('locked');
        status.textContent = 'This level has used its shift. Check the countdown beside the puzzle.';
        action.textContent = 'Back to puzzle';
        action.focus({ preventScroll: true });
        return;
      }
      beginOrder();
      sound('wok-start');
    } else if (phase === 'paused') {
      changePhase(pausedPhase);
      updateButtons();
    } else {
      close();
      return;
    }
    query('#wok-station-focus').focus({ preventScroll: true });
    lastFrame = undefined;
    frame = requestAnimationFrame(tick);
  });

  query('#wok-exit').addEventListener('click', close);
  tray.addEventListener('click', event => {
    const button = event.target.closest('[data-ingredient]');
    if (button) add(button);
  });
  serve.addEventListener('click', () => {
    if (phase === 'service' && selected.size) {
      settle(judgeWokOrder(shift.orders[orderIndex], selected, heatStatus(), eggStatusAt()));
    }
  });
  clear.addEventListener('click', () => {
    if (phase === 'service') {
      resetWok();
      query('#wok-station-focus').focus({ preventScroll: true });
    }
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
    if (phase !== 'service' || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const button = stock[Number(event.key) - 1];
    if (button) {
      event.preventDefault();
      add(button);
    } else if (event.key === 'Enter' && event.target === query('#wok-station-focus')) {
      event.preventDefault();
      serve.click();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || root.hidden || (phase !== 'service' && phase !== 'feedback')) return;
    cancelAnimationFrame(frame);
    pausedPhase = phase;
    changePhase('paused');
    heading.textContent = 'Shift paused';
    status.textContent = 'Your orders are still here.';
    action.textContent = 'Resume shift';
    action.focus({ preventScroll: true });
  });
  return { open };
}

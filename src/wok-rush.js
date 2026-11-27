import { eggDoneness, ingredients, rateWokOrder, stirFryDoneness, wokShift } from './wok-rush-rules.js?v=5';

const labelById = new Map(ingredients.map(({ id, label }) => [id, label]));
const responseTime = 665;
const stockKeys = '123456789';
const positions = [
  [30, 52, -19], [62, 62, 16], [42, 74, -12], [71, 33, 21],
  [47, 32, -24], [24, 70, 12], [78, 63, 6], [54, 49, -8],
];
const eggLabels = { raw: 'Raw egg', runny: 'Runny yolk', firm: 'Firm yolk' };
const stirFryLabels = { empty: '', cooking: 'Cooking…', cooked: 'Stir-fry cooked' };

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

export function createWokRush(root, { onStart, onWin, onExit, sound, clockText }) {
  const query = selector => root.querySelector(selector);
  const action = query('#wok-action');
  const overlay = query('.wok-overlay');
  const heading = query('#wok-result');
  const status = query('#wok-instructions');
  const score = query('#wok-score');
  const counter = query('#wok-customer-count');
  const tray = query('#wok-tray');
  const timer = query('#wok-shift-clock');
  const timerProgress = query('#wok-shift-progress');
  const reviews = query('#wok-reviews');
  const queue = query('#wok-queue');
  const queueList = query('#wok-queue-list');
  const stationTemplate = query('#wok-station-template');
  const stationList = query('#wok-stations');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  tray.innerHTML = ingredients.map(({ id, label }, index) => '<button type="button" class="wok-stock" data-ingredient="' +
    id + '" aria-pressed="false" title="' + label + ' (' + stockKeys[index] + ')">' + ingredientArt(id) +
    '<span>' + label + '</span></button>').join('');
  const stock = [...tray.querySelectorAll('button')];
  const eggButton = tray.querySelector('[data-ingredient="egg"]');
  const stations = ['Left wok', 'Right wok'].map(name => {
    const element = stationTemplate.content.firstElementChild.cloneNode(true);
    const get = selector => element.querySelector(selector);
    const pan = get('.wok-cookware');
    const serve = get('.wok-serve');
    const clear = get('.wok-clear');
    stationList.append(element);
    const station = {
      name, element, pan, serve, clear,
      orderCard: get('.wok-order'),
      guest: get('.wok-guest'),
      orderName: get('.wok-order-name'),
      orderList: get('.wok-order-list'),
      restriction: get('.wok-restriction'),
      eggTip: get('.wok-egg-tip'),
      customerWait: get('.wok-active-wait'),
      caption: get('.wok-pan-caption'),
      eggLabel: get('.wok-egg-state'),
      feedback: get('.wok-feedback'),
      dish: get('.wok-dish'),
      stirFryLabel: get('.wok-stir-fry-state'),
    };
    pan.addEventListener('click', () => selectStation(station, true));
    serve.addEventListener('click', () => serveOrder(station));
    clear.addEventListener('click', () => {
      if (!canWork(station)) return;
      resetWok(station);
      selectStation(station, true);
    });
    return station;
  });

  let phase = 'ready';
  let level;
  let shift;
  let frame;
  let lastFrame;
  let openingId = 0;
  let openStations;
  let active;
  let nextOrder;
  let served;
  let satisfied;
  let ratings;
  let arrivals;
  let shiftElapsed;

  function changePhase(next) {
    phase = next;
    root.dataset.phase = next;
    overlay.hidden = next === 'service';
  }

  function canWork(station) {
    return phase === 'service' && station?.orderIndex != null && station.restUntil === null;
  }

  function updateControls() {
    for (const station of openStations) {
      const available = canWork(station);
      const selected = available && station === active;
      station.element.dataset.selected = String(selected);
      station.pan.setAttribute('aria-pressed', String(selected));
      station.pan.disabled = !available;
      station.serve.setAttribute('aria-disabled', String(!available || !station.selected.size));
      station.clear.disabled = !available || !station.selected.size;
      station.caption.textContent = selected ? station.name + ' · Adding here' : station.name;
    }
    for (const button of stock) {
      button.disabled = !canWork(active);
      button.setAttribute('aria-pressed', String(Boolean(active?.selected.has(button.dataset.ingredient))));
    }
    tray.setAttribute('aria-label', shift.stationCount === 2 && active ? 'Ingredients for ' + active.name.toLowerCase() : 'Ingredients');
  }

  function selectStation(station, focus = false) {
    if (canWork(station)) active = station;
    else if (!canWork(active)) active = openStations.find(canWork);
    updateControls();
    if (focus) active?.element.focus({ preventScroll: true });
  }

  function resetWok(station) {
    station.selected = new Set();
    station.stirFry = [];
    station.eggStart = null;
    station.eggInPan = null;
    station.dish.replaceChildren();
    station.element.dataset.cooking = 'false';
    station.element.dataset.stirFry = 'empty';
    station.element.dataset.egg = 'none';
    station.stirFryLabel.textContent = '';
    station.eggLabel.textContent = '';
  }

  function renderClock() {
    const remaining = Math.max(0, shift.duration - shiftElapsed);
    const seconds = Math.ceil(remaining / 1000);
    const next = clockText(seconds);
    if (timer.textContent !== next) timer.textContent = next;
    timer.classList.toggle('is-urgent', seconds <= 10);
    timerProgress.value = remaining / shift.duration;
  }

  function renderScore() {
    counter.textContent = `${served} / ${shift.orders.length} served`;
    score.textContent = `${satisfied} / ${shift.orders.length} at 4★+`;
  }

  function renderQueue() {
    const waiting = shift.orders.slice(nextOrder, nextOrder + shift.queueSize);
    for (let index = nextOrder; index < nextOrder + waiting.length; index++) arrivals[index] ??= shiftElapsed;
    queue.hidden = waiting.length === 0;
    queueList.innerHTML = waiting.map(order => {
      const preferences = [
        order.egg === 'runny' ? 'Runny yolk' : order.egg ? 'Well-done egg' : '',
        order.noChili ? 'No chili' : '',
      ].filter(Boolean).join(' · ');
      return `<li class="wok-next-customer">
        <span class="wok-guest" data-guest="${order.guest}" aria-hidden="true"></span>
        <span><strong>${order.name}</strong>${preferences ? '<small>' + preferences + '</small>' : ''}</span>
      </li>`;
    }).join('');
  }

  function renderWait(station) {
    const waited = shiftElapsed - arrivals[station.orderIndex];
    const next = `Waiting ${Math.floor(waited / 1000)}s`;
    if (station.customerWait.textContent !== next) station.customerWait.textContent = next;
    station.customerWait.classList.toggle('is-long', waited >= shift.waitGrace);
  }

  function assignCustomer(station) {
    station.restUntil = null;
    resetWok(station);
    if (nextOrder === shift.orders.length) {
      station.orderIndex = null;
      station.orderCard.hidden = true;
      station.element.dataset.available = 'false';
      return;
    }
    const index = nextOrder++;
    const order = shift.orders[index];
    station.orderIndex = index;
    station.orderCard.hidden = false;
    station.element.dataset.available = 'true';
    arrivals[index] ??= shiftElapsed;
    const other = openStations.find(wok => wok !== station && wok.orderIndex !== null);
    station.guest.dataset.guest = Number(other?.guest.dataset.guest) === order.guest ? (order.guest + 1) % 4 : order.guest;
    station.orderName.textContent = order.name;
    station.orderList.innerHTML = orderIcons(order);
    station.restriction.hidden = !order.noChili;
    station.eggTip.hidden = !shift.teachingEggs || !order.egg;
    if (!station.eggTip.hidden) station.eggTip.textContent = order.egg === 'runny'
      ? 'Add Egg. Serve from 5 to 15 seconds.'
      : 'Add Egg and let the yolk firm for 15 seconds.';
    renderWait(station);
  }

  function animateIngredient(button, id, dish) {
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

  function renderEgg(station) {
    if (station.eggStart === null) return;
    const state = eggDoneness(shiftElapsed - station.eggStart);
    if (station.element.dataset.egg === state) return;
    station.element.dataset.egg = state;
    station.eggInPan.dataset.eggArt = state;
    station.eggLabel.textContent = eggLabels[state];
  }

  function stirFryAge(station) {
    const latest = station.stirFry.at(-1);
    return latest ? shiftElapsed - latest.addedAt : null;
  }

  function renderStirFry(station) {
    for (const { piece, addedAt } of station.stirFry) {
      if (shiftElapsed - addedAt < shift.cookTime) break;
      if (!piece.classList.contains('is-browned')) piece.classList.add('is-browned');
    }
    const state = stirFryDoneness(shift, stirFryAge(station));
    if (station.element.dataset.stirFry === state) return;
    station.element.dataset.stirFry = state;
    station.stirFryLabel.textContent = stirFryLabels[state];
  }

  function add(button) {
    const station = active;
    const id = button.dataset.ingredient;
    if (!canWork(station) || button.hidden || station.selected.has(id)) return;
    if (!station.selected.size) station.feedback.textContent = '';
    station.selected.add(id);
    const piece = document.createElement('span');
    piece.className = 'wok-in-pan';
    if (id === 'egg') {
      station.eggStart = shiftElapsed;
      piece.classList.add('wok-pan-egg');
      piece.innerHTML = ingredientArt(id, 'raw');
      station.eggInPan = piece.firstElementChild;
      sound('wok-egg-crack');
    } else {
      const [x, y, rotation] = positions[station.stirFry.length];
      piece.innerHTML = ingredientArt(id);
      piece.style.left = x + '%';
      piece.style.top = y + '%';
      piece.style.transform = `translate(-50%, -50%) rotate(${rotation}deg)`;
      station.stirFry.push({ piece, addedAt: shiftElapsed });
      sound('wok-toss');
    }
    station.dish.append(piece);
    station.element.dataset.cooking = 'true';
    renderStirFry(station);
    renderEgg(station);
    animateIngredient(button, id, station.dish);
    updateControls();
  }

  function serveOrder(station) {
    if (!canWork(station) || !station.selected.size) return;
    const index = station.orderIndex;
    const order = shift.orders[index];
    const eggState = station.eggStart === null ? null : eggDoneness(shiftElapsed - station.eggStart);
    const { stars, notes } = rateWokOrder(
      shift, order, station.selected, eggState, shiftElapsed - arrivals[index], stirFryAge(station),
    );
    ratings[index] = stars;
    served++;
    const happy = stars >= 4;
    if (happy) {
      satisfied++;
      navigator.vibrate?.(18);
    }
    renderScore();
    station.feedback.dataset.result = happy ? 'good' : 'miss';
    station.feedback.textContent = `${stars} ★ · ${notes.length ? notes.join(' ') : 'Order served!'}`;
    station.restUntil = shiftElapsed + responseTime;
    sound(happy ? 'wok-served' : 'wok-miss');
    selectStation();
  }

  function finish(timedOut = false) {
    const won = satisfied === shift.orders.length;
    changePhase(won ? 'won' : 'short');
    heading.textContent = won ? 'Shift complete!' : timedOut ? 'Time’s up' : 'Shift ended';
    status.textContent = won ? 'All five customers gave 4 or 5 stars. Large Firecracker earned.'
      : `${satisfied} of ${shift.orders.length} customers gave 4 or 5 stars.`;
    reviews.hidden = served === 0;
    reviews.innerHTML = ratings.map((stars, index) =>
      `<li aria-label="Customer ${index + 1} gave ${stars} of 5 stars">${stars} ★</li>`).join('');
    action.textContent = 'Back to puzzle';
    if (won) {
      onWin();
      sound('win');
    }
    action.focus({ preventScroll: true });
  }

  function tick(time) {
    if (phase !== 'service') return;
    shiftElapsed += lastFrame === undefined ? 0 : time - lastFrame;
    lastFrame = time;
    renderClock();
    if (shiftElapsed >= shift.duration) {
      finish(true);
      return;
    }
    let refreshed = false;
    for (const station of openStations) {
      if (station.restUntil !== null && shiftElapsed >= station.restUntil) {
        assignCustomer(station);
        refreshed = true;
      }
      if (canWork(station)) {
        renderWait(station);
        renderStirFry(station);
        renderEgg(station);
      }
    }
    if (served === shift.orders.length && openStations.every(station => station.restUntil === null)) {
      finish();
      return;
    }
    if (refreshed) {
      renderQueue();
      selectStation();
    }
    frame = requestAnimationFrame(tick);
  }

  function open(puzzleLevel) {
    openingId++;
    level = puzzleLevel;
    shift = wokShift(level);
    openStations = stations.slice(0, shift.stationCount);
    root.dataset.woks = String(shift.stationCount);
    const hasEggs = shift.orders.some(order => order.egg);
    eggButton.hidden = !hasEggs;
    tray.dataset.eggs = String(hasEggs);
    for (const station of stations) {
      station.element.hidden = !openStations.includes(station);
      station.element.setAttribute('aria-label', `${shift.stationCount === 2 ? station.name : 'Cooking station'}. Press 1 through ${hasEggs ? 9 : 8} to add ingredients and Enter to serve.`);
      station.pan.setAttribute('aria-label', 'Select ' + station.name.toLowerCase());
      station.serve.setAttribute('aria-label', shift.stationCount === 2 ? 'Serve ' + station.name.toLowerCase() : 'Serve');
      station.clear.setAttribute('aria-label', shift.stationCount === 2 ? 'Clear ' + station.name.toLowerCase() : 'Clear wok');
      station.orderIndex = null;
      station.restUntil = null;
      station.orderCard.hidden = true;
      station.element.dataset.available = 'false';
      station.feedback.textContent = '';
      resetWok(station);
    }
    active = null;
    served = 0;
    satisfied = 0;
    ratings = [];
    arrivals = [];
    nextOrder = 0;
    shiftElapsed = 0;
    changePhase('ready');
    root.hidden = false;
    reviews.hidden = true;
    queue.hidden = true;
    updateControls();
    renderClock();
    renderScore();
    query('#wok-preview-guest').dataset.guest = shift.orders[0].guest;
    heading.textContent = 'Wok Rush';
    status.textContent = `Earn at least 4 stars from all five customers in ${clockText(shift.duration / 1000)}.`
      + ' Serve once the stir-fry browns. Serving early costs a star.'
      + (shift.stationCount === 2 ? ' Tap a wok to choose where ingredients go.' : '');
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
      changePhase('service');
      for (const station of openStations) assignCustomer(station);
      renderQueue();
      sound('wok-start');
    } else if (phase === 'paused') {
      changePhase('service');
    } else {
      close();
      return;
    }
    selectStation(undefined, true);
    lastFrame = undefined;
    frame = requestAnimationFrame(tick);
  });

  query('#wok-exit').addEventListener('click', close);
  tray.addEventListener('click', event => {
    const button = event.target.closest('[data-ingredient]');
    if (button) add(button);
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
    if (phase !== 'service' || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const button = event.key.length === 1 ? stock[stockKeys.indexOf(event.key)] : undefined;
    if (button) {
      event.preventDefault();
      add(button);
    } else if (shift.stationCount === 2 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      selectStation(openStations[Number(event.key === 'ArrowRight')], true);
    } else if (event.key === 'Enter' && event.target === active?.element) {
      event.preventDefault();
      serveOrder(active);
      active?.element.focus({ preventScroll: true });
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || root.hidden || phase !== 'service') return;
    cancelAnimationFrame(frame);
    changePhase('paused');
    heading.textContent = 'Shift paused';
    status.textContent = 'Your orders are still here.';
    action.textContent = 'Resume shift';
    action.focus({ preventScroll: true });
  });
  return { open };
}

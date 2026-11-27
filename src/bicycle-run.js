import { CHAPTERS } from './journey.js?v=1';

const streetWidth = 1152;
const throwTime = .76;
const hopTime = .68;
const startAt = -35;
const finishAt = 3120;
const porchCenters = [237, 625, 983];
const sidewalk = .711;

const doorsteps = Array.from({ length: 3 }, (_, block) =>
  porchCenters.map(center => block * streetWidth + (block % 2 ? streetWidth - center : center))
).flat().filter(position => position < finishAt - 25).sort((a, b) => a - b);

export function hutongRide(level) {
  const progress = (level - CHAPTERS[0].level) / (CHAPTERS[1].level - CHAPTERS[0].level - 1);
  const count = level < 6 ? 0 : Math.min(6, 2 + Math.floor((level - 6) / 4));
  const obstacles = [1, 4, 2, 6, 3, 7].slice(0, count)
    .map((door, index) => ({ at: doorsteps[door] - (index % 2 ? 60 : 74), basket: index % 2 === 0 }))
    .sort((a, b) => a.at - b.at);
  return {
    speed: 112 + Math.round(66 * progress),
    radius: 27 - Math.round(9 * progress),
    goal: level >= 21 ? 7 : level >= 13 ? 6 : 5,
    obstacles,
  };
}

export function createBicycleRun(root, { onStart, onWin, onExit, sound }) {
  const canvas = root.querySelector('canvas');
  const context = canvas.getContext('2d');
  const overlay = root.querySelector('.ride-overlay');
  const action = root.querySelector('#ride-action');
  const parcelCount = root.querySelector('#ride-parcels');
  const goalLabel = root.querySelector('#ride-goal');
  const progress = root.querySelector('#ride-progress');
  const status = root.querySelector('#ride-status');
  const result = root.querySelector('#ride-result');
  const rider = root.querySelector('.ride-rider');
  const throwButton = root.querySelector('#ride-throw');
  const hopButton = root.querySelector('#ride-hop');
  const throwFeedback = root.querySelector('#ride-feedback');
  const street = new Image();
  street.src = './assets/hutong-street.jpg';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let phase = 'ready';
  let frame;
  let lastTime;
  let width;
  let height;
  let sceneryScale;
  let speed;
  let launchOffset;
  let wheelOffset;
  let launchHeight;
  let distance;
  let projectile;
  let landing;
  let delivered;
  let nextRoll;
  let level;
  let route;
  let nextObstacle;
  let hopElapsed;
  let bump;
  let openingId = 0;

  function resize() {
    if (root.hidden) return;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    sceneryScale = Math.max(.62, Math.min(1.55, height / 510));
    speed = route.speed * Math.max(.68, Math.min(1, width / 690)) * (reducedMotion.matches ? .8 : 1);
    const bike = rider.getBoundingClientRect();
    launchOffset = bike.width * .087 / sceneryScale;
    wheelOffset = bike.width * .348 / sceneryScale;
    launchHeight = (bike.top + bike.height * .415 + hopLift()) / height;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context?.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }

  function screenX(worldX) {
    return width * .235 + (worldX - distance) * sceneryScale;
  }

  function drawStreet() {
    if (!street.complete || !street.naturalWidth) return;
    const block = Math.floor((distance - width * .235 / sceneryScale) / streetWidth);
    const blockWidth = streetWidth * sceneryScale;
    for (let index = block; screenX(index * streetWidth) < width; index++) {
      const left = screenX(index * streetWidth);
      context.save();
      context.translate(index % 2 ? left + blockWidth : left, 0);
      if (index % 2) context.scale(-1, 1);
      context.drawImage(street, 0, 0, blockWidth + .75, height);
      context.restore();
    }
  }

  function drawPorch(worldX, done) {
    const x = screenX(worldX);
    const y = height * sidewalk;
    const radius = route.radius * sceneryScale;
    if (x + radius < 0 || x - radius > width) return;
    context.save();
    context.translate(x, y);
    context.scale(radius, Math.max(6, height * .013));
    const light = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, done ? '#b4eb9eac' : '#ffce7ca6');
    light.addColorStop(1, done ? '#b4eb9e00' : '#ffce7c00');
    context.fillStyle = light;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }

  function drawParcel(x, y, size) {
    context.fillStyle = '#b86536';
    context.fillRect(x - size / 2, y - size, size, size * .94);
    context.fillStyle = '#edaf60';
    context.fillRect(x - size / 2, y - size, size, size * .31);
    context.fillStyle = '#ffebac';
    context.fillRect(x - size * .12, y - size, size * .24, size * .94);
  }

  function drawObstacle({ at, basket }) {
    const x = screenX(at);
    const size = sceneryScale * (basket ? 24 : 29);
    if (x + size < 0 || x - size > width) return;
    context.save();
    context.translate(x, height * .918);
    context.fillStyle = '#2112259c';
    context.beginPath();
    context.ellipse(0, -size * .04, size * .65, size * .155, 0, 0, Math.PI * 2);
    context.fill();
    const shade = context.createLinearGradient(0, -size, 0, 0);
    shade.addColorStop(0, basket ? '#dbac65' : '#be8c59');
    shade.addColorStop(.46, basket ? '#a16c39' : '#8b5637');
    shade.addColorStop(1, basket ? '#6c3b2b' : '#4c2c27');
    context.fillStyle = shade;
    context.beginPath();
    context.moveTo(-size * .51, -size * .71);
    context.lineTo(size * .51, -size * .71);
    context.lineTo(size * (basket ? .36 : .51), 0);
    context.lineTo(-size * (basket ? .36 : .51), 0);
    context.closePath();
    context.fill();
    context.fillStyle = '#563124';
    context.fillRect(-size * .49, -size * .74, size * .98, size * .10);
    context.fillStyle = '#f6bc7179';
    for (const line of [-.58, -.42, -.26]) context.fillRect(-size * .41, size * line, size * .82, size * .045);
    if (basket) {
      context.strokeStyle = '#d8a15d';
      context.lineWidth = Math.max(1, size * .077);
      context.beginPath();
      context.ellipse(0, -size * .73, size * .33, size * .24, 0, Math.PI, 2 * Math.PI);
      context.stroke();
    }
    context.restore();
  }

  function plannedLanding() {
    return distance + launchOffset + (speed + 58) * throwTime;
  }

  function targetAt(point) {
    return doorsteps.find(door => !delivered.has(door) && Math.abs(door - point) <= route.radius);
  }

  function hopLift() {
    const fraction = hopElapsed / hopTime;
    return 4 * fraction * (1 - fraction) * Math.max(46, height * .072);
  }

  function draw() {
    if (!context || !width || !height) return;
    context.clearRect(0, 0, width, height);
    drawStreet();
    for (const door of doorsteps) drawPorch(door, delivered.has(door));
    for (const obstacle of route.obstacles) drawObstacle(obstacle);
    rider.style.setProperty('--ride-lift', `${hopLift()}px`);

    const y = height * sidewalk;
    if (projectile) {
      const t = Math.min(1, projectile.elapsed / throwTime);
      const arc = height * (projectile.launchHeight * (1 - t) + sidewalk * t - .112 * 4 * t * (1 - t));
      drawParcel(screenX(projectile.from + t * (projectile.at - projectile.from)), arc, 19 * sceneryScale);
    }
    if (landing) {
      context.globalAlpha = Math.min(1, landing.time * 3);
      const x = screenX(landing.at);
      drawParcel(x, y, 17 * sceneryScale);
      if (landing.delivered) {
        context.font = 'bold 13px sans-serif';
        context.fillStyle = '#fff0ad';
        context.textAlign = 'center';
        context.fillText('+1', x, y - 22 - (1 - landing.time) * 13);
      }
      context.globalAlpha = 1;
    }
  }

  function toss() {
    if (phase !== 'riding' || projectile || bump > 0) return;
    projectile = { from: distance + launchOffset, at: plannedLanding(), launchHeight: launchHeight - hopLift() / height, elapsed: 0 };
    throwButton.setAttribute('aria-disabled', 'true');
    sound('bicycle-throw');
  }

  function hop() {
    if (phase !== 'riding' || !route.obstacles.length || hopElapsed < hopTime || bump > 0) return;
    hopElapsed = 0;
    sound('bicycle-hop');
  }

  function finish() {
    const won = delivered.size >= route.goal;
    phase = won ? 'won' : 'short';
    overlay.hidden = false;
    root.dataset.phase = phase;
    result.textContent = won ? 'Delivery complete!' : 'Delivery missed';
    status.textContent = won ? 'Large Firecracker earned.' : `You delivered ${delivered.size} of the ${route.goal} parcels needed.`;
    action.textContent = 'Back to puzzle';
    if (won) {
      onWin();
      sound('bicycle-finish');
    }
    action.focus({ preventScroll: true });
  }

  function tick(time) {
    if (phase !== 'riding') return;
    const dt = Math.min(.05, lastTime === undefined ? 0 : (time - lastTime) / 1000);
    lastTime = time;
    distance += speed * dt;
    hopElapsed = Math.min(hopTime, hopElapsed + dt);
    bump = Math.max(0, bump - dt);
    const obstacle = route.obstacles[nextObstacle];
    if (obstacle && distance + wheelOffset >= obstacle.at) {
      nextObstacle++;
      if (hopLift() < (obstacle.basket ? 26 : 25) * sceneryScale) {
        bump = 1.12;
        throwFeedback.textContent = 'Bumped an obstacle';
        sound('bicycle-bump');
        navigator.vibrate?.(26);
      }
    }
    if (distance >= nextRoll) {
      sound('bicycle-roll');
      nextRoll = distance + 59 + Math.random() * 17;
    }
    if (landing) {
      landing.time -= dt;
      if (landing.time <= 0) {
        if (!bump) throwFeedback.textContent = '';
        landing = null;
      }
    }
    if (!bump && !landing && throwFeedback.textContent) throwFeedback.textContent = '';
    if (projectile) {
      projectile.elapsed += dt;
      if (projectile.elapsed >= throwTime) {
        const door = targetAt(projectile.at);
        const scored = door !== undefined;
        if (scored) {
          delivered.add(door);
          parcelCount.value = delivered.size;
          navigator.vibrate?.(20);
        }
        sound(scored ? 'bicycle-delivered' : 'bicycle-missed');
        landing = { at: projectile.at, delivered: scored, time: .95 };
        projectile = null;
        throwFeedback.textContent = scored ? 'Delivered!' : 'Missed the doorstep';
      }
    }
    throwButton.setAttribute('aria-disabled', String(Boolean(projectile) || bump > 0));
    hopButton.setAttribute('aria-disabled', String(hopElapsed < hopTime || bump > 0));
    progress.value = (distance - startAt) / (finishAt - startAt);
    draw();
    if (distance >= finishAt) finish();
    else frame = requestAnimationFrame(tick);
  }

  function reset() {
    cancelAnimationFrame(frame);
    lastTime = undefined;
    distance = startAt;
    projectile = null;
    landing = null;
    delivered = new Set();
    nextRoll = startAt + 23;
    nextObstacle = 0;
    hopElapsed = hopTime;
    bump = 0;
    throwFeedback.textContent = '';
    parcelCount.value = 0;
    progress.value = 0;
  }

  function open(puzzleLevel) {
    openingId++;
    level = puzzleLevel;
    route = hutongRide(level);
    reset();
    phase = 'ready';
    root.hidden = false;
    root.dataset.phase = phase;
    result.textContent = 'Bicycle Run';
    goalLabel.textContent = ` / ${route.goal} parcels`;
    hopButton.hidden = route.obstacles.length === 0;
    canvas.setAttribute('aria-label', route.obstacles.length
      ? 'Press Up Arrow to hop. Press Space or tap the street to throw a parcel'
      : 'Press Space or tap the street to throw a parcel');
    status.textContent = route.obstacles.length
      ? `Deliver ${route.goal} parcels. Hop over baskets and crates using the Hop button or ↑.`
      : 'Time your throws so the parcels land on lit doorsteps. Make five deliveries before the end of the street.';
    action.textContent = 'Start ride';
    action.disabled = false;
    overlay.hidden = false;
    resize();
    action.focus({ preventScroll: true });
  }

  function close() {
    if (root.hidden) return;
    cancelAnimationFrame(frame);
    openingId++;
    root.hidden = true;
    onExit();
  }

  action.addEventListener('click', async () => {
    if (phase === 'won' || phase === 'short' || phase === 'locked') {
      close();
      return;
    }
    if (phase === 'ready') {
      const id = openingId;
      action.disabled = true;
      const allowed = await onStart(level);
      if (id !== openingId) return;
      action.disabled = false;
      if (!allowed) {
        phase = 'locked';
        root.dataset.phase = phase;
        status.textContent = 'This level has used its ride. Check the countdown beside the puzzle.';
        action.textContent = 'Back to puzzle';
        action.focus({ preventScroll: true });
        return;
      }
      reset();
      sound('bicycle-bell');
    }
    phase = 'riding';
    lastTime = undefined;
    root.dataset.phase = phase;
    overlay.hidden = true;
    canvas.focus({ preventScroll: true });
    frame = requestAnimationFrame(tick);
  });

  root.querySelector('#ride-exit').addEventListener('click', close);
  throwButton.addEventListener('click', toss);
  hopButton.addEventListener('click', hop);
  canvas.addEventListener('click', toss);
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
    if (phase !== 'riding') return;
    if (event.code === 'ArrowUp' && route.obstacles.length) {
      event.preventDefault();
      if (!event.repeat) hop();
      return;
    }
    if (event.code !== 'Space' || event.target !== canvas) return;
    event.preventDefault();
    if (!event.repeat) toss();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || phase !== 'riding' || root.hidden) return;
    cancelAnimationFrame(frame);
    phase = 'paused';
    root.dataset.phase = phase;
    result.textContent = 'Ride paused';
    status.textContent = 'Your deliveries are saved for this ride.';
    action.textContent = 'Resume ride';
    overlay.hidden = false;
  });
  window.addEventListener('resize', resize);
  street.addEventListener('load', () => {
    if (!root.hidden && phase !== 'riding') draw();
  });
  rider.addEventListener('load', resize);
  return { open };
}

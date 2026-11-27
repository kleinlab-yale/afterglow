const deliveryGoal = 5;
const streetWidth = 1152;
const rideSpeed = 112;
const throwTime = .76;
const doorstepRadius = 27;
const startAt = -35;
const finishAt = 3120;
const porchCenters = [237, 625, 983];
const sidewalk = .711;

const doorsteps = Array.from({ length: 3 }, (_, block) =>
  porchCenters.map(center => block * streetWidth + (block % 2 ? streetWidth - center : center))
).flat().filter(position => position < finishAt - 25).sort((a, b) => a - b);

export function createBicycleRun(root, { onWin, onExit, sound }) {
  const canvas = root.querySelector('canvas');
  const context = canvas.getContext('2d');
  const overlay = root.querySelector('.ride-overlay');
  const action = root.querySelector('#ride-action');
  const parcelCount = root.querySelector('#ride-parcels');
  const progress = root.querySelector('#ride-progress');
  const status = root.querySelector('#ride-status');
  const result = root.querySelector('#ride-result');
  const rider = root.querySelector('.ride-rider');
  const throwButton = root.querySelector('#ride-throw');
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
  let launchHeight;
  let distance;
  let projectile;
  let landing;
  let delivered;
  let nextRoll;

  function resize() {
    if (root.hidden) return;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    sceneryScale = Math.max(.62, Math.min(1.55, height / 510));
    speed = rideSpeed * Math.max(.68, Math.min(1, width / 690)) * (reducedMotion.matches ? .8 : 1);
    const bike = rider.getBoundingClientRect();
    launchOffset = bike.width * .087 / sceneryScale;
    launchHeight = (bike.top + bike.height * .415) / height;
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
    const radius = doorstepRadius * sceneryScale;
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

  function plannedLanding() {
    return distance + launchOffset + (speed + 58) * throwTime;
  }

  function targetAt(point) {
    return doorsteps.find(door => !delivered.has(door) && Math.abs(door - point) <= doorstepRadius);
  }

  function draw() {
    if (!context || !width || !height) return;
    context.clearRect(0, 0, width, height);
    drawStreet();
    for (const door of doorsteps) drawPorch(door, delivered.has(door));

    const y = height * sidewalk;
    if (projectile) {
      const t = Math.min(1, projectile.elapsed / throwTime);
      const arc = height * (launchHeight * (1 - t) + sidewalk * t - .112 * 4 * t * (1 - t));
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
    if (phase !== 'riding' || projectile) return;
    projectile = { from: distance + launchOffset, at: plannedLanding(), elapsed: 0 };
    throwButton.setAttribute('aria-disabled', 'true');
    sound('bicycle-throw');
  }

  function finish() {
    const won = delivered.size >= deliveryGoal;
    phase = won ? 'won' : 'short';
    overlay.hidden = false;
    root.dataset.phase = phase;
    result.textContent = won ? 'Delivery complete!' : 'Delivery missed';
    status.textContent = won ? 'Large Firecracker earned.' : `You delivered ${delivered.size} of the ${deliveryGoal} parcels needed.`;
    action.textContent = won ? 'Back to puzzle' : 'Ride again';
    if (won) {
      sound('bicycle-finish');
      onWin();
    }
    action.focus({ preventScroll: true });
  }

  function tick(time) {
    if (phase !== 'riding') return;
    const dt = Math.min(.05, lastTime === undefined ? 0 : (time - lastTime) / 1000);
    lastTime = time;
    distance += speed * dt;
    if (distance >= nextRoll) {
      sound('bicycle-roll');
      nextRoll = distance + 59 + Math.random() * 17;
    }
    if (landing) {
      landing.time -= dt;
      if (landing.time <= 0) {
        throwFeedback.textContent = '';
        landing = null;
      }
    }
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
    throwButton.setAttribute('aria-disabled', String(Boolean(projectile)));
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
    throwFeedback.textContent = '';
    parcelCount.value = 0;
    progress.value = 0;
  }

  function open() {
    reset();
    phase = 'ready';
    root.hidden = false;
    root.dataset.phase = phase;
    result.textContent = 'Bicycle Run';
    status.textContent = 'Time your throws so the parcels land on lit doorsteps. Make five deliveries before the end of the street.';
    action.textContent = 'Start ride';
    overlay.hidden = false;
    resize();
    action.focus({ preventScroll: true });
  }

  function close() {
    if (root.hidden) return;
    cancelAnimationFrame(frame);
    root.hidden = true;
    onExit();
  }

  action.addEventListener('click', () => {
    if (phase === 'won') {
      close();
      return;
    }
    if (phase !== 'paused') {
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
  canvas.addEventListener('click', toss);
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
    if (phase !== 'riding' || event.code !== 'Space' || event.target !== canvas) return;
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

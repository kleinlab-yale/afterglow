const FLOOR = .0001;
const NOTES = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
const RESUME_RETRY_MS = 600;
let context;
let mix;
let texture;
let resuming;
let previousSessionType;

function setSessionType(type) {
  const session = globalThis.navigator?.audioSession;
  if (!session || session.type === type) return;
  try {
    const previous = session.type;
    session.type = type;
    return previous;
  } catch {
    // Some browsers expose the session without supporting every type.
  }
}

export function releaseAudio() {
  const audio = context;
  context = null;
  mix = null;
  texture = null;
  resuming = null;
  if (audio && audio.state !== 'closed') void audio.close().catch(() => {});
  if (previousSessionType) setSessionType(previousSessionType);
  previousSessionType = undefined;
}

export function unlockAudio({ mediaPlayback = false } = {}) {
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!AudioContext) return;

  try {
    const now = performance.now();
    // Safari can leave a resume request unresolved after an interruption.
    if (context?.state === 'interrupted' || (resuming && now - resuming.startedAt >= RESUME_RETRY_MS)) releaseAudio();
    if (!context || context.state === 'closed') {
      if (mediaPlayback) previousSessionType ??= setSessionType('playback');
      const audio = new AudioContext();
      const compressor = audio.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 15;
      compressor.ratio.value = 5;
      compressor.attack.value = .004;
      compressor.release.value = .14;
      const output = audio.createGain();
      output.gain.value = .8;
      compressor.connect(output);
      output.connect(audio.destination);

      const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .48), audio.sampleRate);
      const samples = noise.getChannelData(0);
      for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;

      context = audio;
      mix = compressor;
      texture = noise;
      resuming = null;
    }

    if (context.state !== 'running' && !resuming) {
      const attempt = { audio: context, startedAt: now, ready: context.resume().catch(() => {}) };
      resuming = attempt;
      void attempt.ready.then(() => {
        if (resuming === attempt) resuming = null;
      });
    }
  } catch {
    // The browser may prevent access to an audio output.
  }
}

function envelope(start, duration, amount, attack) {
  const node = context.createGain();
  node.gain.setValueAtTime(FLOOR, start);
  node.gain.exponentialRampToValueAtTime(amount, start + attack);
  node.gain.exponentialRampToValueAtTime(FLOOR, start + duration);
  node.connect(mix);
  return node;
}

function tone(frequency, start, duration, amount, options = {}) {
  const { wave = 'sine', end = frequency, attack = .008 } = options;
  const oscillator = context.createOscillator();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(end, start + duration);
  oscillator.connect(envelope(start, duration, amount, attack));
  oscillator.start(start);
  oscillator.stop(start + duration + .01);
}

function rush(start, duration, amount, from, to, { type = 'bandpass', width = .65 } = {}) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  source.buffer = texture;
  filter.type = type;
  filter.Q.value = width;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + duration);
  source.connect(filter);
  filter.connect(envelope(start, duration, amount, .006));
  const offset = Math.random() * (texture.duration - duration);
  source.start(start, offset, duration);
}

function sparkle(notes, start, { spacing = .042, amount = .073, length = .18 } = {}) {
  notes.forEach((frequency, index) => {
    const time = start + index * spacing;
    tone(frequency, time, length, amount / (1 + index * .12), { wave: 'triangle' });
    tone(frequency * 2.01, time, length * .48, amount * .19);
  });
}

function gemMatch(start, cascade, cleared) {
  const pitch = 2 ** (Math.min(7, Math.max(0, cascade - 1)) / 12);
  const notes = NOTES.slice(0, cleared >= 5 ? 4 : 3).map(frequency => frequency * pitch);
  tone(310 * pitch, start, .066, .107, { end: 185 * pitch });
  sparkle(notes, start + .018, { spacing: .033, amount: .087, length: .145 });
}

function gemDrop(start, cascade, cleared) {
  const big = cleared >= 8 || cascade >= 3;
  const pitch = 2 ** (Math.min(5, cascade - 1) / 12);
  tone(big ? 180 : 225, start, .21, big ? .19 : .13, { wave: 'triangle', end: 62 });
  rush(start, .135, big ? .16 : .09, 1550, 530);
  sparkle(NOTES.slice(big ? 0 : 2, 5).map(frequency => frequency * pitch), start + .017, {
    spacing: .032, amount: big ? .106 : .074, length: .20,
  });
}

function powerBlast(start, power) {
  if (power === 'row' || power === 'column') {
    const isRow = power === 'row';
    const [low, high] = [690, 3480];
    rush(start, .218, .21, isRow ? low : high, isRow ? high : low);
    tone(isRow ? 250 : 480, start, .19, .14, { wave: 'triangle', end: isRow ? 520 : 145 });
    sparkle(isRow ? [659.25, 987.77, 1318.51] : [1174.66, 880, 659.25], start + .043, {
      spacing: .035, amount: .081,
    });
  } else if (power === 'prism') {
    rush(start, .28, .14, 1200, 5850);
    tone(263, start, .24, .13, { wave: 'triangle', end: 1046.5 });
    sparkle(NOTES, start + .032, { spacing: .035, amount: .115, length: .23 });
  } else if (power === 'firecracker') {
    rush(start, .094, .22, 4600, 830);
    tone(410, start, .085, .16, { wave: 'triangle', end: 113 });
    tone(320, start + .062, .09, .10, { wave: 'triangle', end: 109 });
    sparkle([783.99, 1174.66], start + .05, { spacing: .038, amount: .083, length: .14 });
  } else {
    tone(169, start, .32, .25, { wave: 'triangle', end: 43 });
    rush(start, .26, .27, 4050, 370, { type: 'lowpass' });
    rush(start + .058, .105, .12, 4600, 1620);
    sparkle([587.33, 880, 1174.66], start + .05, { amount: .079 });
  }
}

function schedule(event, detail) {
  if (context?.state !== 'running') return;
  const start = context.currentTime + .009;
  const { cascade = 1, cleared = 3, powers = [], strong = false } = typeof detail === 'number' ? { cascade: detail } : detail;

  switch (event) {
    case 'swap':
      rush(start, .077, .10, 1200, 3100);
      tone(463, start + .014, .091, .075, { end: 704 });
      break;
    case 'invalid':
      tone(244, start, .116, .07, { wave: 'triangle', end: 125 });
      break;
    case 'match':
      gemMatch(start, cascade, cleared);
      break;
    case 'drop':
      gemDrop(start, cascade, cleared);
      break;
    case 'charge':
      rush(start, strong ? .19 : .095, strong ? .20 : .12, 817, 4070, { width: 1.8 });
      tone(184, start, strong ? .19 : .10, strong ? .13 : .085, { wave: 'triangle', end: 640 });
      break;
    case 'blast': {
      const distinctPowers = [...new Set(powers.length ? powers : ['burst'])].slice(0, 3);
      distinctPowers.forEach((power, index) => powerBlast(start + index * .038, power));
      if (strong) {
        tone(111, start, .36, .29, { wave: 'triangle', end: 42 });
        rush(start + .051, .094, .18, 5860, 2250);
        rush(start + .116, .16, .12, 3800, 1350);
        sparkle([783.99, 1046.5, 1567.98], start + .155, { spacing: .038, amount: .095 });
      }
      break;
    }
    case 'supernova-charge':
      rush(start, .34, .27, 410, 5200, { width: 1.35 });
      tone(84, start, .34, .20, { wave: 'triangle', end: 530, attack: .16 });
      tone(217, start + .12, .22, .095, { end: 1420, attack: .08 });
      break;
    case 'supernova-blast':
      tone(154, start, .46, .42, { wave: 'triangle', end: 47, attack: .005 });
      tone(94, start + .016, .52, .28, { end: 39, attack: .014 });
      rush(start, .42, .43, 6300, 310, { type: 'lowpass' });
      rush(start + .051, .16, .21, 4900, 1450);
      rush(start + .182, .25, .17, 2350, 410);
      sparkle([523.25, 698.46, 1046.5, 1396.91, 2093], start + .115, {
        spacing: .049, amount: .132, length: .26,
      });
      break;
    case 'supernova-landing':
      tone(179, start, .27, .31, { wave: 'triangle', end: 52, attack: .006 });
      rush(start, .20, .24, 2340, 375, { type: 'lowpass' });
      tone(241, start + .083, .18, .15, { end: 65 });
      break;
    case 'create':
      sparkle(powers.includes('prism') ? NOTES.slice(2) : [659.25, 880, 1174.66], start, {
        spacing: .054, amount: .112, length: .19,
      });
      break;
    case 'win':
      tone(261.63, start, .36, .137, { wave: 'triangle' });
      sparkle(NOTES, start, { spacing: .062, amount: .135, length: .27 });
      tone(783.99, start + .30, .32, .065, { wave: 'triangle' });
      break;
    case 'lose':
      sparkle([392, 329.63, 261.63], start, { spacing: .09, amount: .081, length: .25 });
      break;
    case 'purchase':
      sparkle([783.99, 987.77, 1318.51], start, { spacing: .047, amount: .117, length: .23 });
      break;
    case 'bicycle-bell':
      tone(1540, start, .30, .09, { attack: .003 });
      tone(2360, start, .15, .026, { attack: .003 });
      tone(1540, start + .16, .24, .063, { attack: .003 });
      break;
    case 'bicycle-roll':
      rush(start, .22, .038, 380, 565, { width: .9 });
      rush(start + .04, .03, .018, 2860, 1900, { width: 1.7 });
      rush(start + .087, .036, .014, 2430, 1650, { width: 1.3 });
      break;
    case 'bicycle-hop':
      rush(start, .078, .045, 610, 1280);
      tone(205, start + .01, .10, .032, { end: 395 });
      break;
    case 'bicycle-bump':
      rush(start, .16, .085, 840, 255, { type: 'lowpass' });
      tone(151, start, .12, .073, { wave: 'triangle', end: 74 });
      break;
    case 'bicycle-throw':
      rush(start, .19, .13, 620, 2500, { width: .95 });
      tone(315, start + .018, .13, .038, { end: 695 });
      break;
    case 'bicycle-missed':
      rush(start, .13, .07, 1150, 410, { type: 'lowpass' });
      tone(122, start, .11, .087, { end: 62 });
      break;
    case 'bicycle-delivered':
      rush(start, .075, .078, 1500, 600);
      tone(199, start, .086, .084, { wave: 'triangle', end: 89 });
      sparkle([880, 1174.66], start + .045, { spacing: .06, amount: .075, length: .15 });
      break;
    case 'bicycle-finish':
      sparkle([659.25, 783.99, 1046.5, 1318.51], start, { spacing: .065, amount: .091, length: .23 });
      break;
    case 'wok-start':
      tone(1340, start, .26, .068, { attack: .003 });
      tone(1995, start, .145, .022, { attack: .003 });
      break;
    case 'wok-toss':
      rush(start, .095, .091, 860, 2250);
      rush(start + .069, .22, .103, 1940, 3260, { width: .72 });
      tone(197, start + .035, .08, .035, { end: 115 });
      break;
    case 'wok-egg-crack':
      rush(start, .033, .12, 3300, 1780, { width: 1.2 });
      rush(start + .058, .041, .09, 2900, 1620, { width: 1.15 });
      rush(start + .107, .23, .089, 1610, 3100, { width: .7 });
      break;
    case 'wok-served':
      tone(385, start, .11, .042, { wave: 'triangle', end: 160 });
      sparkle([987.77, 1318.51], start + .035, { spacing: .049, amount: .067, length: .15 });
      break;
    case 'wok-miss':
      tone(285, start, .139, .057, { wave: 'triangle', end: 139 });
      break;
  }
}

export function playSound(event, detail = 1) {
  if (context?.state === 'running') {
    schedule(event, detail);
    return;
  }
  const attempt = resuming;
  if (attempt) {
    const requestedAt = performance.now();
    void attempt.ready.then(() => {
      if (context === attempt.audio && performance.now() - requestedAt < 240) schedule(event, detail);
    });
  }
}

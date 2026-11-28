import assert from 'node:assert/strict';
import test from 'node:test';
import { playSound, releaseAudio, unlockAudio } from './audio.js';

function mockAudio(t) {
  const contexts = [];
  let time = 0;
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class TestAudioContext {
    state = 'suspended';
    currentTime = 0;
    sampleRate = 100;
    starts = 0;
    noiseBursts = [];
    destination = {};
    constructor() { contexts.push(this); }
    createBuffer(_, length, rate) {
      return { duration: length / rate, getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
      return { connect() {}, start: (time, offset, duration) => { this.noiseBursts.push({ time, offset, duration }); } };
    }
    createBiquadFilter() { return { Q: {}, frequency: param(), connect() {} }; }
    createDynamicsCompressor() {
      return { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect() {} };
    }
    createGain() { return { gain: param(), connect() {} }; }
    createOscillator() {
      return { frequency: param(), connect() {}, start: () => { this.starts++; }, stop() {} };
    }
    resume() {
      return new Promise(resolve => {
        this.completeResume = () => {
          if (this.state !== 'closed') this.state = 'running';
          resolve();
        };
      });
    }
    close() {
      this.state = 'closed';
      return Promise.resolve();
    }
  }
  Object.defineProperty(globalThis, 'AudioContext', { value: TestAudioContext, configurable: true });
  t.mock.method(performance, 'now', () => time);
  t.after(() => {
    releaseAudio();
    delete globalThis.AudioContext;
  });
  return { contexts, advance: milliseconds => { time += milliseconds; } };
}

test('the first effect plays when audio resumes and the next gesture can start fresh after release', async t => {
  const { contexts } = mockAudio(t);
  unlockAudio();
  playSound('invalid');
  assert.equal(contexts[0].starts, 0);
  contexts[0].completeResume();
  await new Promise(setImmediate);
  assert.equal(contexts[0].starts, 1);
  releaseAudio();
  assert.equal(contexts[0].state, 'closed');
  unlockAudio();
  assert.equal(contexts.length, 2);
});

test('a pending resume cannot block a later gesture or replay an old effect', async t => {
  const { contexts, advance } = mockAudio(t);
  unlockAudio();
  playSound('invalid');
  advance(650);
  unlockAudio();
  assert.equal(contexts[0].state, 'closed');
  assert.equal(contexts.length, 2);
  playSound('invalid');
  contexts[1].completeResume();
  await new Promise(setImmediate);
  assert.equal(contexts[1].starts, 1);
  contexts[0].completeResume();
  await new Promise(setImmediate);
  assert.equal(contexts[1].starts, 1);
});

test('Supernova schedules separate charge, blast, and landing sounds within the noise buffer', async t => {
  const { contexts } = mockAudio(t);
  unlockAudio();
  const audio = contexts[0];
  audio.completeResume();
  await new Promise(setImmediate);

  playSound('supernova-charge');
  const chargeTones = audio.starts;
  assert.ok(chargeTones > 0);

  audio.currentTime = .35;
  playSound('supernova-blast');
  assert.ok(audio.starts > chargeTones);
  const blastTones = audio.starts;

  audio.currentTime = 1.22;
  playSound('supernova-landing');
  assert.ok(audio.starts > blastTones);
  assert.deepEqual(audio.noiseBursts.map(({ duration }) => duration), [.34, .42, .16, .25, .20]);
  assert.ok(audio.noiseBursts.every(({ offset, duration }) => offset >= 0 && offset + duration <= .48));
  assert.ok(audio.noiseBursts.at(-1).time > 1.22);
});

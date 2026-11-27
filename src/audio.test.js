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
    destination = {};
    constructor() { contexts.push(this); }
    createBuffer() { return { getChannelData: () => new Float32Array(48) }; }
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

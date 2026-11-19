import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { LoopAudio } from '../src/audio/loop.ts';

// Mock only the browser clock/nodes. These tests exercise the real transport,
// including delayed audio permission and edits arriving between scheduled beats.
let intervals, contexts;
const originals = { AudioContext: globalThis.AudioContext, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval };

class Param {
  value = 0;
  setValueAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
  cancelScheduledValues() {}
}
class Node {
  gain = new Param();
  frequency = new Param();
  Q = new Param();
  connect(node) { return node; }
  disconnect() { this.disconnected = true; }
}
class Source extends Node {
  constructor(context, kind) { super(); this.context = context; this.kind = kind; context.sources.push(this); }
  start(time) { this.startTime = time; }
  stop(time) { this.stopTime = time; }
}
class FakeAudioContext {
  static delayResume = false;
  static rejectResume = false;
  currentTime = 0;
  sampleRate = 1000;
  state = 'suspended';
  destination = new Node();
  sources = [];
  constructor() { contexts.push(this); }
  addEventListener() {}
  createBuffer() { return { getChannelData: () => new Float32Array(1000) }; }
  createGain() { return new Node(); }
  createBiquadFilter() { return new Node(); }
  createOscillator() { return new Source(this, 'tone'); }
  createBufferSource() { return new Source(this, 'noise'); }
  resume() {
    if (FakeAudioContext.rejectResume) return Promise.reject(new Error('Audio denied'));
    if (FakeAudioContext.delayResume) return new Promise(resolve => { this.finishResume = () => { this.state = 'running'; resolve(); }; });
    this.state = 'running';
    return Promise.resolve();
  }
  close() { this.state = 'closed'; return Promise.resolve(); }
  advance(time) {
    this.currentTime = time;
    for (const source of this.sources) {
      if (!source.ended && source.stopTime <= time) { source.ended = true; source.onended?.(); }
    }
    for (const callback of intervals.values()) callback();
  }
}

beforeEach(() => {
  intervals = new Map();
  contexts = [];
  FakeAudioContext.delayResume = false;
  FakeAudioContext.rejectResume = false;
  globalThis.AudioContext = FakeAudioContext;
  let id = 0;
  globalThis.setInterval = callback => { intervals.set(++id, callback); return id; };
  globalThis.clearInterval = timer => intervals.delete(timer);
});
afterEach(() => Object.assign(globalThis, originals));

test('pausing while audio permission is pending cancels startup', async () => {
  FakeAudioContext.delayResume = true;
  const engine = new LoopAudio();
  let stops = 0;
  const pending = engine.start(() => ['click'], () => 107, undefined, () => stops++);
  engine.stop();
  contexts[0].finishResume();
  await pending;
  assert.equal(engine.getPosition(), null);
  assert.equal(contexts[0].sources.length, 0);
  assert.equal(intervals.size, 0);
  assert.equal(stops, 1);
  engine.dispose();
});

test('a newer start supersedes pending playback without duplicate schedulers', async () => {
  FakeAudioContext.delayResume = true;
  const engine = new LoopAudio();
  const first = engine.start(() => Array(8).fill('click'), () => 107);
  const resolveFirst = contexts[0].finishResume;
  const second = engine.start(() => Array(8).fill('click'), () => 107);
  contexts[0].finishResume();
  await second;
  resolveFirst();
  await first;
  assert.equal(intervals.size, 1);
  assert.equal(contexts[0].sources.length, 1);
  engine.dispose();
});

test('audio startup rejection can be retried', async () => {
  FakeAudioContext.rejectResume = true;
  const engine = new LoopAudio();
  await assert.rejects(engine.start(() => ['click'], () => 107), /Audio denied/);
  assert.equal(engine.getPosition(), null);
  assert.equal(intervals.size, 0);
  FakeAudioContext.rejectResume = false;
  await engine.start(() => ['click'], () => 107);
  assert.equal(engine.getPosition(), 0);
  assert.equal(intervals.size, 1);
  engine.dispose();
});

test('adjacent hum beats share a sustained voice and the visual clock follows audio', async () => {
  const engine = new LoopAudio();
  const pattern = ['click', 'silence', 'crackle', 'click', 'hum', 'hum', 'click', 'silence'];
  await engine.start(() => pattern, () => 107);
  const context = contexts[0];
  for (let time = .025; time < 1.65; time += .025) context.advance(time);
  const tones = context.sources.filter(source => source.kind === 'tone');
  assert.equal(tones.length, 3, 'One hum voice, with three harmonic oscillators');
  const end = .045 + 6 * 30 / 107;
  tones.forEach(tone => assert.ok(Math.abs(tone.stopTime - end - .01) < 1e-8));
  const expected = (context.currentTime - .045) / (30 / 107);
  assert.ok(Math.abs(engine.getPosition() - expected) < 1e-8);
  engine.dispose();
});

test('pattern and tempo edits affect the next unscheduled beat', async () => {
  const engine = new LoopAudio();
  const pattern = Array(8).fill('silence');
  const beats = [];
  let bpm = 107;
  await engine.start(() => pattern, () => bpm, (...beat) => beats.push(beat));
  pattern[1] = 'click';
  bpm = 120;
  contexts[0].advance(.225);
  assert.equal(contexts[0].sources.length, 1);
  assert.equal(beats[1][0], 1);
  assert.equal(beats[1][2], .25);
  assert.ok(Math.abs(beats[1][1] - (.045 + 30 / 107)) < 1e-8);
  engine.dispose();
});

test('a stalled scheduler skips missed notes instead of playing a backlog', async () => {
  const engine = new LoopAudio();
  await engine.start(() => Array(8).fill('click'), () => 107);
  contexts[0].advance(10);
  assert.ok(contexts[0].sources.length <= 2);
  contexts[0].advance(10.1);
  assert.ok(contexts[0].sources.length <= 2);
  engine.stop();
  assert.equal(intervals.size, 0);
  assert.equal(engine.getPosition(), null);
  engine.dispose();
  assert.equal(contexts[0].state, 'closed');
});

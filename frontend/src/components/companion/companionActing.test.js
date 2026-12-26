import test from 'node:test';
import assert from 'node:assert/strict';
import { COVERED, CROUCH, flight, HOP, LAUNCH } from './companionFarewell.js';
import { createActor, lengthOf, TAP_TRICKS } from './companionActing.js';

function perform(name, fps = 60) {
  const actor = createActor();
  actor.play(name, 0);
  const frames = [];
  let frame;
  let t = 0;
  do {
    t += 1000 / fps;
    frame = actor.step(t, 1 / fps);
    frames.push({ t, ...frame.pose, face: frame.face, cues: frame.cues });
  } while (frame.busy && t < 15000);
  return { frames, last: frame, t };
}
const NAMES = [
  ...TAP_TRICKS,
  'celebrate',
  'huff',
  'cheer',
  'bye',
  'rush',
  'shakeHead',
  'lookAround',
];

test('every trick ends exactly at rest, soon after its script, on fast and slow screens', () => {
  for (const name of NAMES) {
    for (const fps of [30, 60, 144]) {
      const { last, t } = perform(name, fps);
      assert.equal(last.busy, false, `${name} at ${fps}`);
      assert.ok(t < lengthOf(name) + 2500, `${name} at ${fps} took ${t}`);
      assert.equal(last.face, null);
      assert.deepEqual(
        [last.pose.stretch, last.pose.size, last.pose.lean, last.pose.curl],
        [0, 1, 0, 0]
      );
    }
  }
});

test('he stays a sensible shape all the way through', () => {
  for (const name of NAMES) {
    for (const pose of perform(name, 30).frames) {
      assert.ok(pose.size > 0.6 && pose.size < 1.7, `${name} size ${pose.size}`);
      assert.ok(Math.abs(pose.stretch) <= 0.7, `${name} stretch ${pose.stretch}`);
      assert.ok(Math.abs(pose.lean) < 45, `${name} lean ${pose.lean}`);
    }
  }
});

test('he crouches before he jumps, and his curl trails after his body', () => {
  for (const name of ['wave', 'spin']) {
    const { frames } = perform(name);
    const jump = frames.find((frame) => frame.cues.includes('jump'));
    const before = frames.filter((frame) => frame.t < jump.t);
    assert.ok(Math.min(...before.map((frame) => frame.stretch)) < -0.2, name);
  }
  assert.ok(perform('dance').frames.some((frame) => Math.abs(frame.curl) > 8));
});

test('each cue comes once, and stopping a trick drops the rest of it', () => {
  const cues = (name) => perform(name).frames.flatMap((frame) => frame.cues);
  assert.deepEqual(['wave', 'spin', 'sneeze', 'puffup', 'rush'].map(cues), [
    ['jump'],
    ['jump'],
    ['sneeze'],
    ['breathe'],
    ['launch'],
  ]);
  const actor = createActor();
  actor.play('sneeze', 0);
  actor.step(500, 0.016);
  actor.end();
  const after = actor.step(1200, 0.016);
  assert.deepEqual([after.cues, after.face], [[], null]);
});

test('his goodbye takes him to the middle, back a little, then ever faster to full size', () => {
  const FULL = 40;
  assert.deepEqual(flight(0, FULL), { across: 0, arc: 0, size: 1 });
  assert.equal(flight(HOP / 2, FULL).arc, 1);
  assert.deepEqual([flight(HOP, FULL).across, flight(HOP, FULL).arc], [1, 0]);
  assert.ok(flight(LAUNCH, FULL).size < flight(CROUCH, FULL).size);
  assert.ok(Math.abs(flight(COVERED, FULL).size - FULL) < 1e-9);
  const sizes = Array.from({ length: 9 }, (_, i) => flight(LAUNCH + i * 60, FULL).size);
  const steps = sizes.slice(1).map((size, i) => size - sizes[i]);
  steps.slice(1).forEach((step, i) => assert.ok(step > steps[i]));
});

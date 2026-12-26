import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createShakeDetector,
  fall,
  keepInside,
  limits,
  pointerVelocity,
  releaseKind,
  repivot,
} from './companionMotion.js';

const screen = limits({ width: 390, height: 700, boxWidth: 56, boxHeight: 66 });

test('a quick zigzag is a shake; a slow drag and small jitters are not', () => {
  const zigzag = (step, width) => {
    const feed = createShakeDetector();
    let shaken = false;
    for (let i = 0; i < 60; i += 1) {
      const phase = i % 8;
      shaken = feed((phase < 4 ? phase : 8 - phase) * width, 100, i * step) || shaken;
    }
    return shaken;
  };
  assert.equal(zigzag(20, 20), true);
  assert.equal(zigzag(150, 20), false);
  assert.equal(zigzag(20, 3), false);

  const straight = createShakeDetector();
  for (let i = 0; i < 100; i += 1) assert.equal(straight(i * 9, i * 4, i * 16), false);
});

test('any throw comes to rest on the floor, inside the screen', () => {
  for (const [vx, vy] of [
    [2600, -2600],
    [-2600, -900],
    [0, 2600],
    [900, 0],
    [-40, -30],
  ]) {
    for (const flutter of [false, true]) {
      let body = { x: 150, y: 300, vx, vy };
      let resting = false;
      let steps = 0;
      while (!resting && steps < 60 * 12) {
        ({ body, resting } = fall(body, screen, 1 / 60, flutter));
        assert.ok(body.x >= 0 && body.x <= screen.right, 'stays between the sides');
        assert.ok(body.y >= 0 && body.y <= screen.floor, 'stays between top and floor');
        steps += 1;
      }
      assert.ok(resting, `settles after ${vx},${vy}`);
      assert.equal(body.y, screen.floor);
    }
  }
});

test('a smaller screen brings him back into view', () => {
  const small = limits({ width: 320, height: 400, boxWidth: 56, boxHeight: 66, bottomGap: 80 });
  assert.deepEqual(keepInside({ x: 900, y: 900 }, small), { x: 264, y: 254 });
});

test('tap, drop and throw are told apart', () => {
  assert.equal(releaseKind({ travelled: 2, heldMs: 120, vx: 0, vy: 0 }), 'tap');
  assert.equal(releaseKind({ travelled: 2, heldMs: 900, vx: 0, vy: 0 }), 'drop');
  assert.equal(releaseKind({ travelled: 200, heldMs: 900, vx: 90, vy: 40 }), 'drop');
  assert.equal(releaseKind({ travelled: 200, heldMs: 200, vx: 900, vy: -300 }), 'throw');
});

test('holding still before letting go is not a throw', () => {
  const samples = [
    { x: 0, y: 0, t: 0 },
    { x: 300, y: 0, t: 60 },
  ];
  assert.ok(pointerVelocity(samples, 60).vx > 1000);
  assert.deepEqual(pointerVelocity(samples, 400), { vx: 0, vy: 0 });
});

test('changing the turning point does not move him on screen', () => {
  const body = { x: 40, y: 50, angle: 30 };
  const place = ({ x, y, angle }, [ox, oy], [px, py]) => {
    const a = (angle * Math.PI) / 180;
    return [
      x + ox + (px - ox) * Math.cos(a) - (py - oy) * Math.sin(a),
      y + oy + (px - ox) * Math.sin(a) + (py - oy) * Math.cos(a),
    ];
  };
  const before = place(body, [10, 5], [30, 60]);
  const after = place(repivot(body, [10, 5], [28, 66]), [28, 66], [30, 60]);
  before.forEach((value, index) => assert.ok(Math.abs(value - after[index]) < 1e-9));
});

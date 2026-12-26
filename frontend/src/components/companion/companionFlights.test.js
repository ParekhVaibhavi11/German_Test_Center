import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseFlight, createFlight, fittingFlights } from './companionFlights.js';

const WIDE = { area: { right: 1240, floor: 730 }, box: [60, 70] };
const PHONE = { area: { right: 342, floor: 720 }, box: [48, 56] };
const thrown = (x, y, vx, vy) => ({ x, y, vx, vy, angle: 0, spin: 0 });
const THROWS = {
  plain: [thrown(600, 600, 500, -300), WIDE],
  superhero: [thrown(150, 350, 1500, -250), WIDE],
  umbrella: [thrown(600, 500, 250, -1500), WIDE],
  splat: [thrown(900, 400, 1900, -300), WIDE],
  burst: [thrown(600, 60, 350, 900), WIDE],
};
const ends = {
  umbrella: [thrown(150, 500, 200, -1600), PHONE],
  splat: [thrown(200, 400, 1300, -200), PHONE],
  burst: [thrown(150, 50, 100, 900), PHONE],
};

// Like the page, it writes every frame back into the same `body` it threw him with.
function fly(name, [start, { area, box }], fps = 60) {
  const body = { ...start };
  const flight = createFlight(name, { body, area, box });
  const frames = [];
  do {
    const now = flight.step(1 / fps);
    Object.assign(body, { x: now.x, y: now.y, vx: now.vx, vy: now.vy, angle: now.angle });
    frames.push(now);
  } while (!frames[frames.length - 1].done && frames.length < fps * 12);
  return frames;
}

test('each kind of throw suits its own flight, on wide screens and phones', () => {
  Object.entries(THROWS).forEach(([name, [body, { area }]]) => {
    const fits = fittingFlights(body, area);
    if (name === 'plain') assert.deepEqual(fits, []);
    else assert.ok(fits.includes(name), `${name}: ${fits}`);
  });
  Object.entries(ends).forEach(([name, [body, { area }]]) =>
    assert.ok(fittingFlights(body, area).includes(name), `${name} on a phone`)
  );
});

test('he never does the same special flight twice in a row', () => {
  const [body, { area }] = THROWS.burst;
  assert.equal(chooseFlight({ body, area, random: () => 0 }), 'burst');
  assert.equal(chooseFlight({ body, area, previous: 'burst', random: () => 0 }), 'plain');
});

test('every flight ends standing on the floor, inside the screen, at any frame rate', () => {
  for (const [name, setup] of [...Object.entries(THROWS), ...Object.entries(ends)]) {
    const { area } = setup[1];
    for (const fps of [30, 60, 144]) {
      const frames = fly(name, setup, fps);
      const last = frames[frames.length - 1];
      const label = `${name} at ${fps}`;
      assert.ok(last.done, `${label} did not end`);
      assert.ok(frames.length / fps < 7.5, `${label} took ${frames.length / fps}s`);
      assert.ok(Math.abs(last.y - area.floor) < 1.5, `${label} ended at ${last.y}`);
      assert.ok(last.x >= -1 && last.x <= area.right + 1, label);
      assert.ok(Math.abs(last.angle) < 1 && last.stretch < 0.02, label);
      assert.deepEqual([last.form, last.pieces.length], ['whole', 0]);
      assert.ok(Math.abs(last.size - 1) < 0.02 && last.open < 0.04, label);
    }
  }
});

test('nothing jumps from one frame to the next', () => {
  for (const [name, setup] of Object.entries(THROWS)) {
    const frames = fly(name, setup, 240);
    frames.slice(1).forEach((frame, i) => {
      const was = frames[i];
      const moved = Math.hypot(frame.x - was.x, frame.y - was.y);
      assert.ok(moved < 14, `${name} moved ${moved} in ${was.phase} to ${frame.phase}`);
      assert.ok(Math.abs(frame.angle - was.angle) < 6, `${name} turned in ${frame.phase}`);
      assert.ok(Math.abs(frame.stretch - was.stretch) < 0.12, `${name} snapped in ${frame.phase}`);
    });
  }
});

test('a harder throw leaves him flatter against the side, and holds him longer', () => {
  const hit = (vx) => {
    const frames = fly('splat', [thrown(900, 400, vx, -300), WIDE]);
    const stuck = frames.filter(({ phase }) => phase === 'stuck');
    return { flat: Math.max(...stuck.map(({ stretch }) => stretch)), long: stuck.length };
  };
  const [soft, hard] = [hit(1000), hit(2400)];
  assert.ok(hard.flat > soft.flat && hard.long > soft.long);
  assert.ok(hard.flat < 0.62);
});

test('as a superhero he glides down and skids to a stop before he reaches the side', () => {
  for (const [body, setup] of [
    [thrown(150, 350, 1500, -250), WIDE],
    [thrown(250, 345, 2600, -300), WIDE],
    [thrown(1000, 300, -1000, 100), WIDE],
    [thrown(40, 500, 1100, -100), PHONE],
  ]) {
    assert.ok(fittingFlights(body, setup.area).includes('superhero') || setup === PHONE);
    const frames = fly('superhero', [body, setup]);
    const phases = [...new Set(frames.map(({ phase }) => phase))];
    assert.deepEqual(phases, ['superhero', 'skid', 'rise'], `at ${body.vx}`);
    const skid = frames.filter(({ phase }) => phase === 'skid');
    assert.ok(Math.abs(skid[0].x - skid[skid.length - 1].x) > 25, `skids at ${body.vx}`);
  }
});

test('the umbrella slows his fall, and he swings under it', () => {
  const floating = fly('umbrella', THROWS.umbrella).filter(({ phase }) => phase === 'float');
  const settled = floating.slice(Math.floor(floating.length / 2));
  settled.forEach(({ vy }) => assert.ok(vy < 300));
  const angles = floating.map(({ angle }) => angle);
  assert.ok(Math.max(...angles) > 12 && Math.min(...angles) < -8);
});

test('the pieces come from all of him, and go back into one', () => {
  const counts = fly('burst', THROWS.burst).map(({ pieces }) => pieces.length);
  assert.equal(Math.max(...counts), 6);
  const falling = counts.slice(counts.indexOf(6));
  falling.slice(1).forEach((count, i) => assert.ok(count <= falling[i]));
});

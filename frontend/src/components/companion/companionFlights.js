// How Drizzle flies when he is thrown. Pure: no DOM and no clock. Every flight starts from the speed
// of the hand and is worked out from forces, in small fixed steps, so it is the same on any screen.
// He is soft: `strain` says how far he is pulled out of shape, along any axis, keeping his volume.
// Positions are the middle of his box in pixels, speeds are pixels per second.
import { clamp, smooth, spring } from './companionMotion.js';

const STEP = 1 / 240;
const GRAVITY = 2600;
const AIR = 0.0002; // Drag for each unit of speed squared.
const GIVE = 0.0095; // How far a hit pushes him out of shape.
const MOST = 0.62; // He never gets flatter than this.
const PIECES = [0.58, 0.42, 0.4, 0.36, 0.33, 0.29];
const TERMINAL = 280; // Under the umbrella, at most.

const radians = (degrees) => (degrees * Math.PI) / 180;

// The path of a plain throw until he first touches the floor.
function lookAhead({ x, y, vx, vy }, { right, floor }) {
  const seen = { top: y, side: 0, landing: 0 };
  for (let i = 0; i < 2400; i += 1) {
    const speed = Math.hypot(vx, vy);
    vx -= AIR * speed * vx * STEP;
    vy += (GRAVITY - AIR * speed * vy) * STEP;
    x += vx * STEP;
    y += vy * STEP;
    if (x < 0 || x > right) {
      if (!seen.side) seen.side = Math.abs(vx);
      x = clamp(x, 0, right);
      vx *= -0.55;
    }
    if (y < 0) {
      y = 0;
      vy = Math.abs(vy) * 0.3;
    }
    seen.top = Math.min(seen.top, y);
    if (y >= floor) {
      seen.landing = vy;
      break;
    }
  }
  return seen;
}

// Which flights suit this throw. `body` is his box as it is let go, `area` is where it may be.
export function fittingFlights(body, area) {
  const { top, side, landing } = lookAhead(body, area);
  const [across, up] = [Math.abs(body.vx), body.y - top];
  const room = body.vx > 0 ? area.right - body.x : body.x;
  const fits = [];
  if (side >= 700) fits.push('splat');
  if (up >= Math.max(110, area.floor * 0.25)) fits.push('umbrella');
  const drop = area.floor - body.y;
  // He needs room to glide down at a low angle before the side.
  const glides = room >= 240 && drop >= 60 && drop <= room * 0.8;
  if (across >= 800 && across > Math.abs(body.vy) * 1.3 && glides) fits.push('superhero');
  if (landing >= 1450 && side < 700) fits.push('burst');
  return fits;
}

// One of those at random, but never the special one he did last.
export function chooseFlight({ body, area, previous, random = Math.random }) {
  const fits = fittingFlights(body, area).filter((name) => name !== previous);
  return fits[Math.floor(random() * fits.length)] ?? 'plain';
}

// Half his size in a direction, when he is tilted and out of shape.
function extent([dx, dy], { angle, stretch, axis }, [halfWide, halfTall]) {
  const [ac, as] = [Math.cos(axis), Math.sin(axis)];
  const along = (dx * ac + dy * as) * Math.exp(stretch);
  const across = (dy * ac - dx * as) * Math.exp(-stretch);
  const [x, y] = [along * ac - across * as, along * as + across * ac];
  const tilt = radians(angle);
  return Math.hypot(
    (x * Math.cos(tilt) + y * Math.sin(tilt)) * halfWide,
    (y * Math.cos(tilt) - x * Math.sin(tilt)) * halfTall
  );
}

// `step(dt)` moves him on and tells how to draw him:
//   x, y, angle, stretch, axis   where his box is, his tilt, and his shape along an axis
//   curl, wings, foot, size      the parts that arrive late          open   the umbrella, 0 to 1
//   face, look                   his expression                      form   'whole', 'pieces', 'forming'
//   pieces, puffs                clouds he is in, and new vapour     recover  a trick to end with
export function createFlight(name, { body, area, box, random = Math.random }) {
  const [wide, tall] = box;
  const half = [wide * 0.43, tall / 2];
  const ground = area.floor + tall / 2;
  const [leftWall, rightWall] = [wide / 2, area.right + wide / 2];
  const at = { x: body.x + wide / 2, y: body.y + tall / 2, vx: body.vx, vy: body.vy };
  const tilt = { angle: body.angle, spin: body.spin, goal: null, stiff: 150, damp: 15 };
  const strain = { a: 0, b: 0, va: 0, vb: 0, hold: 0 };
  const late = { curl: 0, curlSpeed: 0, wings: 0, wingSpeed: 0, foot: 0, footSpeed: 0 };
  const dir = Math.sign(body.vx) || 1;
  let phase = name;
  let clock = 0; // Seconds in this phase.
  let age = 0;
  let puffs = [];
  let face = null;
  let rebound = null; // While he is pressed on the floor, before he springs off again.
  let hardest = 0;
  let recover = null;
  let done = false;
  let travelled = 0;
  let before = [at.vx, at.vy];
  // Superhero.
  const from = at.x; // `body` itself is moved along with him.
  const ahead = () => (dir > 0 ? rightWall - at.x : at.x - leftWall);
  const room = ahead();
  const cruise = clamp(room * 0.5, 160, 560);
  const brake = Math.max(3.2, (Math.abs(at.vx) - cruise) / (room * 0.3));
  let rub = 720; // How hard the floor slows him.
  // Umbrella.
  const canopy = { open: 0, speed: 0, goal: 0, swing: 0, rate: 0, fall: TERMINAL };
  // Splat.
  const wall = { grip: 0, press: 0, side: dir, stick: 0 };
  // Burst.
  const swell = { size: 1, speed: 0 };
  let pieces = [];
  let form = 'whole';
  let glance = 0;

  function enter(next) {
    phase = next;
    clock = 0;
  }

  function vapour(x, y, radius, vx = 0, vy = 0, life = 0.55) {
    puffs.push({ x, y, radius: wide * radius, vx, vy, life });
  }

  // Vapour squeezed out sideways along whatever he hit.
  function splash(x, y, [ax, ay], speed) {
    const strength = clamp(speed / 1800, 0.25, 1);
    for (let i = 0; i < 6; i += 1) {
      const push = (i % 2 ? -1 : 1) * (90 + random() * 330) * strength;
      const off = (random() * 60 + 10) * strength;
      vapour(
        x + ax * push * 0.05,
        y + ay * push * 0.05,
        0.1 + random() * 0.13 * strength,
        ax * push - ay * off * wall.side,
        ay * push - ax * off,
        0.4 + random() * 0.35
      );
    }
  }

  function air(dt) {
    const speed = Math.hypot(at.vx, at.vy);
    at.vx -= AIR * speed * at.vx * dt;
    at.vy += (GRAVITY - AIR * speed * at.vy) * dt;
    at.x += at.vx * dt;
    at.y += at.vy * dt;
    if (at.y < tall / 2) {
      at.y = tall / 2;
      strain.va += at.vy * -GIVE * 0.6;
      at.vy = Math.abs(at.vy) * 0.3;
    }
  }

  function sides() {
    if (at.x >= leftWall && at.x <= rightWall) return 0;
    const speed = Math.abs(at.vx);
    at.x = clamp(at.x, leftWall, rightWall);
    strain.va -= speed * GIVE * 0.8;
    at.vx *= -0.55;
    return speed;
  }

  // Soft landing: he is pressed flat first and only then springs off, a little lower each time.
  function floor(dt, { bounce = 0.42, onHit = () => {} } = {}) {
    if (rebound) {
      at.y = ground;
      at.x += at.vx * dt;
      at.vx *= Math.exp(-2.5 * dt);
      rebound.peak = Math.max(rebound.peak, strain.a);
      if (strain.va < 0 && strain.a < rebound.peak * 0.45) {
        at.vy = -rebound.speed;
        rebound = null;
      }
      return true;
    }
    if (at.y < ground) return false;
    const speed = at.vy;
    at.y = ground;
    if (speed > 190) {
      hardest = Math.max(hardest, speed);
      strain.va += speed * GIVE;
      if (speed > 520) splash(at.x, ground + half[1] - 5, [1, 0], speed);
      rebound = { speed: speed * bounce, peak: 0 };
      at.vy = 0;
      onHit(speed);
    } else {
      at.vy = 0;
      at.vx *= Math.exp(-9 * dt);
      if (Math.abs(at.vx) < 14) at.vx = 0;
    }
    return true;
  }

  const still = () =>
    !rebound &&
    at.y >= ground &&
    !at.vx &&
    !at.vy &&
    Math.hypot(strain.a, strain.b) < 0.012 &&
    Math.hypot(strain.va, strain.vb) < 0.2 &&
    Math.abs(tilt.angle) < 0.4 &&
    Math.abs(tilt.spin) < 5;

  function finish(trick = null) {
    recover = trick;
    done = true;
  }

  function trail(dt) {
    const speed = Math.hypot(at.vx, at.vy);
    travelled += speed * dt;
    if (speed < 420 || travelled < 12) return;
    travelled = 0;
    // Many thin wisps close together, so that they run into one.
    const loose = () => (random() - 0.5) * wide * 0.34;
    vapour(
      at.x + loose() - at.vx * 0.014,
      at.y + loose() - at.vy * 0.014,
      0.16 + random() * 0.12,
      at.vx * 0.2 + loose() * 2,
      at.vy * 0.2 + loose() * 2,
      clamp((wide * 2.6) / speed, 0.1, 0.32) * (0.7 + random() * 0.6)
    );
  }

  const leanInto = () => clamp(at.vx * 0.024, -32, 32);

  const act = {
    plain(dt) {
      air(dt);
      if (sides() > 500) splash(at.x, at.y, [0, 1], 700);
      const down = floor(dt);
      tilt.goal = down ? 0 : leanInto();
      face = at.vy > 900 && ground - at.y < at.vy * 0.07 ? 'squeeze' : null;
      if (rebound) face = 'squeeze';
      if (hardest) face = rebound ? 'squeeze' : 'happy';
      if (down && still()) finish(hardest > 1300 ? 'shakeHead' : null);
    },

    superhero(dt) {
      // He glides: speed fades to a cruise, and he sinks so that he comes down before the side.
      const speed = Math.abs(at.vx);
      at.vx -= Math.sign(at.vx) * (speed - cruise) * brake * dt;
      const left = Math.max(30, room * 0.52 - Math.abs(at.x - from) - speed * 0.1);
      const height = ground - at.y;
      // Close to the floor he pulls up and comes in low, if there is room for it before the side.
      const flare = 0.5 + 0.8 * smooth((height - 10) / 90);
      const steepest = speed * Math.max(flare, height / Math.max(20, ahead() * 0.5));
      const sink = Math.min(clamp((height / left) * speed, 40, 760), steepest) * smooth(age / 0.35);
      at.vy += (sink - at.vy) * 8 * dt;
      at.x += at.vx * dt;
      at.y = Math.max(tall / 2, at.y + at.vy * dt);
      const pitch = (Math.atan2(at.vy, Math.abs(at.vx)) * 180) / Math.PI;
      // Little gusts keep him from flying like a ruler.
      tilt.goal = dir * clamp(76 + pitch * 0.8 + Math.sin(age * 9) * 3, 30, 122);
      Object.assign(tilt, { stiff: 110, damp: 15 });
      face = 'happy';
      if (sides()) enter('plain');
      if (at.y >= ground) {
        at.y = ground;
        strain.va += at.vy * GIVE * 0.55;
        splash(at.x + dir * half[1], ground + half[1] - 6, [1, 0], 700);
        at.vy = 0;
        rub = at.vx ** 2 / (2 * Math.max(10, Math.min(room * 0.22, ahead() * 0.8)));
        enter('skid');
      }
    },
    skid(dt) {
      const speed = Math.abs(at.vx);
      at.y = ground;
      at.vx -= Math.sign(at.vx) * Math.min(speed, rub * dt);
      at.x += at.vx * dt;
      sides();
      tilt.goal = dir * 88;
      // His back keeps coming while his front is held by the floor.
      strain.hold = -0.2 * clamp(speed / 300);
      face = speed > 60 ? 'squeeze' : null;
      travelled += speed * dt;
      if (travelled > 26) {
        travelled = 0;
        const front = at.x + Math.sign(at.vx) * half[1] * 0.8;
        vapour(
          front,
          ground + half[1] - 6,
          0.1 + random() * 0.1,
          at.vx * 0.5,
          -50 * random(),
          0.45
        );
      }
      if (speed < 4) {
        at.vx = 0;
        strain.hold = 0;
        if (clock > 0.22) enter('rise');
      } else clock = 0;
    },
    rise() {
      at.y = ground;
      // Gathers himself first, then pushes up.
      strain.hold = clock < 0.16 ? 0.16 : 0;
      tilt.goal = clock < 0.16 ? dir * 92 : 0;
      Object.assign(tilt, { stiff: 75, damp: 13 });
      face = clock < 0.45 ? 'hold' : 'happy';
      if (clock > 0.5 && still()) finish('lookAround');
    },

    umbrella(dt) {
      air(dt);
      sides();
      tilt.goal = leanInto() * 0.6;
      face = at.vy > -120 ? 'gasp' : null;
      if (at.y >= ground) enter('plain');
      else if (at.vy > 230) {
        canopy.goal = 1;
        canopy.fall = clamp((ground - at.y) / 2.4, 150, TERMINAL);
        canopy.swing = radians(tilt.angle);
        canopy.rate = clamp(at.vx * 0.005, -1.5, 1.5) + dir * 1.9;
        strain.va -= 5;
        enter('float');
      }
    },
    float(dt) {
      const caught = clamp(canopy.open);
      const hold = (GRAVITY / canopy.fall ** 2) * caught ** 2;
      at.vy += (GRAVITY - hold * at.vy * Math.abs(at.vy)) * dt;
      at.vx += (Math.sin(canopy.swing) * 640 - at.vx * 1.3) * dt;
      at.x += at.vx * dt;
      at.y += at.vy * dt;
      sides();
      canopy.rate += (-20 * Math.sin(canopy.swing) - 0.75 * canopy.rate) * dt;
      canopy.swing += canopy.rate * dt;
      tilt.angle = (canopy.swing * 180) / Math.PI;
      tilt.spin = (canopy.rate * 180) / Math.PI;
      tilt.goal = null;
      strain.hold = -0.07 * caught;
      face = clock < 0.35 ? 'gasp' : 'happy';
      if (at.y >= ground) {
        at.y = ground;
        strain.va += at.vy * GIVE;
        strain.hold = 0;
        at.vy = 0;
        canopy.goal = 0;
        late.footSpeed = 190; // One foot is down before the other.
        enter('fold');
      }
    },
    fold(dt) {
      floor(dt);
      sides();
      tilt.goal = 0;
      face = 'happy';
      if (still() && canopy.open < 0.03) finish();
    },

    splat(dt) {
      air(dt);
      tilt.goal = leanInto();
      const gap = dir > 0 ? rightWall - at.x : at.x - leftWall;
      face = gap < Math.abs(at.vx) * 0.09 ? 'squeeze' : 'gasp';
      const speed = Math.abs(at.vx);
      if (at.x <= leftWall || at.x >= rightWall) {
        wall.side = at.x <= leftWall ? -1 : 1;
        wall.press = clamp(speed / 2200, 0.35, 1);
        wall.stick = 0.1 + 0.2 * wall.press;
        at.x = clamp(at.x, leftWall, rightWall);
        strain.va -= speed * GIVE * 1.15;
        splash(at.x + wall.side * half[0], at.y, [0, 1], speed * 1.3);
        at.vx = 0;
        at.vy = clamp(at.vy * 0.12, -60, 60);
        enter('stuck');
      } else if (at.y >= ground) enter('plain');
    },
    stuck(dt) {
      wall.grip = 1;
      const letting = Math.max(0, clock - wall.stick);
      // The hold weakens as he slides, so he starts slowly and ends quickly.
      at.vy += (25 + 1500 * letting ** 1.3 - at.vy) * 16 * dt;
      travelled += at.vy * dt;
      if (travelled > 30) {
        travelled = 0;
        vapour(
          at.x + wall.side * half[0] * 0.5,
          at.y - half[1] * 1.1,
          0.07 + random() * 0.06,
          0,
          20
        );
      }
      at.y += at.vy * dt;
      strain.hold = -(0.26 + 0.2 * wall.press) - 0.2 * smooth(letting / 0.5);
      tilt.goal = -wall.side * 7 * smooth(letting / 0.6);
      face = 'squeeze';
      if (letting > 0.6 || at.y >= ground - 4) {
        strain.hold = 0;
        at.vx = -wall.side * 170;
        tilt.spin -= wall.side * 160;
        enter('unstuck');
      }
    },
    unstuck(dt) {
      wall.grip = Math.max(0, wall.grip - dt * 7);
      air(dt);
      at.x = clamp(at.x, leftWall, rightWall);
      const down = floor(dt, { bounce: 0.3 });
      tilt.goal = 0;
      face = rebound ? 'squeeze' : null;
      if (down && still() && !wall.grip) finish('shakeHead');
    },

    burst(dt) {
      air(dt);
      sides();
      tilt.goal = leanInto();
      face = at.vy > 700 && ground - at.y < at.vy * 0.09 ? 'squeeze' : null;
      if (at.y < ground) return;
      const speed = at.vy;
      at.y = ground;
      at.vy = 0;
      strain.va += speed * GIVE * 1.2;
      hardest = speed;
      splash(at.x, ground + half[1] - 5, [1, 0], speed);
      enter('flatten');
    },
    flatten(dt) {
      at.x = clamp(at.x + at.vx * 0.5 * dt, leftWall, rightWall);
      tilt.goal = 0;
      face = 'squeeze';
      if (clock < 0.075) return;
      const force = clamp(hardest, 900, 2000);
      pieces = PIECES.map((share, i) => {
        const side = i ? (i % 2 ? 1 : -1) : 0.15;
        return {
          radius: half[1] * share * 0.94,
          x: at.x + side * half[1] * (0.25 + 0.1 * i),
          y: ground + half[1] - half[1] * share - 4 * i,
          vx: at.vx * 0.5 + side * force * (0.08 + random() * 0.13),
          vy: i ? -force * (0.2 + random() * 0.24) : -force * 0.1,
          turn: random() * 6,
        };
      });
      form = 'pieces';
      swell.size = 0.6;
      enter('scatter');
    },
    scatter(dt) {
      const [heart, ...others] = pieces;
      const pull = Math.max(0, clock - 0.3);
      pieces.forEach((piece) => {
        const rest = ground + half[1] - piece.radius * 0.82;
        piece.vy += GRAVITY * dt;
        piece.y += piece.vy * dt;
        if (piece.y >= rest) {
          piece.y = rest;
          piece.vy = piece.vy > 150 ? -piece.vy * 0.4 : 0;
          // Rolling slows him. Drawn back together, he hardly rubs at all.
          piece.vx -=
            Math.sign(piece.vx) * Math.min(Math.abs(piece.vx), 520 * dt * (pull ? 0.2 : 1));
        }
        piece.x += piece.vx * dt;
        const [low, high] = [piece.radius, area.right + wide - piece.radius];
        if (piece.x < low || piece.x > high) piece.vx *= -0.5;
        piece.x = clamp(piece.x, low, high);
        piece.turn += (piece.vx / piece.radius) * dt;
      });
      if (pull) {
        heart.vx *= Math.exp(-8 * dt);
        others.forEach((piece) => {
          const gap = heart.x - piece.x;
          piece.vx += Math.sign(gap) * (700 + pull * 9000) * dt;
          piece.vx *= Math.exp(-2.2 * dt);
          if (Math.abs(gap) > heart.radius * 0.55) return;
          // They melt into one, which keeps the size of both.
          const size = Math.hypot(heart.radius, piece.radius);
          piece.gone = true;
          heart.vx += piece.vx * 0.12;
          swell.speed += 1.2;
          heart.y -= size - heart.radius;
          heart.radius = size;
          form = 'forming';
        });
        pieces = pieces.filter((piece) => !piece.gone);
      }
      at.x = clamp(heart.x, leftWall, rightWall);
      at.y = ground;
      at.vx = 0;
      strain.hold = 0;
      swell.goal = 0.5 + 0.38 * clamp(heart.radius / half[1]);
      glance = form === 'forming' ? Math.sin(clock * 7) * 3.4 : 0;
      face = null;
      if (pieces.length === 1 && clock > 0.7) {
        form = 'whole';
        swell.goal = 1;
        swell.speed += 1.5;
        strain.va -= 3;
        late.wingSpeed = 900;
        enter('whole');
      }
    },
    whole() {
      pieces = [];
      at.y = ground;
      glance = 0;
      tilt.goal = 0;
      face = clock < 0.35 ? 'gasp' : 'happy';
      if (clock > 0.5 && still() && Math.abs(swell.size - 1) < 0.01 && Math.abs(swell.speed) < 0.1)
        finish('lookAround');
    },
  };

  function soften(dt) {
    // Speed draws him out along his path; hits and holds push him the other way.
    const speed = Math.hypot(at.vx, at.vy);
    const drawn = form === 'whole' && !wall.grip ? Math.min(speed / 9500, 0.2) : 0;
    const heading = 2 * Math.atan2(at.vy, at.vx);
    const goalA = drawn * Math.cos(heading) + strain.hold;
    const goalB = drawn * Math.sin(heading);
    [strain.a, strain.va] = spring(strain.a, strain.va, goalA, 430, wall.grip ? 30 : 17, dt);
    [strain.b, strain.vb] = spring(strain.b, strain.vb, goalB, 430, 22, dt);
    if (tilt.goal !== null)
      [tilt.angle, tilt.spin] = spring(tilt.angle, tilt.spin, tilt.goal, tilt.stiff, tilt.damp, dt);
    [canopy.open, canopy.speed] = spring(
      canopy.open,
      canopy.speed,
      canopy.goal,
      canopy.goal ? 330 : 160,
      canopy.goal ? 20 : 25,
      dt
    );
    [swell.size, swell.speed] = spring(swell.size, swell.speed, swell.goal ?? 1, 260, 15, dt);

    // The loose parts feel every change of speed, and catch up late.
    const jolt = (value, i) => clamp((value - before[i]) / dt, -16000, 16000);
    const [pushX, pushY] = [jolt(at.vx, 0), jolt(at.vy, 1)];
    before = [at.vx, at.vy];
    const curlGoal = clamp(-at.vx * 0.022 - pushX * 0.004 - tilt.spin * 0.05, -58, 58);
    [late.curl, late.curlSpeed] = spring(late.curl, late.curlSpeed, curlGoal, 140, 7, dt);
    [late.wings, late.wingSpeed] = spring(late.wings, late.wingSpeed, wingGoal(pushY), 210, 13, dt);
    [late.foot, late.footSpeed] = spring(late.foot, late.footSpeed, 0, 130, 14, dt);
  }

  function wingGoal(pushY) {
    if (phase === 'superhero') return -34 + Math.sin(age * 62) * Math.abs(at.vx) * 0.006;
    if (phase === 'skid') return -20;
    if (phase === 'float') return 78;
    if (phase === 'stuck') return 60;
    if (at.y >= ground) return 0;
    return clamp(18 + at.vy * 0.045 - pushY * 0.002, -30, 85);
  }

  function step(dt) {
    puffs = [];
    clock += dt;
    age += dt;
    act[phase](dt);
    soften(dt);
    if (['plain', 'superhero', 'umbrella', 'splat', 'burst'].includes(phase)) trail(dt);
    return puffs;
  }

  function draw() {
    const size = Math.hypot(strain.a, strain.b);
    const shape = {
      angle: tilt.angle,
      stretch: MOST * Math.tanh(size / MOST),
      axis: Math.atan2(strain.b, strain.a) / 2,
    };
    // Squashed against the floor or a side, he still touches it.
    const near = smooth(1 - (ground - at.y) / 42);
    let x = at.x + (half[0] / 0.86 - extent([1, 0], shape, half)) * wall.side * wall.grip;
    let y = at.y + (half[1] - extent([0, 1], shape, half)) * near;
    // Under the umbrella it is his body that swings, and the handle that stays.
    const reach = tall * 0.75 * clamp(canopy.open) * (phase === 'float' ? 1 : canopy.open);
    x -= Math.sin(radians(tilt.angle)) * reach;
    y += (Math.cos(radians(tilt.angle)) - 1) * reach * (1 - near);
    x = clamp(x, leftWall - half[0] * 0.4, rightWall + half[0] * 0.4);
    return {
      ...shape,
      x: x - wide / 2,
      y: y - tall / 2,
      vx: at.vx,
      vy: at.vy,
      curl: late.curl,
      wings: late.wings,
      foot: late.foot,
      size: form === 'whole' && phase !== 'whole' ? 1 : swell.size,
      open: clamp(canopy.open, 0, 1.25),
      face,
      look: glance,
      form,
      pieces: pieces.map(({ x: px, y: py, radius, turn }) => ({ x: px, y: py, radius, turn })),
      phase,
      done,
      recover,
    };
  }

  let owed = 0;
  return {
    step(dt) {
      owed += dt;
      const made = [];
      while (owed >= STEP && !done) {
        owed -= STEP;
        made.push(...step(STEP));
      }
      return { ...draw(), puffs: made };
    },
  };
}

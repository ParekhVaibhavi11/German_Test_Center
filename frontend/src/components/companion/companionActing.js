// How Drizzle acts out a trick. A trick is a list of poses in time, and springs carry him from one
// to the next: so he overshoots, wobbles and settles like something soft, and his curl trails
// behind. Pure: no DOM and no clock of its own.
import { spring } from './companionMotion.js';

// What each part returns to, and how it gets there: [rest, stiffness, damping].
//   stretch  taller (+) or flatter (-), keeping his volume     size   bigger or smaller
//   lean     degrees, to the right (+)                          shift  sideways over his feet
//   left/right wing in degrees, left/right foot lifted off the floor
//   look     where his eyes turn, to the right (+)
const PARTS = {
  stretch: [0, 420, 15],
  size: [1, 190, 11],
  lean: [0, 230, 13],
  shift: [0, 260, 17],
  leftWing: [0, 380, 15],
  rightWing: [0, 380, 15],
  leftFoot: [0, 700, 32],
  rightFoot: [0, 700, 32],
  look: [0, 320, 26],
};
const wings = (degrees) => ({ leftWing: degrees, rightWing: degrees });

// Steps from foot to foot, with a dip on every beat.
function dance(beats) {
  const poses = [{ at: 0, stretch: -0.16, face: 'happy' }];
  for (let i = 0; i < beats; i += 1) {
    const side = i % 2 ? -1 : 1;
    const at = 140 + i * 300;
    poses.push(
      {
        at,
        lean: side * 13,
        shift: side * 5,
        stretch: 0.12,
        leftFoot: side > 0 ? 8 : 0,
        rightFoot: side > 0 ? 0 : 8,
        leftWing: side > 0 ? 62 : 4,
        rightWing: side > 0 ? 4 : 62,
      },
      { at: at + 150, stretch: -0.13, leftFoot: 0, rightFoot: 0 }
    );
  }
  const end = 140 + beats * 300;
  poses.push(
    { at: end, lean: 0, shift: 0, stretch: 0, ...wings(40) },
    { at: end + 260, rest: true }
  );
  return poses;
}

// Two fits of giggles with a breath between them, the second one weaker.
function giggle() {
  const poses = [{ at: 0, stretch: 0.1, lean: 3, ...wings(-12), face: 'happy' }];
  const fit = (from, shakes, strength, lean) => {
    for (let i = 0; i < shakes; i += 1) {
      const side = i % 2 ? -1 : 1;
      poses.push({
        at: from + i * 78,
        stretch: side * strength,
        lean: lean + side * 2.5,
        ...wings(side * 12),
        leftFoot: side > 0 ? 4 : 0,
        rightFoot: side > 0 ? 0 : 4,
      });
    }
  };
  fit(120, 9, -0.15, 7);
  poses.push({ at: 830, stretch: 0.17, lean: -3, leftFoot: 0, rightFoot: 0, ...wings(20) });
  fit(1060, 6, -0.1, -7);
  poses.push({ at: 1540, rest: true });
  return poses;
}

// Holding his breath makes him tremble.
const tremble = (from, until) =>
  Array.from({ length: Math.floor((until - from) / 55) }, (_, i) => ({
    at: from + i * 55,
    lean: i % 2 ? 2.4 : -2.4,
  }));

// `cue` asks the caller for something outside his body: a jump, a sneeze, a puff of breath.
const SCRIPTS = {
  wave: [
    { at: 0, stretch: -0.32, ...wings(-22) },
    { at: 170, stretch: 0.3, leftWing: 25, rightWing: 80, face: 'happy', cue: 'jump' },
    { at: 340, stretch: 0.04 },
    { at: 610, stretch: -0.14, leftWing: 10 },
    { at: 740, stretch: 0.03, lean: -7, rightWing: 105 },
    { at: 880, rightWing: 40, lean: -4 },
    { at: 1020, rightWing: 105, lean: -7 },
    { at: 1160, rightWing: 40, lean: -4 },
    { at: 1300, rightWing: 100, lean: -6 },
    { at: 1460, rest: true },
  ],
  spin: [
    { at: 0, stretch: -0.24, lean: -5, ...wings(-18) },
    { at: 120, stretch: -0.42, lean: -10, ...wings(-30) },
    { at: 250, stretch: 0.36, lean: 0, ...wings(70), face: 'gasp', cue: 'jump' },
    { at: 400, stretch: -0.06, ...wings(-15) },
    { at: 800, stretch: 0.14, ...wings(60) },
    { at: 880, stretch: -0.26, ...wings(45), face: 'squeeze' },
    { at: 1060, stretch: 0.05, lean: 11, face: null },
    { at: 1230, lean: -8 },
    { at: 1400, lean: 4, ...wings(10), face: 'happy' },
    { at: 1580, rest: true },
  ],
  dance: dance(7),
  celebrate: dance(27),
  giggle: giggle(),
  // Ah... aah... a held breath, and out.
  sneeze: [
    { at: 0, stretch: 0.09, lean: 4, face: 'gasp' },
    { at: 210, stretch: 0.02, lean: 2 },
    { at: 420, stretch: 0.17, lean: 8, ...wings(20) },
    { at: 620, stretch: 0.1, lean: 6 },
    { at: 820, stretch: 0.33, lean: 14, shift: 3, ...wings(45), face: 'squeeze' },
    { at: 1120, stretch: -0.36, lean: -27, shift: -4, ...wings(-28), cue: 'sneeze' },
    { at: 1270, stretch: 0.1, lean: 9, shift: 4, leftFoot: 5, rightFoot: 2 },
    { at: 1400, stretch: 0, lean: 0, shift: 0, leftFoot: 0, rightFoot: 0, ...wings(0) },
    { at: 1480, face: 'gasp' },
    { at: 1850, rest: true },
  ],
  // Three gulps of air, a wobbly hold, and it all comes out.
  puffup: [
    { at: 0, stretch: -0.12, face: 'gasp' },
    { at: 160, size: 1.13, stretch: 0.08, face: 'hold' },
    { at: 420, size: 1.25, stretch: -0.04, ...wings(12) },
    { at: 680, size: 1.42, stretch: 0.02, ...wings(34), leftFoot: 3, rightFoot: 3 },
    ...tremble(860, 1340),
    { at: 1360, size: 0.8, stretch: 0.24, lean: 0, ...wings(-22), face: 'gasp', cue: 'breathe' },
    { at: 1400, leftFoot: 0, rightFoot: 0 },
    { at: 1600, size: 0.97, stretch: -0.1 },
    { at: 1800, rest: true },
  ],
  // Flops, spreads out, gathers himself and springs up.
  pillow: [
    { at: 0, stretch: 0.2, ...wings(35), face: 'gasp' },
    { at: 190, stretch: -0.56, ...wings(-15), face: 'squeeze' },
    { at: 640, stretch: -0.5, lean: 3 },
    { at: 780, stretch: -0.64, lean: 0 },
    { at: 930, stretch: 0.46, ...wings(70), face: 'gasp', leftFoot: 4, rightFoot: 4 },
    { at: 1060, leftFoot: 0, rightFoot: 0 },
    { at: 1110, stretch: -0.14, ...wings(15), face: 'happy' },
    { at: 1280, stretch: 0 },
    { at: 1700, rest: true },
  ],
  // His goodbye: a wave with both feet on the floor, then a deep crouch and off he goes.
  bye: [
    { at: 0, face: 'happy', leftWing: 15, rightWing: 90 },
    { at: 150, lean: -7, rightWing: 108 },
    { at: 280, lean: -3, rightWing: 42 },
    { at: 410, lean: -7, rightWing: 108 },
    { at: 540, lean: -3, rightWing: 42 },
    { at: 670, lean: -6, rightWing: 104 },
    { at: 800, rest: true },
  ],
  rush: [
    { at: 0, stretch: -0.4, ...wings(-28), face: 'happy' },
    { at: 250, stretch: 0.3, ...wings(75), cue: 'launch' },
    { at: 700, rest: true },
  ],
  // Getting over a throw.
  shakeHead: [
    { at: 0, stretch: -0.1, face: 'hold' },
    { at: 160, lean: 13, shift: 2 },
    { at: 260, lean: -13, shift: -2 },
    { at: 360, lean: 11, shift: 2 },
    { at: 460, lean: -8, shift: -1 },
    { at: 570, lean: 0, shift: 0, stretch: 0.08, face: null },
    { at: 900, rest: true },
  ],
  lookAround: [
    { at: 0, look: -4.5, lean: -3 },
    { at: 420, look: 4.5, lean: 3 },
    { at: 840, look: 0, lean: 0, stretch: 0.07, face: 'happy', ...wings(24) },
    { at: 1300, rest: true },
  ],
  // Grumpy: a stamp of the foot, then cheering up.
  huff: [
    { at: 0, stretch: 0.14, lean: 4, rightFoot: 10 },
    { at: 190, stretch: -0.2, lean: -3, rightFoot: 0, ...wings(-15) },
    { at: 420, rest: true },
  ],
  cheer: [
    { at: 0, stretch: -0.2, face: 'happy' },
    { at: 150, stretch: 0.24, ...wings(75) },
    { at: 330, stretch: -0.1 },
    { at: 480, stretch: 0.06 },
    { at: 900, rest: true },
  ],
};

export const TAP_TRICKS = ['wave', 'spin', 'dance', 'giggle', 'sneeze', 'puffup', 'pillow'];
export const lengthOf = (name) => SCRIPTS[name][SCRIPTS[name].length - 1].at;

const resting = () =>
  Object.fromEntries(Object.entries(PARTS).map(([part, [rest]]) => [part, rest]));

// He gives easily at first and then resists, so a hard squash never hides his face.
const soften = (stretch) => {
  const limit = stretch < 0 ? 0.46 : 0.4;
  return limit * Math.tanh(stretch / limit);
};

export function createActor() {
  const pose = { ...resting(), curl: 0 };
  const speeds = Object.fromEntries(Object.keys(pose).map((part) => [part, 0]));
  let target = resting();
  let script = [];
  let next = 0;
  let startedAt = 0;
  let face = null;

  function end() {
    target = resting();
    script = [];
    next = 0;
    face = null;
  }

  function play(name, now) {
    end();
    script = SCRIPTS[name];
    startedAt = now;
  }

  function move(part, goal, stiffness, damping, dt) {
    [pose[part], speeds[part]] = spring(pose[part], speeds[part], goal, stiffness, damping, dt);
  }

  // One frame. `busy` says whether another is needed.
  function step(now, dt) {
    const cues = [];
    while (next < script.length && now - startedAt >= script[next].at) {
      const { at, rest, cue, face: look, ...parts } = script[next];
      next += 1;
      if (rest) {
        end();
      } else {
        Object.assign(target, parts);
        if (look !== undefined) face = look;
        if (cue) cues.push(cue);
      }
    }
    // Two half steps keep the stiff springs steady when frames are slow.
    for (let half = 0; half < 2; half += 1) {
      Object.entries(PARTS).forEach(([part, [, stiffness, damping]]) =>
        move(part, target[part], stiffness, damping, dt / 2)
      );
      // Nothing moves the curl on purpose: it is dragged along, late.
      const drag = -speeds.lean * 0.13 - speeds.shift * 0.12 + speeds.stretch * 5;
      move('curl', Math.max(-50, Math.min(50, drag)), 150, 7, dt / 2);
    }
    const busy =
      script.length > 0 ||
      Object.keys(pose).some((part) => {
        const small = part === 'size' || part === 'stretch' ? 0.003 : 0.12;
        const goal = target[part] ?? 0;
        return Math.abs(pose[part] - goal) > small || Math.abs(speeds[part]) > small * 12;
      });
    if (!busy) {
      Object.assign(pose, resting(), { curl: 0 });
      Object.keys(speeds).forEach((part) => {
        speeds[part] = 0;
      });
    }
    return { pose: { ...pose, stretch: soften(pose.stretch) }, face, cues, busy };
  }

  return { play, end, step };
}

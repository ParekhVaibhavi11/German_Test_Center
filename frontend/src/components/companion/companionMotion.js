// How Drizzle moves. Pure functions only: no DOM and no clock, so they can be tested directly.
// Positions are the top-left corner of his box in pixels, speeds are pixels per second and
// angles are degrees.

const GRAVITY = 2600;
const FLUTTER_SPEED = 340;
const THROW_SPEED = 520;
const MAX_SPEED = 2600;
const VELOCITY_WINDOW = 80;
const SHAKE_WINDOW = 900;
const SHAKE_TURNS = 4;
const SHAKE_TRAVEL = 22;

export const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max);
// Slow to start and slow to finish, from 0 to 1.
export const smooth = (value) => clamp(value) ** 2 * (3 - 2 * clamp(value));

export function limits({ width, height, boxWidth, boxHeight, bottomGap = 0 }) {
  return {
    right: Math.max(0, width - boxWidth),
    floor: Math.max(0, height - boxHeight - bottomGap),
  };
}

export function keepInside(body, { right, floor }) {
  return { ...body, x: clamp(body.x, 0, right), y: clamp(body.y, 0, floor) };
}

// Pointer speed over the last few samples, so one jittery event does not decide a throw.
export function pointerVelocity(samples, now) {
  const recent = samples.filter((sample) => now - sample.t <= VELOCITY_WINDOW);
  if (recent.length < 2) return { vx: 0, vy: 0 };
  const first = recent[0];
  const last = recent[recent.length - 1];
  const seconds = Math.max((last.t - first.t) / 1000, 0.008);
  return {
    vx: clamp((last.x - first.x) / seconds, -MAX_SPEED, MAX_SPEED),
    vy: clamp((last.y - first.y) / seconds, -MAX_SPEED, MAX_SPEED),
  };
}

// Moving the pointer this far, in pixels, makes it a drag instead of a tap.
export const DRAG_FROM = 6;

export function releaseKind({ travelled, heldMs, vx, vy }) {
  if (travelled < DRAG_FROM && heldMs < 350) return 'tap';
  return Math.hypot(vx, vy) > THROW_SPEED ? 'throw' : 'drop';
}

// Counts quick changes of direction on either axis. Small jitters do not count as a turn.
export function createShakeDetector() {
  const axes = [
    { from: null, direction: 0, turns: [] },
    { from: null, direction: 0, turns: [] },
  ];
  return function feed(x, y, t) {
    let shaken = false;
    [x, y].forEach((value, index) => {
      const axis = axes[index];
      if (axis.from === null) axis.from = value;
      const direction = Math.sign(value - axis.from);
      if (direction === axis.direction) {
        axis.from = value; // Still going the same way: remember the furthest point.
      } else if (Math.abs(value - axis.from) >= SHAKE_TRAVEL) {
        if (axis.direction) axis.turns.push(t);
        axis.direction = direction;
        axis.from = value;
      }
      axis.turns = axis.turns.filter((turn) => t - turn <= SHAKE_WINDOW);
      if (axis.turns.length >= SHAKE_TURNS) {
        axis.turns = [];
        shaken = true;
      }
    });
    return shaken;
  };
}

// A damped spring, used for the swing and for the squash on landing.
export function spring(value, speed, target, stiffness, damping, dt) {
  const nextSpeed = speed + ((target - value) * stiffness - speed * damping) * dt;
  return [value + nextSpeed * dt, nextSpeed];
}

// He hangs from the pointer, so his body trails behind the way he is carried.
export const swingTarget = (vx) => clamp(vx * 0.035, -48, 48);

// Moves the point he turns around without moving him on screen.
export function repivot(body, from, to) {
  const angle = (body.angle * Math.PI) / 180;
  const shift = ([px, py]) => [
    px - (px * Math.cos(angle) - py * Math.sin(angle)),
    py - (px * Math.sin(angle) + py * Math.cos(angle)),
  ];
  const [ax, ay] = shift(from);
  const [bx, by] = shift(to);
  return { ...body, x: body.x + ax - bx, y: body.y + ay - by };
}

// One step of falling. `impact` is the landing speed when he touches the floor, otherwise 0.
export function fall(body, { right, floor }, dt, flutter = false) {
  let { x, y, vx, vy } = body;
  let impact = 0;
  vy += GRAVITY * (flutter ? 0.35 : 1) * dt;
  if (flutter) vy = Math.min(vy, FLUTTER_SPEED);
  vx *= Math.exp(-(flutter ? 3 : 0.5) * dt);
  x += vx * dt;
  y += vy * dt;
  if (x < 0 || x > right) {
    x = clamp(x, 0, right);
    vx *= -0.6;
  }
  if (y < 0) {
    y = 0;
    vy = Math.abs(vy) * 0.4;
  }
  if (y >= floor) {
    y = floor;
    impact = vy;
    if (vy > 300 && !flutter) {
      vy *= -0.42;
      vx *= 0.7;
    } else {
      vy = 0;
      vx *= Math.exp(-9 * dt);
      if (Math.abs(vx) < 14) vx = 0;
    }
  }
  const resting = y === floor && vx === 0 && vy === 0;
  return { body: { ...body, x, y, vx, vy }, impact, resting };
}

// Drawing shared by Drizzle on the page and by his goodbye.
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const PUFF_ART =
  '<svg viewBox="0 0 34 24" focusable="false">' +
  '<path class="is-cloud" d="M8 22C2 22 0 15 5 12 3 7 9 3 13 6 16 0 25 1 26 8 32 8 34 16 30 19 28 21 26 22 24 22Z"/>' +
  '<path class="is-shade" d="M8 21C5 21 3 19 3 17 9 20 24 20 31 16 30 20 26 21 24 21Z"/></svg>';

// A puff of cloud that stays where it was made. companion.css makes it grow, drift and fade.
export function createPuff(x, y, size, driftX = 0, driftY = -6) {
  const cloud = document.createElement('div');
  cloud.className = 'companion-puff';
  cloud.innerHTML = PUFF_ART;
  cloud.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;--drift-x:${driftX}px;--drift-y:${driftY}px`;
  return cloud;
}

// Puts one frame of acting on him.
export function paintPose(root, { pose, face }) {
  const tall = 1 + pose.stretch;
  const values = {
    '--act-lean': `${pose.lean}deg`,
    '--act-shift': `${pose.shift}px`,
    '--act-wide': pose.size * tall ** -0.7,
    '--act-tall': pose.size * tall,
    '--curl': `${pose.curl}deg`,
    '--left-wing': `${pose.leftWing}deg`,
    '--right-wing': `${pose.rightWing}deg`,
    '--left-foot': pose.leftFoot,
    '--right-foot': pose.rightFoot,
    '--act-look': `${pose.look}px`,
  };
  Object.entries(values).forEach(([name, value]) => root.style.setProperty(name, value));
  if (face) root.dataset.face = face;
  else delete root.dataset.face;
}

const CORNER = 26;
const PUFF = 40;

// A cloud around a box of this size: puffs along each side, uneven so it does not look stamped.
export function cloudPath(width, height) {
  const puff = (dx, dy) => {
    const radius = Math.hypot(dx, dy) * 0.56;
    return `a${radius} ${radius} 0 0 1 ${dx} ${dy}`;
  };
  const side = (length, x, y) => {
    const count = Math.max(1, Math.round(length / PUFF));
    const sizes = Array.from({ length: count }, (_, i) => (i % 2 ? 0.8 : 1.15));
    const total = sizes.reduce((sum, size) => sum + size, 0);
    return sizes.map((size) => puff((x * length * size) / total, (y * length * size) / total));
  };
  const across = width - 2 * CORNER;
  const down = height - 2 * CORNER;
  return [
    `M${CORNER} 0`,
    ...side(across, 1, 0),
    puff(CORNER, CORNER),
    ...side(down, 0, 1),
    puff(-CORNER, CORNER),
    ...side(across, -1, 0),
    puff(-CORNER, -CORNER),
    ...side(down, 0, -1),
    puff(CORNER, -CORNER),
    'Z',
  ].join('');
}

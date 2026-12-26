// Real-looking cloud: soft, uneven and lit from above. Used for his goodbye, for the vapour he
// leaves in the air, and for the pieces he breaks into.
import { clamp, smooth } from './companionMotion.js';

// Smooth noise in several sizes at once, the way cloud is made of billows on billows.
function createNoise() {
  const grid = Float32Array.from({ length: 4096 }, () => Math.random());
  const at = (x, y) => grid[(y & 63) * 64 + (x & 63)];
  const single = (x, y) => {
    const [left, top] = [Math.floor(x), Math.floor(y)];
    const across = (x - left) ** 2 * (3 - 2 * (x - left));
    const down = (y - top) ** 2 * (3 - 2 * (y - top));
    const upper = at(left, top) * (1 - across) + at(left + 1, top) * across;
    const lower = at(left, top + 1) * (1 - across) + at(left + 1, top + 1) * across;
    return upper * (1 - down) + lower * down;
  };
  return (x, y) =>
    single(x, y) * 0.5 +
    single(x * 2.1 + 9, y * 2.1) * 0.27 +
    single(x * 4.3, y * 4.3 + 5) * 0.15 +
    single(x * 8.7 + 3, y * 8.7) * 0.08;
}

const TUFT = 176;

// A tuft of cloud, lit from above: each point is bright where there is less cloud between it and
// the light, and dark on its underside. Colours are [red, green, blue].
// `billow` is the size of its billows, and `depth` how strongly the light brings them out.
export function drawTuft({ light, mist, shade }, { billow = 34, depth = 1.5 } = {}) {
  const noise = createNoise();
  const thick = new Float32Array(TUFT * TUFT);
  for (let y = 0; y < TUFT; y += 1) {
    for (let x = 0; x < TUFT; x += 1) {
      const out = Math.hypot(x / TUFT - 0.5, (y / TUFT - 0.5) * 1.15) * 2;
      thick[y * TUFT + x] = noise(x / billow, y / billow) * 1.25 + 0.18 - out ** 2 * 0.95;
    }
  }
  const tuft = document.createElement('canvas');
  tuft.width = TUFT;
  tuft.height = TUFT;
  const pen = tuft.getContext('2d');
  const image = pen.createImageData(TUFT, TUFT);
  thick.forEach((amount, i) => {
    const y = Math.floor(i / TUFT);
    const above = y > 11 ? thick[i - 11 * TUFT - 4] : 0;
    const lit = clamp(0.52 + (amount - above) * depth - (y / TUFT - 0.5) * 0.5);
    const [from, to, share] = lit < 0.5 ? [shade, mist, lit * 2] : [mist, light, lit * 2 - 1];
    for (let part = 0; part < 3; part += 1)
      image.data[i * 4 + part] = from[part] + (to[part] - from[part]) * share;
    image.data[i * 4 + 3] = 255 * smooth(amount / 0.55) * 0.95;
  });
  pen.putImageData(image, 0, 0);
  return tuft;
}

// Any CSS colour as [red, green, blue].
export function readColour(colour) {
  const dot = document.createElement('canvas');
  const pen = dot.getContext('2d');
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
}

const KINDS = 3;
const MOST = 90;
// Small clouds are seen from closer by, so theirs are fewer, larger and softer.
const SMALL = { billow: 62, depth: 1.05 };
const FILLED = 0.74; // How much of the texture's width the cloud in it takes up.

// Vapour over the whole page, on a canvas that is only there while there is something to see.
// `colours` gives his present ones, because he can turn into a storm cloud.
export function createVapour(host, colours) {
  const textures = new Map();
  let puffs = [];
  let pieces = [];
  let canvas = null;
  let pen = null;
  let frame = 0;
  let last = 0;

  // Making the textures takes some milliseconds, so it is done before he flies.
  function prepare() {
    const names = colours();
    const key = Object.values(names).join();
    if (!textures.has(key)) {
      const parts = Object.entries(names).map(([name, colour]) => [name, readColour(colour)]);
      const read = Object.fromEntries(parts);
      textures.set(
        key,
        Array.from({ length: KINDS }, () => drawTuft(read, SMALL))
      );
    }
    return textures.get(key);
  }

  function fit() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const [width, height] = [window.innerWidth * scale, window.innerHeight * scale].map(Math.round);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  function stamp(texture, x, y, radius, turn, alpha) {
    const size = (radius * 2) / FILLED;
    pen.save();
    pen.globalAlpha = alpha;
    pen.translate(x, y);
    pen.rotate(turn);
    pen.drawImage(texture, -size / 2, -size / 2, size, size);
    pen.restore();
  }

  function draw(now) {
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    fit();
    puffs = puffs.filter((puff) => {
      puff.age += dt;
      const slowed = Math.exp(-3.4 * dt);
      puff.vx *= slowed;
      puff.vy = puff.vy * slowed - 14 * dt; // Warm air, rising a little.
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      const share = puff.age / puff.life;
      if (share >= 1) return false;
      const alpha = smooth(share * 9 + 0.3) * (1 - smooth(share)) * puff.thick;
      const radius = puff.radius * (1 + puff.grow * Math.sqrt(share));
      stamp(puff.texture, puff.x, puff.y, radius, puff.turn + puff.rate * puff.age, alpha);
      return true;
    });
    // Lit from above however they roll: the light stays still while the billows turn under it.
    const kinds = pieces.length ? prepare() : [];
    pieces.forEach(({ x, y, radius, turn }, i) => {
      stamp(kinds[i % KINDS], x, y, radius * 1.04, 0, 1);
      stamp(kinds[(i + 1) % KINDS], x, y, radius * 0.96, turn, 0.4);
      stamp(kinds[(i + 2) % KINDS], x, y - radius * 0.12, radius * 0.9, 0, 0.55);
    });
    if (puffs.length || pieces.length) {
      frame = requestAnimationFrame(draw);
    } else {
      stop();
    }
  }

  function start() {
    if (frame) return;
    canvas = document.createElement('canvas');
    canvas.className = 'companion-vapour';
    pen = canvas.getContext('2d');
    host.append(canvas);
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    puffs = [];
    pieces = [];
    canvas?.remove();
    canvas = null;
  }

  function add({ x, y, radius, vx = 0, vy = 0, life = 0.6, grow = 0.9, thick = 0.62 }) {
    const kinds = prepare();
    if (puffs.length >= MOST) puffs.shift();
    const texture = kinds[Math.floor(Math.random() * KINDS)];
    const rate = (Math.random() - 0.5) * 1.4;
    const turn = (Math.random() - 0.5) * 0.9;
    puffs.push({ x, y, radius, vx, vy, life, grow, thick, texture, turn, rate, age: 0 });
    start();
  }

  // The clouds he is in now. When the last one has turned back into him, it fades behind him.
  function show(next) {
    if (pieces.length && !next.length) {
      const [{ x, y, radius }] = pieces;
      add({ x, y, radius, life: 0.4, grow: 0.05, thick: 1 });
    }
    pieces = next;
    if (pieces.length) start();
  }

  return { prepare, add, show, stop };
}

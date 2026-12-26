// Drizzle's goodbye on logging out: he hops to the middle, waves, then rushes at the screen until you
// are inside his cloud. The login page is behind it when it parts. This lives outside React, because
// the page underneath is replaced halfway through.
import { createActor } from './companionActing.js';
import { cloudPath, createPuff, paintPose, reducedMotion } from './companionDrawing.js';
import { farewellMessage } from './companionMood.js';
import { clamp, smooth, spring } from './companionMotion.js';
import { drawTuft, readColour } from './companionVapour.js';

export const HOP = 620;
export const CROUCH = HOP + 850;
export const LAUNCH = CROUCH + 250;
export const COVERED = LAUNCH + 560;
const PARTING = 900;
const GIVE_UP = 4000;
const STAGE = 2.2; // How much nearer he looks once he stands in the middle.
const CENTRE = 0.6; // How far down his box the middle of his body is.

// Where he is, as shares of the way to the middle, and how large. `arc` is his height in the hop.
export function flight(t, fullSize) {
  const hop = clamp(t / HOP);
  if (t < CROUCH)
    return { across: hop, arc: 4 * hop * (1 - hop), size: 1 + (STAGE - 1) * smooth(hop) };
  // He draws back first. Then he keeps doubling in size, the way things do as they rush at you.
  const back = STAGE * (1 - 0.2 * smooth((t - CROUCH) / (LAUNCH - CROUCH)));
  const near = clamp((t - LAUNCH) / (COVERED - LAUNCH)) ** 1.15;
  return { across: 1, arc: 0, size: back * (fullSize / back) ** near };
}

// Tufts at different distances that stream past the viewer, with a veil of mist between them.
function createMist(canvas) {
  const style = getComputedStyle(canvas);
  const colour = (name) => readColour(style.getPropertyValue(name).trim());
  const colours = {
    mist: colour('--mist'),
    light: colour('--mist-light'),
    shade: colour('--mist-shade'),
  };
  const tufts = Array.from({ length: 3 }, () => drawTuft(colours));
  const pen = canvas.getContext('2d');
  const place = (tuft, distance) => {
    const angle = Math.random() * Math.PI * 2;
    const out = 0.22 + Math.random() * 0.85;
    return Object.assign(tuft, {
      x: Math.cos(angle) * out,
      y: Math.sin(angle) * out,
      distance,
      turn: (Math.random() - 0.5) * 0.7,
      size: 0.75 + Math.random() * 0.6,
    });
  };
  const flock = Array.from({ length: 36 }, (_, i) =>
    place({ art: tufts[i % tufts.length] }, 0.3 + Math.random() * 2.2)
  );

  // `cover` closes the veil outwards from him; `part` opens it again from the middle.
  return function draw(dt, cover, part) {
    // Mist has no fine detail, so half the pixels look the same and cost a quarter.
    const width = Math.ceil(window.innerWidth / 2);
    const height = Math.ceil(window.innerHeight / 2);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const reach = Math.hypot(width, height) / 2;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.translate(width / 2, height / 2);

    const veil = part ? 1 - smooth(part * 1.3) : smooth((cover - 0.78) / 0.2);
    if (veil > 0) {
      const mist = `rgb(${colours.mist.join(' ')}`;
      const edge = part ? reach * 2.2 * part : 0;
      const glow = pen.createRadialGradient(0, 0, 0, 0, 0, edge + 1);
      glow.addColorStop(0, part ? `${mist} / 0%)` : `${mist})`);
      glow.addColorStop(0.4, part ? `${mist} / 12%)` : `${mist})`);
      glow.addColorStop(1, `${mist})`);
      pen.globalAlpha = veil;
      pen.fillStyle = glow;
      pen.fillRect(-width, -height, width * 2, height * 2);
    }

    flock.forEach((tuft) => {
      tuft.distance -= dt * (part ? 1.5 + part * 2.2 : 0.6 + cover * 2.4);
      if (tuft.distance < 0.12 && !part) place(tuft, 1.8 + Math.random() * 0.7);
      if (tuft.distance < 0.12) return;
      const near = 1 / tuft.distance;
      const size = reach * tuft.size * near;
      // Out of the haze as it comes, and gone before it touches the eye.
      const seen = smooth((2.5 - tuft.distance) / 0.9) * smooth((tuft.distance - 0.12) / 0.3);
      pen.save();
      pen.globalAlpha = seen * (part ? clamp(2.2 - part * 2.2) : smooth((cover - 0.7) / 0.22));
      pen.translate(tuft.x * reach * near, tuft.y * reach * near);
      pen.rotate(tuft.turn);
      pen.drawImage(tuft.art, -size / 2, -size / 2, size, size);
      pen.restore();
    });
  };
}

function createLayer(original) {
  const layer = document.createElement('div');
  layer.className = 'companion-farewell';
  layer.innerHTML =
    '<div class="companion-farewell-dim"></div><div class="companion-farewell-shadow"></div>' +
    '<div role="status"></div><canvas aria-hidden="true"></canvas>';
  // His double wears whatever he is wearing, and starts in the pose he was in.
  const double = original.cloneNode(true);
  ['dizzy', 'grumpy', 'mood', 'trick', 'face'].forEach((name) => delete double.dataset[name]);
  layer.append(double);
  const [dim, shadow, status, canvas] = layer.children;
  return { layer, dim, shadow, status, canvas, double };
}

function speak(status, words, top) {
  const bubble = document.createElement('div');
  bubble.className = 'companion-bubble';
  bubble.innerHTML =
    '<svg class="companion-bubble-cloud" aria-hidden="true"><path/></svg>' +
    '<span class="companion-bubble-puffs" aria-hidden="true"></span>' +
    '<p class="companion-bubble-title"></p>';
  bubble.querySelector('p').textContent = words;
  status.append(bubble);
  const { offsetWidth, offsetHeight, style } = bubble;
  bubble.querySelector('path').setAttribute('d', cloudPath(offsetWidth, offsetHeight));
  style.left = `${(window.innerWidth - offsetWidth) / 2}px`;
  style.top = `${Math.max(20, top - offsetHeight - 34)}px`;
  style.setProperty('--tail', `${offsetWidth / 2}px`);
  return bubble;
}

// Calls `onCovered` exactly once, when the page underneath may be replaced. Without him on the page,
// or for people who prefer less motion, that is straight away.
export function sayFarewell({ name, onCovered }) {
  const original = document.querySelector('#root .companion');
  if (!original || reducedMotion()) {
    onCovered();
    return;
  }
  const from = original.getBoundingClientRect();
  const { layer, dim, shadow, status, canvas, double } = createLayer(original);
  document.body.append(layer);
  document.documentElement.classList.add('companion-leaving');
  const [boxWidth, boxHeight] = [double.offsetWidth, double.offsetHeight];
  const startX = from.left + from.width / 2;
  const startY = from.top + from.height * CENTRE;
  const draw = createMist(canvas);
  const actor = createActor();
  const startedAt = performance.now();
  let last = startedAt;
  let frame = 0;
  let coveredAt = 0;
  let bubble = null;
  let launched = false;
  let landed = false;
  let puffed = 0;
  let squash = [0.12, -3]; // He springs off the floor.
  let lean = [0, 0];
  let before = { x: startX, y: startY };

  function cover() {
    if (coveredAt) return;
    coveredAt = performance.now();
    window.removeEventListener('keydown', onKey, true);
    layer.style.pointerEvents = 'none';
    [dim, shadow, status, double].forEach((part) => part.remove());
    onCovered();
  }

  function finish() {
    cover();
    cancelAnimationFrame(frame);
    clearTimeout(giveUp);
    layer.remove();
    document.documentElement.classList.remove('companion-leaving');
  }

  // Any key skips. It must not also press whatever has the focus on the page underneath.
  function onKey(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) finish();
  }

  function move(t, now, dt) {
    const [width, height] = [window.innerWidth, window.innerHeight];
    const fullSize = (Math.hypot(width, height) / boxWidth) * 1.5;
    const { across, arc, size } = flight(t, fullSize);
    const rise = startY - height / 2;
    const x = startX + (width / 2 - startX) * across;
    const y = startY - rise * across - arc * (Math.abs(rise) / 4 + height * 0.1);
    const [speedX, speedY] = [(x - before.x) / dt, (y - before.y) / dt];
    before = { x, y };

    if (t < HOP) {
      double.dataset.state = 'flying';
      if (now - puffed > 75) {
        puffed = now;
        layer.append(createPuff(x, y + boxHeight * 0.3 * size, boxWidth * 0.45 * size));
      }
    } else if (!landed) {
      landed = true;
      double.dataset.state = 'idle';
      double.dataset.trick = 'bye';
      squash[1] = 9;
      const floor = y + boxHeight * (1 - CENTRE) * size;
      [-1, 1].forEach((side) =>
        layer.append(createPuff(x + side * boxWidth * 0.7, floor, boxWidth * 0.8, side * 40, -8))
      );
      actor.play('bye', now);
      bubble = speak(status, farewellMessage(name), y - boxHeight * CENTRE * size);
    } else if (t >= CROUCH && !launched) {
      launched = true;
      bubble.style.opacity = 0;
      actor.play('rush', now);
    }

    const acted = actor.step(now, dt);
    if (acted.cues.includes('launch')) double.dataset.state = 'flying';
    paintPose(double, acted);
    squash = spring(...squash, 0, 420, 17, dt);
    const tilt = t < HOP ? Math.max(-20, Math.min(20, speedX * 0.02)) : 0;
    lean = spring(...lean, tilt, 190, 17, dt);
    const { style } = double;
    style.transform = `translate(${x - boxWidth / 2}px, ${y - boxHeight * CENTRE}px) rotate(${lean[0]}deg) scale(${size})`;
    style.setProperty('--squash-x', 1 + squash[0] * 0.7);
    style.setProperty('--squash-y', 1 - squash[0]);
    style.setProperty('--trail', `${lean[0] * 0.9}deg`);
    style.setProperty('--rush', t < HOP ? Math.min(Math.hypot(speedX, speedY) / 1400, 1) : 0);

    // A soft shadow gathers under him as he lands and is left behind when he takes off.
    const ground = height / 2 + boxHeight * (1 - CENTRE) * STAGE;
    shadow.style.transform = `translate(${x - 30}px, ${ground - 9}px) scale(${boxWidth / 26}, 1.3)`;
    shadow.style.opacity = smooth(across * 3 - 2) * (1 - arc) * (1 - smooth((t - LAUNCH) / 200));
  }

  function step(now) {
    const dt = Math.max(0.001, Math.min(0.04, (now - last) / 1000));
    last = now;
    const t = now - startedAt;
    if (!coveredAt) {
      move(t, now, dt);
      if (t > LAUNCH) draw(dt, (t - LAUNCH) / (COVERED - LAUNCH), 0);
      if (t >= COVERED + 40) cover();
    } else {
      // The new page gets a moment to appear before the mist opens.
      const part = clamp((now - coveredAt - 120) / PARTING);
      draw(dt, 1, part);
      if (part === 1) {
        finish();
        return;
      }
    }
    frame = requestAnimationFrame(step);
  }

  layer.addEventListener('click', finish);
  window.addEventListener('keydown', onKey, true);
  // Frames stop in a hidden tab, and nobody may be left waiting.
  const giveUp = setTimeout(finish, GIVE_UP);
  frame = requestAnimationFrame(step);
}

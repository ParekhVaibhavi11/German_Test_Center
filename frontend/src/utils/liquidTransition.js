// Each frame uses the same sequence of quadratic curves so CSS can morph the edge.
function spillPath(x, y, radius, progress) {
  const count = 64;
  const points = Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count;
    const waves =
      0.16 * Math.sin(5 * angle + 2 * progress) +
      0.1 * Math.cos(9 * angle - 3 * progress) +
      0.055 * Math.sin(15 * angle + 4 * progress);
    const distance = radius * (1 + waves + 0.11 * Math.sin(angle));
    return [x + distance * Math.cos(angle), y + distance * Math.sin(angle)];
  });

  // Join adjacent curves at their shared midpoint to keep the lobes smooth.
  const midpoint = ([ax, ay], [bx, by]) => `${(ax + bx) / 2} ${(ay + by) / 2}`;
  let path = 'M' + midpoint(points[count - 1], points[0]);
  points.forEach(([px, py], i) => {
    path += ` Q${px} ${py} ${midpoint(points[i], points[(i + 1) % count])}`;
  });
  return `path("${path} Z")`;
}

// The page clips to this path and <use> paints its outline from the same geometry.
function createOutline() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'navigation-outline');
  const clip = document.createElementNS(ns, 'clipPath');
  clip.setAttribute('id', 'navigation-clip');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('id', 'navigation-edge');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'var(--color-accent, #4338ca)');
  path.setAttribute('stroke-width', '2');
  clip.append(path);
  const stroke = document.createElementNS(ns, 'use');
  stroke.setAttribute('href', '#navigation-edge');
  svg.append(clip, stroke);
  document.body.append(svg);
  return svg;
}

let active;

export function liquidTransition(button, apply, kind, origin) {
  const navigation = kind === 'navigation';
  if (active) {
    if (!navigation && active.kind === 'theme') return;
    active.transition.skipTransition();
    active.finish();
  }
  if (
    !button ||
    !document.startViewTransition ||
    !CSS.supports('clip-path', 'path("M0 0 Q1 1 2 0 Z")') ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    apply();
    return;
  }

  const root = document.documentElement;
  const { left, top, width, height } = button.getBoundingClientRect();
  const x = origin?.x ?? left + width / 2;
  const y = origin?.y ?? top + height / 2;
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
  // Start at button scale. Overshoot the far corner even at the deepest trough.
  const sizes = [
    0,
    navigation ? 20 : width / 2,
    ...[0.12, 0.28, 0.47, 0.67, 0.88, 1.15, 1.8].map((k) => k * radius),
  ];
  const frames = sizes.map((size, i) => spillPath(x, y, size, i / (sizes.length - 1)));
  frames.forEach((path, i) => root.style.setProperty('--spill-' + i, path));
  const className = kind + '-spill';
  root.classList.add(className);
  let outline;
  const cleanup = () => {
    outline?.remove();
    root.classList.remove('navigation-clipped');
    root.classList.remove(className);
    frames.forEach((_, i) => root.style.removeProperty('--spill-' + i));
    active = undefined;
  };
  let applied = false;
  const commit = () => {
    if (applied) return;
    applied = true;
    apply();
  };
  try {
    const transition = document.startViewTransition(() => {
      commit();
      if (active?.transition === transition && navigation && CSS.supports('d', frames[0])) {
        outline = createOutline();
        root.classList.add('navigation-clipped');
      }
    });
    // Skipping still schedules the callback. Commit once before a newer selection.
    const finish = () => {
      if (active?.transition !== transition) return;
      cleanup();
      commit();
    };
    active = { kind, transition, finish };
    transition.finished.then(finish, finish);
  } catch {
    cleanup();
    commit();
  }
}

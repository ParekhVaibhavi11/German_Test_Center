import test, { after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

const server = await createServer({
  root: fileURLToPath(new URL('../../../../', import.meta.url)),
  configFile: false,
  ssr: { noExternal: ['react'] },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: 'timer-fixtures',
      enforce: 'pre',
      resolveId(id) {
        if (id === 'react') return '\0timer-react';
      },
      load(id) {
        if (id === '\0timer-react') {
          return `
            export function useState(init) {
              const idx = globalThis.__timerHookIdx++;
              if (!(idx in globalThis.__timerStates)) {
                globalThis.__timerStates[idx] = typeof init === 'function' ? init() : init;
              }
              const setState = (updater) => {
                const prev = globalThis.__timerStates[idx];
                globalThis.__timerStates[idx] = typeof updater === 'function' ? updater(prev) : updater;
              };
              return [globalThis.__timerStates[idx], setState];
            }
            export function useRef(init) {
              const idx = globalThis.__timerHookIdx++;
              if (!(idx in globalThis.__timerStates)) {
                globalThis.__timerStates[idx] = { current: init };
              }
              return globalThis.__timerStates[idx];
            }
            export function useEffect(fn) {
              globalThis.__timerEffects.push(fn);
            }
          `;
        }
      },
    },
  ],
});

const { useCountdownTimer } = await server.ssrLoadModule('/src/pages/exam/hooks/useCountdownTimer.js');

after(() => server.close());

beforeEach(() => {
  globalThis.__timerStates = {};
  globalThis.__timerEffects = [];
  globalThis.__timerHookIdx = 0;
});

test('useCountdownTimer initializes seconds from durationMinutes and clamps negative values to 0', () => {
  const [seconds] = useCountdownTimer(15, true, () => {});
  assert.equal(seconds, 900);

  globalThis.__timerStates = {};
  globalThis.__timerEffects = [];
  globalThis.__timerHookIdx = 0;
  const [clamped] = useCountdownTimer(-5, true, () => {});
  assert.equal(clamped, 0);
});

test('useCountdownTimer does not schedule an interval when paused', () => {
  useCountdownTimer(1, true, () => {});
  const cleanups = globalThis.__timerEffects.map((fn) => fn());
  assert.equal(cleanups[cleanups.length - 1], undefined);
});

test('useCountdownTimer ticks down to 0 and fires onExpire once', () => {
  const origSetInterval = globalThis.setInterval;
  const origClearInterval = globalThis.clearInterval;
  let tickCallback = null;
  let cleared = false;

  globalThis.setInterval = (cb) => {
    tickCallback = cb;
    return 123;
  };
  globalThis.clearInterval = () => {
    cleared = true;
  };

  try {
    let expiredCount = 0;
    useCountdownTimer(0.05, false, () => {
      expiredCount += 1;
    });

    for (const effect of globalThis.__timerEffects) {
      effect();
    }

    assert.equal(typeof tickCallback, 'function');
    // 0.05 min = 3 seconds: tick 3 -> 2 -> 1 -> 0
    tickCallback();
    assert.equal(globalThis.__timerStates[0], 2);
    tickCallback();
    assert.equal(globalThis.__timerStates[0], 1);
    tickCallback();
    assert.equal(globalThis.__timerStates[0], 0);
    assert.equal(cleared, true);
    assert.equal(expiredCount, 1);
  } finally {
    globalThis.setInterval = origSetInterval;
    globalThis.clearInterval = origClearInterval;
  }
});

// Which trick Drizzle does when he is tapped, and when he speaks. Pure functions only.
import { TAP_TRICKS } from './companionActing.js';

const GRUMPY_TAPS = 5;
const GRUMPY_WINDOW = 2500;
const SPEAKS_EVERY = 4;

const JUMPS = ['wave', 'spin'];

// Any trick except the last one, so each tap is a surprise. `grounded` leaves out the ones that
// jump, because he would hop into the message above him.
export function pickTrick(previous, { grounded = false, random = Math.random } = {}) {
  const names = TAP_TRICKS.filter(
    (name) => name !== previous && !(grounded && JUMPS.includes(name))
  );
  return names[Math.floor(random() * names.length)];
}

// He talks about practising on the 1st, 5th, 9th... tap, so the tricks stay easy to see.
export const speaksOnTap = (count) => count % SPEAKS_EVERY === 1;

// True on the tap that is one too many in a short time.
export function createTapCounter() {
  let taps = [];
  return function feed(t) {
    taps = [...taps.filter((tap) => t - tap <= GRUMPY_WINDOW), t];
    if (taps.length < GRUMPY_TAPS) return false;
    taps = [];
    return true;
  };
}

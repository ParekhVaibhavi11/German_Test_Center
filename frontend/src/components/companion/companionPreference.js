import { getSavedJson, saveJson } from '../../utils/storage.js';

// Whether Drizzle is shown and where he was left. Each person decides, on each device.
const STORAGE_KEY = 'german-companion';
const DAY = 86400000;
const listeners = new Set();

const read = () => getSavedJson(STORAGE_KEY, {});

export const isCompanionOn = () => read().enabled !== false;

export function setCompanionOn(enabled) {
  saveJson(STORAGE_KEY, { ...read(), enabled });
  listeners.forEach((listener) => listener());
}

// The position is a share of the screen width, so it still makes sense after a resize.
export function savedPlace() {
  const { place } = read();
  return typeof place === 'number' && place >= 0 && place <= 1 ? place : 0.97;
}

export function savePlace(place) {
  saveJson(STORAGE_KEY, { ...read(), place });
}

export function subscribeToCompanion(onChange) {
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) onChange();
  };
  listeners.add(onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

// The last finished attempt he reacted to, so opening it again does not repeat the celebration.
export const hasReactedTo = (attemptId) => read().reactedTo === attemptId;

export function rememberReaction(attemptId) {
  saveJson(STORAGE_KEY, { ...read(), reactedTo: attemptId });
}

// Set by a login and used up by his greeting, so a refresh or the end of a test brings no second one.
let greetingDue = false;
export const isGreetingDue = () => greetingDue;
export const setGreetingDue = (due) => {
  greetingDue = due;
};

// The tips each student has had, so that a refresh does not bring them again.
export function tipsHeard(studentId) {
  const heard = read().tips?.[studentId];
  return Array.isArray(heard) ? heard : [];
}

export function rememberTips(studentId, heard) {
  saveJson(STORAGE_KEY, { ...read(), tips: { ...read().tips, [studentId]: heard } });
}

// When he last spoke to each student, in milliseconds. By student, because lab computers are shared.
export const lastReminder = (studentId) => read().reminded?.[studentId];

export function rememberReminder(studentId, time) {
  const recent = Object.entries(read().reminded || {}).filter(([, last]) => time - last < DAY);
  saveJson(STORAGE_KEY, {
    ...read(),
    reminded: { ...Object.fromEntries(recent), [studentId]: time },
  });
}

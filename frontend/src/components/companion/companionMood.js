// What Drizzle feels, worked out from data the server already returns. Pure functions only.
const roundToHalf = (value) => Math.round(value * 2) / 2;
import { chooseTip } from './companionTips.js';

const DAY = 86400000;

// Overall band and the modules behind it. Null while nothing has a band, such as unmarked Writing.
function scoreOf(rows) {
  const scored = rows.filter(
    (row) => row.band_estimated !== null && row.band_estimated !== undefined
  );
  if (!scored.length) return null;
  const bands = scored.map((row) => Number(row.band_estimated));
  return {
    modules: scored
      .map((row) => row.module)
      .sort()
      .join(),
    band: roundToHalf(bands.reduce((sum, band) => sum + band, 0) / bands.length),
  };
}

// 'sunny' for a new best, 'rainy' (he comforts them) for less than last time, otherwise
// 'rainbow' for finishing. Only attempts with the same modules are compared.
export function chooseReaction(attemptId, results, history) {
  const now = scoreOf(results);
  if (!now) return 'rainbow';
  const earlier = new Map();
  for (const row of history) {
    const id = Number(row.attempt_id);
    if (id < Number(attemptId)) earlier.set(id, [...(earlier.get(id) || []), row]);
  }
  const bands = [...earlier]
    .sort(([a], [b]) => a - b)
    .map(([, rows]) => scoreOf(rows))
    .filter((score) => score?.modules === now.modules)
    .map((score) => score.band);
  if (!bands.length) return 'rainbow';
  if (now.band > Math.max(...bands)) return 'sunny';
  return now.band < bands[bands.length - 1] ? 'rainy' : 'rainbow';
}

// Calendar days in the student's own time zone. UTC of the local date avoids clock changes.
const dayNumber = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;

// Days in a row with a finished paper. Today may still be to come, so yesterday keeps it alive.
export function studyStreak(finishedAt, now) {
  const days = new Set(finishedAt.filter(Boolean).map((time) => dayNumber(new Date(time))));
  let day = dayNumber(now);
  if (!days.has(day)) day -= 1;
  let streak = 0;
  while (days.has(day - streak)) streak += 1;
  return streak;
}

// Extra puffs of cloud: 0 to 3.
export const fluffFor = (streak) => [2, 4, 7].filter((days) => streak >= days).length;

export const isNight = (date) => date.getHours() >= 22 || date.getHours() < 5;

const SECTIONS = ['Listening', 'Reading', 'Writing'];
const daysSince = (time, now) => dayNumber(now) - dayNumber(new Date(time));

// The section that has waited longest, when that is three days or more. Never tried
// counts most.
function neglectedSection(attempts, now) {
  if (!attempts.some((attempt) => attempt.modules?.length)) return null;
  const waits = SECTIONS.map((name) => ({
    name,
    days: Math.min(
      Infinity,
      ...attempts
        .filter((attempt) => includes(attempt, name))
        .map((attempt) => daysSince(attempt.submitted_at, now))
    ),
  }));
  const longest = waits.reduce((a, b) => (b.days > a.days ? b : a));
  return longest.days >= 3 ? longest : null;
}

// The section at least one full band below every other, judged by the newest band of each.
function weakestSection(bands) {
  const latest = SECTIONS.map((name) => {
    const rows = bands
      .filter((row) => row.module === name.toLowerCase() && row.band_estimated !== null)
      .sort((a, b) => a.attempt_id - b.attempt_id);
    return rows.length ? { name, band: Number(rows[rows.length - 1].band_estimated) } : null;
  })
    .filter(Boolean)
    .sort((a, b) => a.band - b.band);
  return latest.length > 1 && latest[1].band - latest[0].band >= 1 ? latest[0].name : null;
}

const isToday = (attempt, now) => daysSince(attempt.submitted_at, now) <= 0;
const includes = (attempt, name) => attempt.modules?.includes(name.toLowerCase());

const doneToday = (attempts, now) => {
  const today = attempts.filter((attempt) => attempt.submitted_at && isToday(attempt, now));
  return SECTIONS.filter((name) => today.some((attempt) => includes(attempt, name)));
};
const without = (names) => SECTIONS.filter((name) => !names.includes(name));

// What is worth saying once the day's work is done, or null while something is left.
function dayDoneText(attempts, now) {
  const today = attempts.filter((attempt) => attempt.submitted_at && isToday(attempt, now));
  if (today.some((attempt) => attempt.mode === 'test'))
    return 'You finished your exam today! Well done. Now get some rest.';
  if (today.some((attempt) => SECTIONS.every((name) => includes(attempt, name))))
    return 'You finished a full test today! Rest a little, then look at your mistakes.';
  if (doneToday(attempts, now).length === SECTIONS.length)
    return 'All three sections done today! Rest well, you earned it.';
  return null;
}

// What Drizzle says about practising. `action` is where its button leads: 'practice', 'exam' or
// null for no button. `onlyWhenAsked` is for a student who is done for today: he does not say it by
// himself, only after a tap or a login.
export function practiceMessage({ attempts, bands, now, phone }) {
  const finished = attempts.filter((attempt) => attempt.submitted_at);
  const last = Math.min(
    Infinity,
    ...finished.map((attempt) => daysSince(attempt.submitted_at, now))
  );
  const say = (text) => ({ text, action: 'practice', onlyWhenAsked: false });
  const tell = (text) => ({ text, action: null, onlyWhenAsked: false });

  const dayDone = dayDoneText(finished, now);
  if (dayDone) return { ...tell(dayDone), onlyWhenAsked: true };
  if (isNight(now)) return tell('It’s late. Rest now, and we’ll practise tomorrow!');
  const done = doneToday(finished, now);
  const left = without(done);
  if (done.length === 1)
    return phone
      ? tell(`Great ${done[0]} work today! Do ${left.join(' or ')} on your computer next.`)
      : say(`Great ${done[0]} work today! Now let’s do ${left.join(' or ')}.`);
  if (done.length === 2)
    return phone
      ? tell(`${done.join(' and ')} done! Only ${left[0]} is left, on your computer.`)
      : say(`${done.join(' and ')} done! Only ${left[0]} is left today.`);
  if (phone) return tell('Let’s practise on your computer today!');
  // Scheduled exams do not count here: this is about never having tried a practice test.
  if (!finished.some((attempt) => attempt.mode === 'practice'))
    return say('I’m Drizzle! Shall we try your first practice?');
  const streak = studyStreak(
    finished.map((attempt) => attempt.submitted_at),
    now
  );
  if (streak >= 2) return say(`${streak} days in a row! One practice today keeps it going.`);
  if (last >= 3) return say('I missed you! Let’s do one section together.');
  const neglected = neglectedSection(finished, now);
  if (neglected)
    return say(
      neglected.days === Infinity
        ? `You haven’t tried ${neglected.name} yet. Shall we?`
        : `${neglected.name} hasn’t had a turn for ${neglected.days} days. Shall we?`
    );
  const weakest = weakestSection(bands);
  if (weakest) return say(`A little ${weakest} practice could lift your band.`);
  return say('Got time for one section today?');
}

// Exams are shown in India time everywhere, whatever the computer is set to.
const INDIA_AHEAD = 5.5 * 3600000;
const indiaDay = (time) => Math.floor((time + INDIA_AHEAD) / DAY);
const inIndia = (time, options) =>
  new Date(time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...options });
const clockTime = (time) =>
  inIndia(time, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s/g, ' ');
const dayAndMonth = (time) => inIndia(time, { day: 'numeric', month: 'short' });

const HOUR = 3600000;

// The nearest exam the student can still take, or null. `exams` are their exam sessions.
function nextExam({ exams = [], attempts, now }) {
  const taken = new Set(
    attempts.filter((attempt) => attempt.submitted_at).map((attempt) => Number(attempt.session_id))
  );
  return (
    exams
      .filter((exam) => exam.status === 'scheduled' && !taken.has(Number(exam.id)))
      .map((exam) => ({ starts: Date.parse(exam.starts_at), ends: Date.parse(exam.ends_at) }))
      .filter((exam) => exam.ends > now.getTime())
      .sort((a, b) => a.starts - b.starts)[0] ?? null
  );
}

// What he says about the next exam, or null when there is none within a week. `urgent` is for one
// that is open or starts within the hour: then he talks about nothing else, even at night.
export function examMessage({ exams, attempts, now, phone }) {
  const exam = nextExam({ exams, attempts, now });
  if (!exam) return null;
  const { starts, ends } = exam;
  const time = now.getTime();
  const days = indiaDay(starts) - indiaDay(time);
  const at = clockTime(starts);
  const say = (text, extra) => ({
    text,
    action: 'exam',
    label: 'See my exam',
    onlyWhenAsked: false,
    urgent: false,
    days,
    ...extra,
  });

  if (starts <= time) {
    const today = indiaDay(ends) === indiaDay(time);
    const closes = `${today ? '' : `on ${dayAndMonth(ends)} `}at ${clockTime(ends)}`;
    return say(
      `Your exam is open now! ${phone ? 'Take it on your computer. ' : ''}It closes ${closes}.`,
      { label: 'Go to my exam', urgent: true }
    );
  }
  if (starts - time <= HOUR)
    return say(`Your exam starts soon! Be ready ${phone ? 'on your computer ' : ''}at ${at}.`, {
      urgent: true,
    });
  // Not before an exam that is only a few hours away.
  const goodnight = isNight(now) && starts - time >= 5 * HOUR ? ' Sleep well!' : '';
  if (days === 0) return say(`You have an exam today! It starts at ${at}.${goodnight}`);
  if (days === 1) return say(`Your exam is tomorrow! It starts at ${at}.${goodnight}`);
  if (days > 7 || isNight(now)) return null;
  return say(`Exam on ${inIndia(starts, { weekday: 'long' })}! ${dayAndMonth(starts)} at ${at}.`);
}

// What a greeting carries, and most answers to a tap: an exam comes before practice.
export const personalMessage = (situation) => examMessage(situation) ?? practiceMessage(situation);

// A tip about a section still left today. When none is, or nothing was done yet, about any of them.
// `heard` lists the tips they have had.
function tipMessage({ heard, exam, random, ...situation }) {
  const left = without(doneToday(situation.attempts, situation.now));
  const dayDone = dayDoneText(situation.attempts, situation.now);
  return chooseTip({
    heard,
    random,
    sections: dayDone || !left.length ? SECTIONS : left,
    weakest: weakestSection(situation.bands),
    examDays: exam?.days ?? null,
  });
}

// The answer to a tap: the personal message and a tip in turn. `turn` counts his answers.
export function tapMessage({ turn, heard, ...situation }) {
  const exam = examMessage(situation);
  if (exam?.urgent || isNight(situation.now) || turn % 2 === 0) return personalMessage(situation);
  return tipMessage({ ...situation, heard, exam });
}

// 'Ayush' from 'Ayush Bavisi', but all of 'Dr. Shah' and 'A Shah'.
function callingName(name) {
  const whole = name.trim();
  const [first] = whole.split(/\s+/);
  return first.length > 1 && !first.endsWith('.') ? first : whole;
}

function partOfDay(date) {
  const hour = date.getHours();
  if (hour < 5) return 'Hello';
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

// What he says after a login. `personal` is a student's own message, when there is one.
export function greetingMessage({ name, now, personal }) {
  return {
    action: personal?.action ?? null,
    label: personal?.label,
    title: `${partOfDay(now)}, ${callingName(name)}!`,
    text: personal?.text ?? 'Good to see you.',
  };
}

export const farewellMessage = (name) => `Bye, ${callingName(name)}!`;

// A message as a heading and the rest of it. Without a title, the first sentence is the heading.
export function headline({ title, text }) {
  if (title) return { title, text };
  const [, first, rest] = text.match(/^(.+?[.!?])\s+(.+)$/) || [null, text, ''];
  return { title: first.replace(/\.$/, ''), text: rest };
}

// The same things in a random order.
export function shuffled(list, random = Math.random) {
  const rest = [...list];
  return list.map(() => rest.splice(Math.floor(random() * rest.length), 1)[0]);
}

// More ways to ask for practice, so that he does not repeat himself. Tips are in companionTips.js.
export const PRACTICE_LINES = [
  'Ten minutes of Reading now beats an hour someday.',
  'In Listening you hear it only once. Let’s train your ears!',
  'Writing Task 2 counts double. Shall we practise one?',
  'Try a timed practice. The clock gets friendlier each time!',
  'Look back at your last mistakes, then try one more section.',
  'Small steps, better bands. Ready for one section?',
];

// For a student who has begun today: the sections still to do, one at a time.
const nextSectionLines = (done, left) =>
  left.flatMap((name, i) => [
    `Ready for ${name}? You have already done ${done.join(' and ')} today.`,
    `Keep going! ${left[(i + 1) % left.length]} is still waiting for you today.`,
  ]);

// The reminder he gives by himself. `turn` counts them, and every other one is a tip. The rest go
// round: an exam first, then the practice message, then each of `practiceLines`. Once the day's work
// is done he only gives tips.
export function reminderMessage({ turn, heard, practiceLines = PRACTICE_LINES, ...situation }) {
  const exam = examMessage(situation);
  if (exam?.urgent) return exam;
  const practice = practiceMessage(situation);
  if (isNight(situation.now)) return practice.onlyWhenAsked ? practice : (exam ?? practice);
  if (practice.onlyWhenAsked || turn % 2) return tipMessage({ ...situation, heard, exam });
  const done = doneToday(situation.attempts, situation.now);
  const lines = done.length ? nextSectionLines(done, without(done)) : practiceLines;
  const round = [
    ...(exam ? [exam] : []),
    practice,
    ...lines.map((text) => ({ ...practice, text })),
  ];
  return round[(turn / 2) % round.length];
}

const REMIND_EVERY = 2 * 60000;

// A night belongs to the day it began on, so midnight does not split it.
const nightOf = (date) => dayNumber(new Date(date.getTime() - 5 * 3600000));

// Every two minutes, but only once in a night unless an exam is `urgent`. `last` is when he last
// spoke, in milliseconds.
export function isReminderDue(last, now, urgent = false) {
  if (!last) return true;
  if (urgent || !isNight(now)) return Math.abs(now - last) >= REMIND_EVERY;
  const before = new Date(last);
  return !isNight(before) || nightOf(before) !== nightOf(now);
}

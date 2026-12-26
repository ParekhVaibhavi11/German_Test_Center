import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseReaction,
  examMessage,
  farewellMessage,
  fluffFor,
  greetingMessage,
  headline,
  isNight,
  isReminderDue,
  personalMessage,
  practiceMessage,
  reminderMessage,
  shuffled,
  studyStreak,
  tapMessage,
} from './companionMood.js';

const row = (attempt_id, module, band_estimated) => ({ attempt_id, module, band_estimated });

test('a new best is sunny, less than last time is comforted, the rest get a rainbow', () => {
  const history = [row(1, 'reading', '6.5'), row(2, 'reading', '6.0'), row(3, 'reading', '9.0')];
  const react = (band) => chooseReaction(3, [row(3, 'reading', band)], history);
  assert.equal(react('7.0'), 'sunny');
  assert.equal(react('6.5'), 'rainbow');
  assert.equal(react('6.0'), 'rainbow');
  assert.equal(react('5.5'), 'rainy');
});

test('only attempts with the same modules are compared, and a first result is a rainbow', () => {
  assert.equal(chooseReaction(2, [row(2, 'reading', 4)], [row(1, 'listening', 8)]), 'rainbow');
  assert.equal(chooseReaction(2, [row(2, 'reading', 4)], []), 'rainbow');
  assert.equal(chooseReaction(2, [row(2, 'writing', null)], [row(1, 'writing', 7)]), 'rainbow');
});

test('a full paper is compared by its overall band', () => {
  const paper = (id, a, b) => [row(id, 'listening', a), row(id, 'reading', b)];
  assert.equal(chooseReaction(2, paper(2, 7, 7), paper(1, 8, 5)), 'sunny');
  assert.equal(chooseReaction(2, paper(2, 6, 5), paper(1, 8, 5)), 'rainy');
});

test('a study streak counts days in a row and survives until today is over', () => {
  const at = (day, hour = 12) => new Date(2026, 11, day, hour).toISOString();
  const now = new Date(2026, 11, 23, 9);
  assert.equal(studyStreak([at(23, 1), at(22), at(22, 20), at(21)], now), 3);
  assert.equal(studyStreak([at(22), at(21)], now), 2);
  assert.equal(studyStreak([at(21), at(20)], now), 0);
  assert.equal(studyStreak([at(23), at(21)], now), 1);
  assert.equal(studyStreak([null], now), 0);
  assert.deepEqual([0, 1, 2, 4, 7, 30].map(fluffFor), [0, 0, 1, 2, 3, 3]);
});

test('night runs from ten in the evening to five in the morning', () => {
  const at = (hour) => isNight(new Date(2026, 11, 23, hour));
  assert.deepEqual([21, 22, 0, 4, 5, 12].map(at), [false, true, true, true, false, false]);
});

const NOW = new Date(2026, 11, 23, 12);
const ALL = ['listening', 'reading', 'writing'];
const did = (daysAgo, modules = ALL, mode = 'practice') => ({
  mode,
  modules,
  submitted_at: new Date(2026, 11, 23 - daysAgo, 10).toISOString(),
});
const says = (attempts, extra = {}) =>
  practiceMessage({ attempts, bands: [], now: NOW, phone: false, ...extra });

test('each situation gets its own invitation to practise', () => {
  assert.match(says([]).text, /first practice/);
  assert.match(says([did(1), did(2), did(3)]).text, /^3 days in a row/);
  assert.match(says([did(3)]).text, /missed you/);
  assert.match(says([did(2, ['reading']), did(6, ['writing'])]).text, /haven’t tried Listening/);
  assert.match(says([did(2, ['reading', 'writing']), did(3)]).text, /^Listening .* 3 days/);
  assert.match(says([did(1, ['reading', 'writing']), did(8)]).text, /^Listening .* 8 days/);
  assert.match(says([did(2)]).text, /one section today/);
  assert.equal(says([did(2)]).action, 'practice');
});

test('a student who has only taken exams is still invited to a first practice', () => {
  assert.match(says([did(1, ALL, 'test'), did(2, ALL, 'test')]).text, /first practice/);
  assert.match(says([did(1, ALL, 'test'), did(2)]).text, /days in a row/);
});

test('only a clearly weaker section is suggested, by its newest band', () => {
  const bands = [row(1, 'reading', '8.0'), row(2, 'reading', '5.0'), row(1, 'listening', '6.5')];
  assert.match(says([did(2)], { bands }).text, /little Reading practice/);
  const close = [row(1, 'reading', '6.0'), row(1, 'listening', '6.5')];
  assert.match(says([did(2)], { bands: close }).text, /one section today/);
});

test('he is quiet after practice, sends nobody to practise at night and knows phones cannot', () => {
  const done = says([did(0), did(1)]);
  assert.deepEqual([done.onlyWhenAsked, done.action], [true, null]);
  const night = says([did(1), did(2)], { now: new Date(2026, 11, 23, 23) });
  assert.match(night.text, /Rest now/);
  assert.equal(night.action, null);
  const phone = says([], { phone: true });
  assert.match(phone.text, /computer/);
  assert.equal(phone.action, null);
});

const reminds = (turn, attempts = [did(2)], extra = {}) =>
  reminderMessage({
    attempts,
    bands: [],
    now: NOW,
    phone: false,
    turn,
    random: () => 0,
    ...extra,
  });

test('every other reminder is a tip, and the rest come back round to the personal one', () => {
  const said = Array.from({ length: 14 }, (_, turn) => reminds(turn));
  const asks = said.filter((_, turn) => turn % 2 === 0);
  const tips = said.filter((_, turn) => turn % 2 === 1);
  assert.equal(new Set(asks.map(({ text }) => text)).size, 7);
  asks.forEach((ask) => assert.deepEqual([ask.action, ask.topic], ['practice', undefined]));
  tips.forEach((tip) => assert.deepEqual([tip.action, tip.topic], [null, 'Listening']));
  assert.equal(asks[0].text, says([did(2)]).text);
  assert.equal(reminds(14).text, asks[0].text);
});

test('later reminders keep the rules for the night and phones', () => {
  const night = { now: new Date(2026, 11, 23, 23) };
  assert.match(reminds(3, [did(2)], night).text, /Rest now/);
  assert.equal(reminds(3, [did(0)], night).onlyWhenAsked, true);
  assert.equal(reminds(2, [did(2)], { phone: true }).action, null);
});

test('once the day is done he only gives tips', () => {
  for (const turn of [0, 1, 2, 3]) {
    const tip = reminds(turn, [did(0)]);
    assert.deepEqual([tip.title, tip.action, tip.onlyWhenAsked], ['Listening tip', null, false]);
  }
});

test('tips are about the sections still left, more often about the weakest', () => {
  assert.equal(reminds(1, [did(0, ['listening'])]).topic, 'Reading');
  assert.equal(reminds(1, [did(0, ['listening', 'reading'])]).topic, 'Writing');
  const bands = [row(1, 'listening', '7.0'), row(1, 'writing', '5.0')];
  // The extra chances of the weakest are at the end of the draw.
  const end = { bands, random: () => 0.99 };
  assert.equal(reminds(1, [did(2)], end).topic, 'Writing');
  assert.equal(reminds(1, [did(2)], { random: () => 0.99 }).topic, 'Study');
  assert.equal(reminds(1, [did(0, ['writing'])], { bands }).topic, 'Listening');
});

test('taps are answered with the personal message and a tip in turn', () => {
  const taps = (turn, extra) =>
    tapMessage({
      attempts: [did(2)],
      bands: [],
      now: NOW,
      phone: false,
      turn,
      random: () => 0,
      ...extra,
    });
  assert.deepEqual(
    [0, 1, 2, 3].map((turn) => taps(turn).topic),
    [undefined, 'Listening', undefined, 'Listening']
  );
  assert.equal(taps(0).text, says([did(2)]).text);
  assert.match(taps(1, { now: new Date(2026, 11, 23, 23) }).text, /Rest now/);
  assert.match(taps(1, { exams: [inHours(NOW, 0.5)] }).text, /starts soon/);
  const heard = ['Listening 0', 'Reading 0'];
  assert.equal(taps(1, { heard, exams: [inHours(NOW, 72)] }).topic, 'Exam');
  assert.equal(taps(1, { heard }).topic, 'Listening');
});

test('a reminder is due every two minutes, but only once in a night', () => {
  const at = (day, hour, minute = 0, second = 0) => new Date(2026, 11, day, hour, minute, second);
  const due = (last, now) => isReminderDue(last.getTime(), now);
  assert.equal(isReminderDue(undefined, at(23, 9)), true);
  assert.equal(due(at(23, 9), at(23, 9, 1, 59)), false);
  assert.equal(due(at(23, 9), at(23, 9, 2)), true);
  assert.equal(due(at(23, 21, 59), at(23, 22)), true);
  assert.equal(due(at(23, 22), at(23, 23)), false);
  assert.equal(due(at(23, 22), at(24, 4, 59)), false);
  assert.equal(due(at(24, 4, 59), at(24, 5, 1)), true);
  assert.equal(due(at(24, 1), at(24, 22)), true);
});

test('a login is greeted by first name, with the time of day and the practice message', () => {
  const greets = (name, hour, personal) =>
    greetingMessage({ name, personal, now: new Date(2026, 11, 23, hour) });
  const hello = greets('Ayush Bavisi', 9);
  assert.deepEqual(hello, {
    action: null,
    label: undefined,
    title: 'Good morning, Ayush!',
    text: 'Good to see you.',
  });
  assert.equal(greets(' Dr. Shah ', 13).title, 'Good afternoon, Dr. Shah!');
  assert.equal(greets('student7', 19).title, 'Good evening, student7!');
  assert.equal(greets('A Shah', 2).title, 'Hello, A Shah!');
  const invited = greets('Ayush', 9, says([did(2)]));
  assert.match(invited.text, /one section today/);
  assert.equal(invited.action, 'practice');
  assert.equal(greets('Ayush', 9, says([did(0)])).text, says([did(0)]).text);
});

test('a message is shown as a heading and the rest', () => {
  assert.deepEqual(headline({ text: 'I missed you! Let’s do one section together.' }), {
    title: 'I missed you!',
    text: 'Let’s do one section together.',
  });
  assert.deepEqual(headline({ text: 'It’s late. Rest now!' }), {
    title: 'It’s late',
    text: 'Rest now!',
  });
  assert.deepEqual(headline({ text: 'Great work today!' }), {
    title: 'Great work today!',
    text: '',
  });
  const greeting = { title: 'Hello, Dr. Shah!', text: 'Good to see you.' };
  assert.deepEqual(headline(greeting), greeting);
});

test('after one or two sections he suggests the ones still left', () => {
  const after = (...sections) => says(sections.map((name) => did(0, [name])));
  assert.equal(
    after('listening').text,
    'Great Listening work today! Now let’s do Reading or Writing.'
  );
  assert.equal(
    after('reading').text,
    'Great Reading work today! Now let’s do Listening or Writing.'
  );
  assert.equal(
    after('writing').text,
    'Great Writing work today! Now let’s do Listening or Reading.'
  );
  const two = 'Listening and Reading done! Only Writing is left today.';
  assert.equal(after('listening', 'reading').text, two);
  assert.equal(after('reading', 'listening').text, two);
  assert.equal(
    after('writing', 'listening').text,
    'Listening and Writing done! Only Reading is left today.'
  );
  assert.equal(
    after('writing', 'reading').text,
    'Reading and Writing done! Only Listening is left today.'
  );
  assert.deepEqual([after('reading').action, after('reading').onlyWhenAsked], ['practice', false]);
  // Yesterday's sections do not count.
  assert.match(says([did(0, ['reading']), did(1)]).text, /Listening or Writing/);
  const phone = says([did(0, ['reading'])], { phone: true });
  assert.match(phone.text, /on your computer/);
  assert.equal(phone.action, null);
});

test('a finished day is praised for what it was, but only when asked', () => {
  const separately = ALL.map((name) => did(0, [name]));
  assert.match(says([did(0)]).text, /^You finished a full test today!/);
  assert.match(says(separately).text, /^All three sections done today!/);
  assert.match(says([did(0, ['reading'], 'test')]).text, /^You finished your exam today!/);
  for (const attempts of [[did(0)], separately, [did(0, ALL, 'test')]]) {
    assert.deepEqual([says(attempts).action, says(attempts).onlyWhenAsked], [null, true]);
    assert.equal(reminds(2, attempts).title, 'Listening tip');
  }
});

test('with sections left, the reminders name them in changing words', () => {
  const texts = Array.from({ length: 5 }, (_, i) => reminds(i * 2, [did(0, ['listening'])]).text);
  assert.equal(new Set(texts).size, 5);
  assert.ok(texts.includes('Ready for Writing? You have already done Listening today.'));
  assert.ok(texts.includes('Keep going! Reading is still waiting for you today.'));
  const last = [2, 4].map((turn) => reminds(turn, [did(0, ['listening', 'reading'])]).text);
  assert.deepEqual(last, [
    'Ready for Writing? You have already done Listening and Reading today.',
    'Keep going! Writing is still waiting for you today.',
  ]);
  const night = reminds(2, [did(0, ['listening'])], { now: new Date(2026, 11, 23, 23) });
  assert.match(night.text, /Rest now/);
});

// Exam times are India times, wherever these tests run.
const india = (day, time) => new Date(`2026-12-${day}T${time}:00+05:30`);
const exam = (start, end, extra = {}) => ({
  id: 5,
  status: 'scheduled',
  starts_at: start.toISOString(),
  ends_at: end.toISOString(),
  ...extra,
});
const TEN = exam(india(23, '10:00'), india(23, '13:00'));
const about = (now, exams = [TEN], extra = {}) =>
  examMessage({ exams, now, attempts: [], bands: [], phone: false, ...extra });

test('an exam is announced by how near it is, in India time', () => {
  const on = (day, time) => about(india(day, time))?.text;
  assert.equal(on(23, '10:00'), 'Your exam is open now! It closes at 1:00 pm.');
  assert.equal(on(23, '09:00'), 'Your exam starts soon! Be ready at 10:00 am.');
  assert.match(on(23, '08:59'), /^You have an exam today! It starts at 10:00 am\./);
  assert.match(on(23, '00:00'), /^You have an exam today!/);
  assert.match(on(22, '23:59'), /^Your exam is tomorrow! It starts at 10:00 am\./);
  assert.equal(on(23, '13:00'), undefined);
  assert.equal(on(15, '12:00'), undefined);
  const later = exam(india(25, '10:00'), india(25, '13:00'));
  // Noon wherever the tests run, so that it is never night.
  assert.equal(about(NOW, [later]).text, 'Exam on Friday! 25 Dec at 10:00 am.');
  const long = exam(india(23, '10:00'), india(26, '13:00'));
  assert.match(about(india(23, '11:00'), [long]).text, /closes on 26 Dec at 1:00 pm/);
});

test('the exam button never says to go before the exam is open', () => {
  const labels = [about(india(23, '10:30')), about(india(23, '09:30')), about(india(22, '12:00'))];
  assert.deepEqual(
    labels.map(({ action, label, urgent }) => [action, label, urgent]),
    [
      ['exam', 'Go to my exam', true],
      ['exam', 'See my exam', true],
      ['exam', 'See my exam', false],
    ]
  );
  assert.match(about(india(23, '10:30'), [TEN], { phone: true }).text, /on your computer/);
});

test('submitted, cancelled and ended exams are ignored, and the nearest is chosen', () => {
  const now = india(23, '10:30');
  const taken = { ...did(0, ALL, 'test'), session_id: '5' };
  assert.equal(about(now, [TEN], { attempts: [taken] }), null);
  assert.equal(about(now, [{ ...TEN, status: 'cancelled' }]), null);
  assert.equal(about(now, [{ ...TEN, status: 'completed' }]), null);
  assert.equal(about(now, []), null);
  const evening = exam(india(23, '20:00'), india(23, '22:00'), { id: 6 });
  assert.match(about(now, [evening, TEN]).text, /open now/);
  assert.match(about(now, [evening, TEN], { attempts: [taken] }).text, /starts at 8:00 pm/);
});

// Built from local hours, because the night is the student's own.
const inHours = (now, from, to = from + 3) =>
  exam(new Date(now.getTime() + from * 3600000), new Date(now.getTime() + to * 3600000));

test('an exam comes before practice, and an urgent one replaces everything', () => {
  const soon = { exams: [inHours(NOW, 0.5)] };
  const days = { exams: [inHours(NOW, 72)] };
  assert.match(says([did(0)]).text, /full test/);
  const asked = (attempts, extra) =>
    personalMessage({ attempts, bands: [], now: NOW, phone: false, ...extra }).text;
  assert.match(asked([did(0)], days), /^Exam on/);
  assert.match(asked([did(0)], {}), /full test/);
  assert.match(reminds(0, [did(2)], days).text, /^Exam on/);
  assert.equal(reminds(2, [did(2)], days).text, says([did(2)]).text);
  assert.match(reminds(16, [did(2)], days).text, /^Exam on/);
  assert.equal(reminds(0, [did(0)], days).title, 'Listening tip');
  for (const turn of [0, 1, 5]) assert.match(reminds(turn, [did(0)], soon).text, /starts soon/);
  assert.equal(reminds(1, [did(0)], soon).onlyWhenAsked, false);
  const hello = greetingMessage({ name: 'Ayush', now: NOW, personal: about(NOW, days.exams) });
  assert.deepEqual([hello.action, hello.label], ['exam', 'See my exam']);
});

test('at night only an exam that is near is mentioned, and only an urgent one repeats', () => {
  const now = new Date(2026, 11, 23, 23);
  assert.match(reminds(3, [did(2)], { now, exams: [inHours(now, 11)] }).text, /Sleep well!$/);
  assert.doesNotMatch(about(now, [inHours(now, 2)]).text, /Sleep/);
  assert.match(reminds(0, [did(2)], { now, exams: [inHours(now, 72)] }).text, /Rest now/);
  assert.match(reminds(0, [did(2)], { now, exams: [inHours(now, 0.5)] }).text, /starts soon/);
  const last = now.getTime() - 3 * 60000;
  assert.equal(isReminderDue(last, now), false);
  assert.equal(isReminderDue(last, now, true), true);
});

test('he says goodbye by the name he greets them with', () => {
  assert.equal(farewellMessage('Ayush Bavisi'), 'Bye, Ayush!');
  assert.equal(farewellMessage('Dr. Shah'), 'Bye, Dr. Shah!');
});

test('practice lines are said in a random order, each of them once', () => {
  const lines = ['a', 'b', 'c', 'd'];
  assert.deepEqual([...shuffled(lines)].sort(), lines);
  assert.deepEqual(
    shuffled(lines, () => 0.99),
    ['d', 'c', 'b', 'a']
  );
  assert.equal(reminds(2, [did(2)], { practiceLines: ['Try this one.'] }).text, 'Try this one.');
});

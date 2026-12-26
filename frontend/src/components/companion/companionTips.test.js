import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseTip, TIPS } from './companionTips.js';

const SECTIONS = ['Listening', 'Reading', 'Writing'];
function give(count, options = {}, heard = []) {
  return Array.from({ length: count }, () => {
    const tip = chooseTip({ heard, sections: SECTIONS, ...options });
    ({ heard } = tip);
    return tip;
  });
}
const texts = (tips) => tips.map(({ text }) => text);
const size = (topics) => topics.reduce((sum, topic) => sum + TIPS[topic].length, 0);
const ALL = size([...SECTIONS, 'Study']);

test('every tip fits his cloud and is there once', () => {
  Object.values(TIPS).forEach((tips) => {
    assert.equal(new Set(tips).size, tips.length);
    tips.forEach((tip) => assert.ok(tip.length <= 100, `${tip.length}: ${tip}`));
  });
});

test('all the tips are given before any comes back, and never one twice in a row', () => {
  for (let run = 0; run < 50; run += 1) {
    const said = texts(give(ALL * 2));
    assert.equal(new Set(said.slice(0, ALL)).size, ALL);
    said.slice(1).forEach((text, i) => assert.notEqual(text, said[i]));
  }
});

test('the order is random, so visits do not begin alike', () => {
  const first = new Set(Array.from({ length: 200 }, () => give(1)[0].text));
  assert.ok(first.size > 15, `only ${first.size} different first tips`);
  const topics = give(12).map(({ topic }) => topic);
  topics.slice(1).forEach((topic, i) => assert.notEqual(topic, topics[i]));
});

test('only the sections asked for are used, and a change of sections repeats nothing', () => {
  const first = give(8, { sections: ['Writing'] });
  first.forEach(({ topic }) => assert.ok(['Writing', 'Study'].includes(topic)));
  const said = texts([...first, ...give(ALL - 8, {}, first[7].heard)]);
  assert.equal(new Set(said).size, ALL);
});

test('with an exam near, every third tip is about it, and fits the day', () => {
  const topics = give(9, { examDays: 3 }).map(({ topic }) => topic);
  topics.forEach((topic, i) => assert.equal(topic === 'Exam', i % 3 === 2));
  const [, , today] = give(3, { examDays: 0 });
  assert.equal(today.title, 'Exam tip');
  assert.doesNotMatch(TIPS.ExamDay.join(' '), /night before|full test/);
});

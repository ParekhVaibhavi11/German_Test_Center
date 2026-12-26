// Drizzle's study tips. Change the wording here; companionTips.test.js checks that each one fits.
export const TIPS = {
  Listening: [
    'Read the questions before the audio starts. Guess what kind of word is missing.',
    'Read the audio instructions for this task before starting.',
    'Check your spelling. A misspelt answer is marked wrong.',
    'Watch the word limit. “No more than two words” means three words is wrong.',
    'Speakers often change their mind. Wait for the final answer.',
    'Listen for plurals. “Book” and “books” are not the same answer.',
    'The words you hear are often different from the words in the question. Listen for the meaning.',
  ],
  Reading: [
    'Do not read every word first. Look at the questions, then find the answers.',
    '“Not Given” means the text does not say. “False” means the text says the opposite.',
    'Use the module timer to plan your time across the reading tasks.',
    'Look for names, dates and numbers. They are quick to find in the text.',
    'Stuck on one question? Move on and come back at the end.',
    'For matching headings, find the main idea of the paragraph, not one matching word.',
    'Copy words exactly as they are in the text, and check the word limit.',
  ],
  Writing: [
    'Read every part of the writing task before you begin.',
    'Plan for five minutes before you write. Your ideas will be clearer.',
    'Follow the word count stated in your German writing task.',
    'Use the required form of address in your letter.',
    'Answer every part of the writing question. Read it twice.',
    'One main idea in each paragraph, with an example to support it.',
    'Keep three minutes at the end to check your grammar and spelling.',
  ],
  Grammar: [
    'Check the article and case of each German noun.',
    'Watch the position of the verb in a German sentence.',
    'Read the complete sentence before choosing an answer.',
  ],
  Study: [
    'Review your mistakes after each German practice.',
    'Look at your mistakes after each test. They show you what to practise next.',
    'A little every day is better than a lot on one day.',
    'Learn new words in a sentence, not alone.',
    'Practise with the clock on. Time is part of the test.',
  ],
  Exam: [
    'Sleep well the night before. A fresh mind reads faster.',
    'Be ready 15 minutes early, so you can start calmly.',
    'Check your headphones and your internet before the exam.',
    'Do one full test before the exam, with no breaks.',
  ],
  ExamDay: [
    'Be ready 15 minutes early, so you can start calmly.',
    'Check your headphones and your internet before the exam.',
  ],
};
const TITLES = { ExamDay: 'Exam tip' };

// A tip at random. `heard` lists the ones already given, the newest last, and none comes back until
// all of those worth giving now have been. `sections` are the ones to talk about, `weakest` comes up
// twice as often, and `examDays` is how far away an exam is, if there is one. The answer carries
// the new `heard`, to be remembered once he has said it.
export function chooseTip({
  heard = [],
  sections,
  weakest = null,
  examDays = null,
  random = Math.random,
}) {
  let topics = [...sections, 'Study'];
  if (examDays !== null && heard.length % 3 === 2) topics = [examDays > 0 ? 'Exam' : 'ExamDay'];
  const all = topics.flatMap((topic) =>
    TIPS[topic].map((text, i) => ({ id: `${topic} ${i}`, topic, text }))
  );
  const last = heard[heard.length - 1];
  let fresh = all.filter(({ id }) => !heard.includes(id));
  let kept = heard;
  if (!fresh.length) {
    fresh = all.filter(({ id }) => id !== last);
    kept = heard.filter((id) => !all.some((tip) => tip.id === id));
  }
  // Another topic than last time, while there is one.
  const others = fresh.filter(({ topic }) => topic !== last?.split(' ')[0]);
  const pool = others.length ? others : fresh;
  const drawn = [...pool, ...pool.filter(({ topic }) => topic === weakest)];
  const { id, topic, text } = drawn[Math.floor(random() * drawn.length)];
  return {
    title: TITLES[topic] ?? `${topic} tip`,
    text,
    topic,
    heard: [...kept, id],
    action: null,
    onlyWhenAsked: false,
  };
}

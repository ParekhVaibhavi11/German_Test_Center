
 // Drizzle's study tips – English and German mix.
 // Each tip is independently displayed in either English or German.

export const TIPS = {
  Listening: [
    'Read the questions before the audio starts. Listen for keywords.',
    'Achte auf Zahlen, Uhrzeiten, Preise und Namen.',
    'Listen carefully for numbers, dates and important details.',
    'Höre aufmerksam zu und warte bis zum Ende.',
    'Missed an answer? Stay calm and focus on the next question.',
    'Achte auf „nicht“ und „kein“, denn sie ändern die Bedeutung.',
    'Match the meaning, even when different words are used.',
    'Konzentriere dich auf die nächste Frage, wenn du etwas verpasst.',
    'Listen for repeated information and important keywords.',
    'Höre genau hin, bevor du deine Antwort auswählst.',
  ],

  Reading: [
    'Read the questions first, then scan the text for answers.',
    'Lies zuerst die Fragen und suche nach wichtigen Schlüsselwörtern.',
    'Pay attention to words like “nicht”, “nur” and “immer”.',
    'Achte besonders auf Namen, Daten und wichtige Informationen.',
    'Skip difficult questions and return to them later.',
    'Lies den ganzen Satz, bevor du eine Antwort auswählst.',
    'Manage your time and attempt every reading question.',
    'Suche im Text nach Hinweisen, die zur Frage passen.',
    'Read signs carefully to understand what is allowed or forbidden.',
    'Überprüfe deine Antworten, bevor die Zeit abläuft.',
  ],

  Writing: [
    'Read every instruction carefully before you start writing.',
    'Schreibe kurze und verständliche Sätze.',
    'Cover all the required points in your email or message.',
    'Achte auf die richtige Anrede: „Sie“ oder „du“.',
    'Stay within the required word limit.',
    'Vergiss nicht, alle drei Stichpunkte zu beantworten.',
    'Use correct sentence structure and verb placement.',
    'Prüfe deine Rechtschreibung und Großschreibung.',
    'Save a few minutes to review your writing.',
    'Beende deine E-Mail mit einer passenden Grußformel.',
  ],

  Grammar: [
    'Check the correct article: der, die or das.',
    'Achte auf Nominativ, Akkusativ und Dativ.',
    'Read the complete sentence before choosing an answer.',
    'Das konjugierte Verb steht im Hauptsatz meistens an zweiter Stelle.',
    'Check verb endings according to the subject.',
    'Lerne neue Nomen immer mit ihrem Artikel.',
    'Pay attention to adjective endings and prepositions.',
    'Achte auf die richtige Konjugation der Verben.',
    'Check whether the sentence needs a definite or indefinite article.',
    'Übe regelmäßig die deutschen Satzstrukturen.',
  ],

  Study: [
    'Review your mistakes after every German practice test.',
    'Übung macht den Meister! Practise German every day.',
    'Learn new vocabulary through short example sentences.',
    'Lerne jeden Tag ein paar neue deutsche Wörter.',
    'Practise with a timer to improve your exam speed.',
    'Wiederhole schwierige Themen regelmäßig.',
    'Consistency is more important than studying for long hours.',
    'Lerne Nomen immer zusammen mit „der“, „die“ oder „das“.',
    'Practise all four modules regularly.',
    'Gib nicht auf! Jeder kleine Schritt bringt dich weiter.',
  ],

  Exam: [
    'Sleep well the night before your examination.',
    'Sei 15 Minuten früher da und beginne ganz ruhig.',
    'Check your headphones, keyboard and internet connection.',
    'Bleib ruhig und lies alle Anweisungen sorgfältig.',
    'Complete a full mock test before your examination.',
    'Vertraue auf deine Vorbereitung und gib dein Bestes.',
  ],

  ExamDay: [
    'Arrive early, stay calm and read every instruction carefully.',
    'Viel Erfolg! Du schaffst das!',
    'Check your headphones and internet before starting.',
    'Konzentriere dich und vertraue auf deine Vorbereitung.',
    'Manage your time and check your answers before submitting.',
    'Atme tief durch und bleib während der Prüfung konzentriert.',
  ],
};

const TITLES = { ExamDay: 'Exam tip' };

// A tip at random. `heard` lists the ones already given, the newest last, and none comes back until
// all of those worth giving now have been. `sections` are the ones to talk about, `weakest` comes up
// twice as often, and `examDays` is how far away an exam is, if there is one. The answer carries
// the new `heard`, to be remembered once it has been said.

export function chooseTip({
  heard = [],
  sections,
  weakest = null,
  examDays = null,
  random = Math.random,
}) {
  let topics = [...sections, 'Study'];

  if (examDays !== null && heard.length % 3 === 2) {
    topics = [examDays > 0 ? 'Exam' : 'ExamDay'];
  }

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
  const others = fresh.filter(
    ({ topic }) => topic !== last?.split(' ')[0]
  );

  const pool = others.length ? others : fresh;
  const drawn = [...pool, ...pool.filter(({ topic }) => topic === weakest)];

  const { id, topic, text } =
    drawn[Math.floor(random() * drawn.length)];

  return {
    title: TITLES[topic] ?? `${topic} tip`,
    text,
    topic,
    heard: [...kept, id],
    action: null,
    onlyWhenAsked: false,
  };
}

import { BookOpenText, Headphones, Layers, Mic, PenLine, SpellCheck } from 'lucide-react';

export const PRACTICE_SECTIONS = [
  {
    key: 'listening',
    title: 'Listening',
    note: 'Listening tests practised on their own.',
  },
  {
    key: 'reading',
    title: 'Reading',
    note: 'Reading tests practised on their own.',
  },
  {
    key: 'grammar',
    title: 'Grammar',
    note: 'Grammar tests practised on their own.',
  },
  {
    key: 'writing',
    title: 'Writing',
    note: 'Writing tests practised on their own.',
  },
  {
    key: 'speaking',
    title: 'Speaking',
    note: 'Speaking assessments and practice marks.',
  },
  {
    key: 'full',
    title: 'Full Practice',
    note: 'Listening, Reading, Grammar and Writing in one sitting, with each score and the overall.',
  },
];

export const SECTION_ICON = {
  listening: Headphones,
  reading: BookOpenText,
  grammar: SpellCheck,
  writing: PenLine,
  speaking: Mic,
  full: Layers,
};

export const PAGE_SIZE = 12;

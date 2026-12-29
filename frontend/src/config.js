import { Headphones, BookOpen, SpellCheck, FileText } from 'lucide-react';

export const BRAND_LOGO = '/assets/bff-logo.png';

export const MODULE_META = {
  listening: {
    Icon: Headphones,
    title: 'Listening',
    subtitle: 'Hören',
    text: '3 parts, 15 questions, supplied audio, image-based choices in Part 1.'
  },
  reading: {
    Icon: BookOpen,
    title: 'Reading',
    subtitle: 'Lesen',
    text: '3 parts, 15 questions, letters, websites, advertisements and notices.'
  },
  grammar: {
    Icon: SpellCheck,
    title: 'Grammar & Vocabulary',
    subtitle: 'Grammatik & Wortschatz',
    text: 'Grammar and vocabulary questions covering forms, cases, word order and expressions.'
  },
  writing: {
    Icon: FileText,
    title: 'Writing',
    subtitle: 'Schreiben',
    text: '2 parts: form completion and a short written message.'
  }
};

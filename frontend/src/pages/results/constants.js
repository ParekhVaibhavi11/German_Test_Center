import { BookOpenText, Headphones, Mic, PenLine, SpellCheck } from 'lucide-react';

export const MODULE_ICON = {
  listening: Headphones,
  reading: BookOpenText,
  grammar: SpellCheck,
  writing: PenLine,
  speaking: Mic,
};

export const MODULE_COLOR = {
  listening: '#4338ca',
  reading: '#15803d',
  grammar: '#0284c7',
  writing: '#b45309',
  speaking: '#7c3aed',
};

export const OBJECTIVE_MODULES = [
  { key: 'listening', label: 'Listening', fullLabel: 'Listening (Hören)' },
  { key: 'reading', label: 'Reading', fullLabel: 'Reading (Lesen)' },
  { key: 'grammar', label: 'Grammar', fullLabel: 'Grammar (Grammatik)' },
];

export const ALL_MODULES = [
  { key: 'listening', label: 'Listening' },
  { key: 'reading', label: 'Reading' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'writing', label: 'Writing' },
  { key: 'speaking', label: 'Speaking' },
];

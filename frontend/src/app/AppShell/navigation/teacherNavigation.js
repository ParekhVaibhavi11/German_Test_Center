import { LayoutGrid, Layers, Users, CalendarClock, BookOpen, Library, ClipboardCheck, FileText, BarChart3, History, User } from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutGrid }],
  },
  {
    label: 'PEOPLE',
    items: [
      { id: 'batches', label: 'My batches', icon: Layers },
      { id: 'students', label: 'My students', icon: Users },
    ],
  },
  {
    label: 'EXAMS',
    items: [
      { id: 'sessions', label: 'Exam sessions', icon: CalendarClock },
      { id: 'library', label: 'Test library', icon: BookOpen },
      { id: 'questions', label: 'Question bank', icon: Library },
      { id: 'writing', label: 'Writing review', icon: ClipboardCheck },
    ],
  },
  {
    label: 'PERFORMANCE',
    items: [
      { id: 'results', label: 'Results', icon: FileText },
      { id: 'analysis', label: 'Analysis', icon: BarChart3 },
    ],
  },
  {
    label: 'PRACTICE',
    items: [{ id: 'history', label: 'Practice history', icon: History }],
  },
  {
    label: 'ACCOUNT',
    items: [{ id: 'profile', label: 'My profile', icon: User }],
  },
];

export const teacherNavigation = {
  basePath: '/teacher',
  roleLabel: 'Teacher',
  defaultSection: 'dashboard',
  backFallback: 'dashboard',
  groups: NAV_GROUPS,
  validSections: NAV_GROUPS.flatMap((group) => group.items.map((item) => item.id)),
};

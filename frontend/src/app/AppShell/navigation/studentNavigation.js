import { LayoutGrid, Layers, BookOpen, CalendarClock, FileText, History, BarChart3, User } from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
      { id: 'courses', label: 'My courses', icon: Layers },
    ],
  },
  {
    label: 'EXAMS',
    items: [
      { id: 'practice', label: 'Practice tests', icon: BookOpen },
      { id: 'assigned', label: 'Assigned exams', icon: CalendarClock },
    ],
  },
  {
    label: 'PERFORMANCE',
    items: [
      { id: 'results', label: 'My results', icon: FileText },
      { id: 'history', label: 'Attempt history', icon: History },
      { id: 'performance', label: 'My performance', icon: BarChart3 },
    ],
  },
  {
    label: 'ACCOUNT',
    items: [{ id: 'profile', label: 'My profile', icon: User }],
  },
];

export const studentNavigation = {
  basePath: '/student',
  roleLabel: 'Student',
  defaultSection: 'dashboard',
  backFallback: 'dashboard',
  groups: NAV_GROUPS,
  validSections: NAV_GROUPS.flatMap((group) => group.items.map((item) => item.id)),
};

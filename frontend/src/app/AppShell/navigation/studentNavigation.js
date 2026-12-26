import { Bell } from 'lucide-react';
import { BookOpen, CalendarClock, FileText, History, BarChart3, User } from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'PRACTICE',
    items: [
      { id: 'practice', label: 'Practice', icon: BookOpen },
      { id: 'history', label: 'Practice history', icon: History },
    ],
  },
  {
    label: 'EXAMS',
    items: [{ id: 'assigned', label: 'Exam sessions', icon: CalendarClock }],
  },
  {
    label: 'PERFORMANCE',
    items: [
      { id: 'results', label: 'Results', icon: FileText },
      { id: 'performance', label: 'Analysis', icon: BarChart3 },
    ],
  },
  { label: 'INBOX', items: [{ id: 'notifications', label: 'Notifications', icon: Bell }] },
  {
    label: 'ACCOUNT',
    items: [{ id: 'profile', label: 'Profile', icon: User }],
  },
];

export const studentNavigation = {
  basePath: '/student',
  roleLabel: 'Student',
  defaultSection: 'practice',
  backFallback: 'practice',
  groups: NAV_GROUPS,
  validSections: NAV_GROUPS.flatMap((group) => group.items.map((item) => item.id)),
};

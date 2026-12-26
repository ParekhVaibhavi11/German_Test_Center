import { Bell } from 'lucide-react';
import {
  Layers,
  Users,
  CalendarClock,
  BookOpen,
  ClipboardCheck,
  FileText,
  BarChart3,
  History,
  User,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'PEOPLE',
    items: [
      { id: 'students', label: 'Students', icon: Users },
      { id: 'batches', label: 'Batches', icon: Layers },
    ],
  },
  {
    label: 'EXAMS',
    items: [
      { id: 'sessions', label: 'Exam sessions', icon: CalendarClock },
      { id: 'library', label: 'Test library', icon: BookOpen },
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
  { label: 'INBOX', items: [{ id: 'notifications', label: 'Notifications', icon: Bell }] },
  {
    label: 'ACCOUNT',
    items: [{ id: 'profile', label: 'Profile', icon: User }],
  },
];

export const teacherNavigation = {
  basePath: '/teacher',
  roleLabel: 'Teacher',
  defaultSection: 'students',
  backFallback: 'students',
  groups: NAV_GROUPS,
  validSections: NAV_GROUPS.flatMap((group) => group.items.map((item) => item.id)),
};

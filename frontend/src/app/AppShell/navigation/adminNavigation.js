import { Bell } from 'lucide-react';
import {
  Users,
  GraduationCap,
  UserRound,
  Layers,
  CalendarClock,
  BookOpen,
  FolderTree,
  FileCheck2,
  BarChart3,
  History,
  User,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'PEOPLE',
    items: [
      { id: 'users', label: 'Users', icon: Users },
      { id: 'teachers', label: 'Teachers', icon: GraduationCap },
      { id: 'students', label: 'Students', icon: UserRound },
      { id: 'batches', label: 'Batches', icon: Layers },
    ],
  },
  {
    label: 'EXAMS',
    items: [
      { id: 'sessions', label: 'Exam sessions', icon: CalendarClock },
      { id: 'library', label: 'Test library', icon: BookOpen },
      { id: 'categories', label: 'Categories', icon: FolderTree },
    ],
  },
  {
    label: 'PERFORMANCE',
    items: [
      { id: 'results', label: 'Results', icon: FileCheck2 },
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

export const adminNavigation = {
  basePath: '/admin',
  roleLabel: 'Admin',
  defaultSection: 'library',
  backFallback: 'users',
  groups: NAV_GROUPS,
  validSections: NAV_GROUPS.flatMap((group) => group.items.map((item) => item.id)),
};

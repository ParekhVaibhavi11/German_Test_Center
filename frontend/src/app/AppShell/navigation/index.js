import { adminNavigation } from './adminNavigation.js';
import { teacherNavigation } from './teacherNavigation.js';
import { studentNavigation } from './studentNavigation.js';
import {
  BarChart3,
  BookOpen,
  GraduationCap,
  Library,
  TrendingUp,
  UserRound,
  Users2,
} from 'lucide-react';

const icons = {
  users: Users2,
  students: GraduationCap,
  library: Library,
  results: BarChart3,
  analysis: TrendingUp,
  profile: UserRound,
  practice: BookOpen,
};
for (const navigation of [adminNavigation, teacherNavigation, studentNavigation]) {
  const inbox = navigation.groups.find((group) => group.label === 'INBOX');
  navigation.groups = navigation.groups.filter((group) => group !== inbox);
  const accountIndex = navigation.groups.findIndex((group) => group.label === 'ACCOUNT');
  navigation.groups.splice(accountIndex, 0, inbox);
  navigation.groups = navigation.groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({ ...item, icon: icons[item.id] || item.icon })),
  }));
}

export function getNavigation(role) {
  switch (role) {
    case 'admin':
      return adminNavigation;
    case 'teacher':
      return teacherNavigation;
    case 'student':
      return studentNavigation;
    default:
      return null;
  }
}

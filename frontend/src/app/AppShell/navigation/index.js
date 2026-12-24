import { adminNavigation } from './adminNavigation.js';
import { teacherNavigation } from './teacherNavigation.js';
import { studentNavigation } from './studentNavigation.js';

export function getNavigation(role) {
  switch (role) {
    case 'admin': return adminNavigation;
    case 'teacher': return teacherNavigation;
    case 'student': return studentNavigation;
    default: return null;
  }
}

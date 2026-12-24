export const USER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'student', label: 'Students' },
  { id: 'teacher', label: 'Teachers' },
  { id: 'admin', label: 'Admins' },
];

export const STATUS_OPTIONS = [
  { value: 'all', label: 'Any status' },
  { value: 'approved', label: 'Active' },
  { value: 'pending', label: 'Pending' },
  { value: 'rejected', label: 'Inactive' },
];

export function formatUserRole(user) {
  if (user.status === 'pending') return 'Pending';
  if (!user.role) return '—';
  return user.role.charAt(0).toUpperCase() + user.role.slice(1);
}

export function userStatusMeta(status) {
  if (status === 'approved') return { cls: 'is-active', label: 'Active' };
  if (status === 'pending') return { cls: 'is-pending', label: 'Pending' };
  return { cls: 'is-inactive', label: 'Inactive' };
}

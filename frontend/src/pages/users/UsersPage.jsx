import * as usersApi from './api/usersApi.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  ShieldAlert,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { isAbortError } from '../../shared/api/errorHandler.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import { formatRelativeActivity } from '../../utils/formatters.js';
import {
  DirectorySearch,
  DirectoryTabs,
  Pagination,
  countText,
} from '../../components/DirectoryUI.jsx';
import BulkUploadUsersModal from './components/BulkUploadUsersModal.jsx';
import CreateUserModal from './components/CreateUserModal.jsx';
import CourseLevelPills, {
  CoursePriorityConflictCard,
  detectCoursePriorityConflict,
  extractUserCourseLevels,
  formatCourseLevelsLabel,
} from './components/CourseLevelPills.jsx';
import Modal from '../../components/common/Modal.jsx';
import UsersTable from './components/UsersTable.jsx';
import { useUsersList } from './hooks/useUsersList.js';
import { STATUS_OPTIONS, USER_TABS } from './constants.js';
import '../../shared/styles/directory.css';

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'U'
  );
}

export default function UsersView({
  refreshKey,
  initialTab = 'all',
  initialBatchId = '',
  onClearBatchFilter,
}) {
  const {
    users,
    setUsers,
    counts,
    onlineCount,
    pagination,
    tab,
    setTab,
    search,
    setSearch,
    debouncedSearch,
    courseFilter,
    setCourseFilter,
    statusFilter,
    setStatusFilter,
    batchFilter,
    setBatchFilter,
    sortConfig,
    toggleSort,
    setPage,
    pageSize,
    setPageSize,
    loading,
    error: listError,
    clearAllFilters,
    reload,
  } = useUsersList({ refreshKey, initialTab, initialBatchId });

  const [batches, setBatches] = useState([]);
  const [removingIds, setRemovingIds] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  useOutsideMenuClose(Boolean(openMenuId), () => setOpenMenuId(null));
  const [showCreate, setShowCreate] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [branches, setBranches] = useState([]);
  const [manageUser, setManageUser] = useState(null);
  const [manageOriginal, setManageOriginal] = useState(null);
  const [manageErrors, setManageErrors] = useState({});
  const [manageConfirmStep, setManageConfirmStep] = useState(false);
  const [manageCoursePriority, setManageCoursePriority] = useState('student');
  const [manageSaving, setManageSaving] = useState(false);
  const manageBodyRef = useRef(null);
  const [batchDropdownOpen, setBatchDropdownOpen] = useState(false);
  const [batchSearch, setBatchSearch] = useState('');
  const debouncedBatchSearch = useDebounce(batchSearch);
  const [pickerBatches, setPickerBatches] = useState([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectSaving, setRejectSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkModal, setBulkModal] = useState(null);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkNotice, setBulkNotice] = useState('');

  useEffect(() => {
    if (!bulkNotice) return undefined;
    const t = setTimeout(() => setBulkNotice(''), 4000);
    return () => clearTimeout(t);
  }, [bulkNotice]);
  const [actionError, setActionError] = useState('');
  const error = actionError || listError;
  const setError = setActionError;

  const loadMeta = useCallback(async () => {
    try {
      const [bData, brData] = await Promise.all([
        usersApi.fetchAdminBatches({ params: { limit: 100 } }),
        usersApi.fetchAdminBranches(),
      ]);
      setBatches(bData.batches || []);
      setBranches(brData.branches || []);
    } catch {
      // meta load errors surfaced if user list fails
    }
  }, []);

  const loadUsers = useCallback(() => {
    reload();
    loadMeta();
  }, [reload, loadMeta]);

  useEffect(() => {
    loadMeta();
    const onFocus = () => {
      reload();
      loadMeta();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
    };
  }, [loadMeta, reload]);

  useEffect(() => {
    if (!batchDropdownOpen) return undefined;
    const controller = new AbortController();
    const term = debouncedBatchSearch.trim();
    setPickerLoading(true);
    usersApi.fetchAdminBatches({
      params: { ...(term ? { search: term } : {}), limit: 50 },
      signal: controller.signal,
      skipCache: true,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setPickerBatches(res.batches || []);
        }
      })
      .catch((err) => {
        if (!isAbortError(err) && !controller.signal.aborted) {
          setPickerBatches([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setPickerLoading(false);
        }
      });
    return () => controller.abort();
  }, [batchDropdownOpen, debouncedBatchSearch]);

  const knownBatchesById = useMemo(() => {
    const map = new Map();
    for (const b of batches) map.set(b.id, b);
    for (const b of pickerBatches) map.set(b.id, b);
    for (const u of users) {
      for (const b of u.batches || []) {
        if (!map.has(b.id)) map.set(b.id, b);
      }
    }
    return map;
  }, [batches, pickerBatches, users]);

  const currentPage = pagination.page;
  const totalPages = pagination.totalPages;
  const from = pagination.total ? (currentPage - 1) * pagination.limit + 1 : 0;
  const to = pagination.total ? from + users.length - 1 : 0;
  const pagedUsers = users;

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visibleIds = useMemo(() => pagedUsers.map((u) => u.id), [pagedUsers]);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));
  const someVisibleSelected = visibleIds.some((id) => selectedSet.has(id)) && !allVisibleSelected;

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const userQuickSelectOptions = [
    { id: 'all', label: 'All', onSelect: () => setSelectedIds(visibleIds) },
    { id: 'none', label: 'None', onSelect: () => setSelectedIds([]) },
    {
      id: 'pending',
      label: 'Pending',
      onSelect: () =>
        setSelectedIds(pagedUsers.filter((u) => u.status === 'pending').map((u) => u.id)),
    },
    {
      id: 'approved',
      label: 'Approved',
      onSelect: () =>
        setSelectedIds(pagedUsers.filter((u) => u.status === 'approved').map((u) => u.id)),
    },
    {
      id: 'student',
      label: 'Students',
      onSelect: () =>
        setSelectedIds(pagedUsers.filter((u) => u.role === 'student').map((u) => u.id)),
    },
    {
      id: 'teacher',
      label: 'Teachers',
      onSelect: () =>
        setSelectedIds(pagedUsers.filter((u) => u.role === 'teacher').map((u) => u.id)),
    },
  ];

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (!bulkModal || selectedIds.length === 0) return;

    if (!bulkModal.confirmStep) {
      if (
        bulkModal.action === 'assign_batches' &&
        (!bulkModal.batchIds || bulkModal.batchIds.length === 0)
      ) {
        setError('Select at least one batch.');
        return;
      }
      setError('');
      setBulkModal({ ...bulkModal, confirmStep: true });
      return;
    }

    setBulkSaving(true);
    setError('');
    setBulkNotice('');
    try {
      const res = await usersApi.bulkUserAction({
        userIds: selectedIds,
        action: bulkModal.action,
        role: bulkModal.role,
        courseLevel: bulkModal.courseLevel,
        batchIds: bulkModal.batchIds,
        mode: bulkModal.mode,
        reason: bulkModal.reason,
        coursePriority: bulkModal.coursePriority || 'student',
      });
      const okCount = res.summary?.succeeded ?? 0;
      const failCount = res.summary?.failed ?? 0;
      const skippedSuffix = failCount > 0 ? ` · ${failCount} skipped` : '';
      const noun = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
      let summaryText = `Updated ${noun(okCount, 'user')}`;
      if (bulkModal.action === 'approve') {
        summaryText = `Approved ${noun(okCount, 'user')}`;
      } else if (bulkModal.action === 'assign_batches') {
        summaryText = `${bulkModal.mode === 'replace' ? 'Replaced batches for' : 'Assigned batches to'} ${noun(okCount, 'user')}`;
      } else if (bulkModal.action === 'set_course') {
        summaryText = `Updated course for ${noun(okCount, 'student')}`;
      } else if (bulkModal.action === 'reject') {
        summaryText = `Deactivated ${noun(okCount, 'user')}`;
      }
      setBulkNotice(`${summaryText}${skippedSuffix}`);
      setBulkModal(null);
      setSelectedIds([]);
      await loadUsers();
    } catch (err) {
      setError(err.message || 'Bulk action failed');
    } finally {
      setBulkSaving(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadUsers();
  };

  const matchesActiveTab = (u) => {
    if (tab === 'pending') return u.status === 'pending';
    if (['student', 'teacher', 'admin'].includes(tab))
      return u.role === tab && u.status !== 'pending';
    return true;
  };

  const applyRowUpdate = (userId, patch) => {
    const target = users.find((u) => u.id === userId);
    const updated = target ? { ...target, ...patch } : null;
    if (updated && !matchesActiveTab(updated)) {
      setRemovingIds((prev) => [...prev, userId]);
      setTimeout(() => {
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        setRemovingIds((prev) => prev.filter((id) => id !== userId));
      }, 250);
    } else {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...patch } : u)));
    }
  };

  const handleStatusChange = async (userId, status, role, courseLevel) => {
    setOpenMenuId(null);
    const body = { status };
    if (role !== undefined) {
      body.role = role;
    }
    if (courseLevel !== undefined) {
      body.courseLevel = courseLevel || null;
    }
    const res = await usersApi.updateUserStatus(userId, body);
    applyRowUpdate(userId, {
      status,
      ...(res?.user?.role ? { role: res.user.role } : {}),
      ...(res?.user?.course_level !== undefined ? { course_level: res.user.course_level } : {}),
    });
    loadUsers();
  };

  const handleConfirmApprove = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;
    if (!approveTarget.confirmStep) {
      setApproveTarget((prev) => ({ ...prev, confirmStep: true }));
      return;
    }
    setError('');
    try {
      await handleStatusChange(
        approveTarget.user.id,
        'approved',
        approveTarget.role,
        approveTarget.role === 'student' ? approveTarget.courseLevel : null
      );
      setApproveTarget(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRoleChange = async (userId, role) => {
    setOpenMenuId(null);
    await usersApi.updateUserRole(userId, { role });
    applyRowUpdate(userId, { role, status: 'approved' });
    loadUsers();
  };

  const openManageModal = (u) => {
    setOpenMenuId(null);
    const initial = {
      id: u.id,
      name: u.name || '',
      username: u.username || '',
      email: u.email || '',
      mobile: u.mobile || '',
      qualification: u.qualification || '',
      address: u.address || '',
      subject: u.subject || '',
      role: u.role || 'student',
      courseLevel: u.course_level || '',
      courseLevels: extractUserCourseLevels(u),
      status: u.status || 'approved',
      batchIds: (u.batches || []).map((b) => b.id),
      roleChangeReason: '',
      batchChangeReason: '',
    };
    setManageOriginal({
      ...initial,
      lastRoleChangeReason: u.role_change_reason || '',
      lastRoleChangedAt: u.role_changed_at || null,
    });
    setManageUser(initial);
    setManageErrors({});
    setManageConfirmStep(false);
    setManageCoursePriority('student');
    setBatchDropdownOpen(false);
    setBatchSearch('');
  };

  const closeManageModal = () => {
    if (manageSaving) return;
    setManageUser(null);
    setManageOriginal(null);
    setManageErrors({});
    setManageConfirmStep(false);
    setManageCoursePriority('student');
    setBatchDropdownOpen(false);
    setBatchSearch('');
  };

  const manageCourseConflict = useMemo(() => {
    if (!manageUser || manageUser.role !== 'student') {
      return { hasConflict: false, studentLevels: [], batchLevels: [] };
    }
    const assignedBatches = manageUser.batchIds
      .map((id) => knownBatchesById.get(id))
      .filter(Boolean);
    return detectCoursePriorityConflict(manageUser.courseLevels, assignedBatches);
  }, [manageUser, knownBatchesById]);

  const bulkCourseConflict = useMemo(() => {
    if (!bulkModal || bulkModal.action !== 'assign_batches') {
      return { hasConflict: false, studentLevels: [], batchLevels: [], affectedCount: 0 };
    }
    const targetBatches = (bulkModal.batchIds || [])
      .map((id) => knownBatchesById.get(id))
      .filter(Boolean);
    const selectedStudents = users.filter(
      (u) => selectedSet.has(u.id) && u.role === 'student'
    );
    const conflictingStudents = [];
    const allStudentLevels = new Set();
    const allBatchLevels = new Set();
    for (const s of selectedStudents) {
      const sLevels = extractUserCourseLevels(s);
      if (sLevels.length === 0) continue;
      const effectiveBatches =
        bulkModal.mode === 'replace'
          ? targetBatches
          : [...(s.batches || []), ...targetBatches];
      const check = detectCoursePriorityConflict(sLevels, effectiveBatches);
      if (check.hasConflict) {
        conflictingStudents.push(s);
        check.studentLevels.forEach((l) => allStudentLevels.add(l));
        check.batchLevels.forEach((l) => allBatchLevels.add(l));
      }
    }
    return {
      hasConflict: conflictingStudents.length > 0,
      studentLevels: [...allStudentLevels].sort(),
      batchLevels: [...allBatchLevels].sort(),
      affectedCount: conflictingStudents.length,
    };
  }, [bulkModal, users, selectedSet, knownBatchesById]);

  const isBatchChanged = useMemo(() => {
    if (!manageOriginal || !manageUser) return false;
    const orig = [...manageOriginal.batchIds].sort((a, b) => a - b);
    const next = [...manageUser.batchIds].sort((a, b) => a - b);
    return JSON.stringify(orig) !== JSON.stringify(next);
  }, [manageOriginal, manageUser]);

  const isStudentTeacherSwitch = Boolean(
    manageOriginal &&
    manageUser &&
    ((manageOriginal.role === 'student' && manageUser.role === 'teacher') ||
      (manageOriginal.role === 'teacher' && manageUser.role === 'student'))
  );

  const manageChanges = useMemo(() => {
    if (!manageOriginal || !manageUser) return [];
    const diffs = [];
    const check = (label, a, b) => {
      const va = String(a || '').trim();
      const vb = String(b || '').trim();
      if (va !== vb) diffs.push({ label, from: va || '—', to: vb || '—' });
    };
    check('Full Name', manageOriginal.name, manageUser.name);
    check('Username', manageOriginal.username.toLowerCase(), manageUser.username.toLowerCase());
    check('Email', manageOriginal.email.toLowerCase(), manageUser.email.toLowerCase());
    check('Mobile Number', manageOriginal.mobile, manageUser.mobile);
    check('Role', manageOriginal.role, manageUser.role);
    check('Status', manageOriginal.status, manageUser.status);
    if (manageUser.role === 'student' || manageOriginal.role === 'student') {
      const origCourse =
        manageOriginal.role === 'student'
          ? formatCourseLevelsLabel(manageOriginal.courseLevels)
          : '—';
      const nextCourse =
        manageUser.role === 'student'
          ? formatCourseLevelsLabel(manageUser.courseLevels)
          : '—';
      if (origCourse !== nextCourse)
        diffs.push({ label: 'Student Course', from: origCourse, to: nextCourse });
    }
    check('Qualification', manageOriginal.qualification, manageUser.qualification);
    check('Subject', manageOriginal.subject, manageUser.subject);
    check('Address', manageOriginal.address, manageUser.address);

    const origBatchIds = [...manageOriginal.batchIds].sort((x, y) => x - y);
    const nextBatchIds = [...manageUser.batchIds].sort((x, y) => x - y);
    if (JSON.stringify(origBatchIds) !== JSON.stringify(nextBatchIds)) {
      const formatBatches = (ids) =>
        ids.length
          ? ids.map((id) => batches.find((b) => b.id === id)?.name || `#${id}`).join(', ')
          : 'None';
      diffs.push({
        label: 'Assigned Batches',
        from: formatBatches(origBatchIds),
        to: formatBatches(nextBatchIds),
      });
    }
    return diffs;
  }, [manageOriginal, manageUser, batches]);

  const validateManageForm = () => {
    const errs = {};
    const trimmedName = (manageUser.name || '').trim();
    const trimmedUsername = (manageUser.username || '').trim();
    const trimmedEmail = (manageUser.email || '').trim();
    const trimmedMobile = (manageUser.mobile || '').trim();

    if (trimmedName.length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (trimmedUsername.length < 2 || !/^[a-zA-Z0-9._-]+$/.test(trimmedUsername)) {
      errs.username = 'Username must be 2+ chars (letters, numbers, ., _, -).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errs.email = 'Enter a valid email address.';
    }
    if (trimmedMobile && !/^\d{10}$/.test(trimmedMobile)) {
      errs.mobile = 'Mobile number must be exactly 10 digits.';
    }
    if (isStudentTeacherSwitch && (manageUser.roleChangeReason || '').trim().length < 5) {
      errs.roleChangeReason =
        'Please enter a reason (min 5 characters) for switching between Student and Teacher.';
    }
    if (isBatchChanged && (manageUser.batchChangeReason || '').trim().length < 5) {
      errs.batchChangeReason =
        'Please enter a reason (min 5 characters) for changing assigned batches.';
    }
    return errs;
  };

  const handleSaveManage = async (e) => {
    e.preventDefault();
    if (!manageUser) return;
    setError('');

    const errs = validateManageForm();
    if (Object.keys(errs).length > 0) {
      setManageErrors({ ...errs, _form: Object.values(errs)[0] });
      setManageConfirmStep(false);
      manageBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (manageChanges.length === 0) {
      setManageErrors({ _form: 'No changes to save.' });
      return;
    }

    if (!manageConfirmStep) {
      setManageErrors({});
      setManageConfirmStep(true);
      return;
    }

    setManageSaving(true);
    try {
      const effectiveCourseLevels =
        manageUser.role !== 'student'
          ? []
          : manageCourseConflict.hasConflict && manageCoursePriority === 'batch'
            ? []
            : manageUser.courseLevels;
      const payload = {
        ...manageUser,
        name: manageUser.name.trim(),
        username: manageUser.username.trim().toLowerCase(),
        email: manageUser.email.trim().toLowerCase(),
        mobile: manageUser.mobile.trim(),
        courseLevels: effectiveCourseLevels,
        courseLevel: effectiveCourseLevels[0] || '',
        roleChangeReason: isStudentTeacherSwitch ? manageUser.roleChangeReason.trim() : undefined,
        batchChangeReason: isBatchChanged ? manageUser.batchChangeReason.trim() : undefined,
      };
      const res = await usersApi.updateUser(manageUser.id, payload);
      const updatedBatches = batches.filter((b) => manageUser.batchIds.includes(b.id));
      applyRowUpdate(manageUser.id, { ...res.user, batches: updatedBatches });
      setManageUser(null);
      setManageOriginal(null);
      setManageErrors({});
      setManageConfirmStep(false);
      loadUsers();
    } catch (err) {
      setManageErrors({ _form: err.message || 'Failed to save changes.' });
      setManageConfirmStep(false);
      manageBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setManageSaving(false);
    }
  };

  const toggleManageBatch = (batchId) => {
    setManageUser((prev) => {
      const exists = prev.batchIds.includes(batchId);
      return {
        ...prev,
        batchIds: exists
          ? prev.batchIds.filter((id) => id !== batchId)
          : [...prev.batchIds, batchId],
      };
    });
  };

  const exportCsv = () => {
    const headers = ['Name', 'Username', 'Email', 'Mobile', 'Role', 'Status', 'Last Activity'];
    const rows = users.map((u) => [
      u.name,
      u.username || '',
      u.email,
      u.mobile || '',
      u.role,
      u.status,
      u.is_online ? 'Online now' : formatRelativeActivity(u.last_activity_at),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bff-users.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabCounts = {
    all: counts.total,
    pending: counts.pending,
    student: counts.students,
    teacher: counts.teachers,
    admin: counts.admins,
  };

  return (
    <section className="ud">
      <header className="ud-head">
        <div>
          <h2 className="ud-title">Users</h2>
          <p className="ud-sub">
            {countText(counts.total, 'user')} · {countText(counts.students, 'student')} ·{' '}
            {countText(counts.teachers, 'teacher')} · {countText(counts.admins, 'admin')}
            {counts.pending > 0 && ` · ${counts.pending} pending`}
            {' · '}
            <span className="ud-online-count">{onlineCount} online now</span>
          </p>
        </div>
        <div className="ud-head-actions">
          <button type="button" className="ud-secondary-btn" onClick={exportCsv}>
            <FileSpreadsheet size={16} />
            Export to Excel
          </button>
          <button
            type="button"
            className="portal-btn-outline"
            onClick={() => setShowBulkUpload(true)}
          >
            <Upload size={15} />
            Bulk Upload
          </button>
          <button
            type="button"
            className="ud-create"
            onClick={() => setShowCreate(true)}
          >
            <UserPlus size={16} />
            Create user
          </button>
        </div>
      </header>

      <DirectoryTabs
        tabs={USER_TABS}
        current={tab}
        counts={tabCounts}
        onPick={setTab}
        ariaLabel="Filter users by role"
      />

      <div className="ud-filters">
        <DirectorySearch value={search} onChange={setSearch} placeholder="Search name or email" />

        <label className="ud-filter-label">
          <span>Batch</span>
          <select
            className="ud-select"
            value={batchFilter}
            onChange={(e) => {
              setBatchFilter(e.target.value);
              if (!e.target.value) onClearBatchFilter?.();
            }}
          >
            <option value="">All batches</option>
            {batches.map((b) => (
              <option key={b.id} value={String(b.id)}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        <label className="ud-filter-label">
          <span>Status</span>
          <select
            className="ud-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {(search || batchFilter || statusFilter !== 'all' || courseFilter !== 'all') && (
          <button
            type="button"
            className="ud-clear"
            onClick={() => {
              clearAllFilters();
              onClearBatchFilter?.();
            }}
          >
            Clear all filters
          </button>
        )}
      </div>

      {error && (
        <p className="ud-error" role="alert">
          {error}
        </p>
      )}
      {bulkNotice && (
        <div className="portal-alert portal-alert-success" style={{ margin: '12px 22px 0' }}>
          {bulkNotice}
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="ud-bulk-bar">
          <div className="ud-bulk-left">
            <span>{selectedIds.length} selected</span>
            {!allVisibleSelected && visibleIds.length > 0 && (
              <button
                type="button"
                className="portal-btn-outline"
                style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                onClick={() => setSelectedIds(Array.from(new Set([...selectedIds, ...visibleIds])))}
              >
                Select all ({visibleIds.length})
              </button>
            )}
            <button
              type="button"
              className="portal-btn-outline"
              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
              onClick={() => setSelectedIds([])}
            >
              Clear
            </button>
          </div>
          <div className="ud-bulk-actions">
            <button
              type="button"
              className="portal-btn-primary"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() =>
                setBulkModal({
                  action: 'approve',
                  role: 'student',
                  courseLevel: 'A1',
                })
              }
            >
              <Check size={14} /> Approve
            </button>
            <button
              type="button"
              className="portal-btn-outline"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() =>
                setBulkModal({
                  action: 'assign_batches',
                  batchIds: [],
                  mode: 'add',
                  reason: '',
                })
              }
            >
              Assign Batches
            </button>
            <button
              type="button"
              className="portal-btn-outline"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() =>
                setBulkModal({
                  action: 'set_course',
                  courseLevel: 'A1',
                })
              }
            >
              Set Course
            </button>
            <button
              type="button"
              className="portal-btn-outline"
              style={{
                padding: '6px 12px',
                fontSize: '0.8rem',
                color: 'var(--color-danger)',
                borderColor: 'rgba(215,0,21,0.25)',
              }}
              onClick={() => setBulkModal({ action: 'reject' })}
            >
              Reject / Deactivate
            </button>
          </div>
        </div>
      )}

      <UsersTable
        rows={pagedUsers}
        loading={loading}
        search={debouncedSearch}
        showActivity={tab === 'student'}
        batchLabel={tab === 'teacher' ? 'Assigned batches' : 'Batch'}
        selectedSet={selectedSet}
        allVisibleSelected={allVisibleSelected}
        someVisibleSelected={someVisibleSelected}
        onToggleAll={toggleSelectAll}
        onToggleOne={toggleSelectOne}
        quickSelectOptions={userQuickSelectOptions}
        removingIds={removingIds}
        openMenuId={openMenuId}
        setOpenMenuId={setOpenMenuId}
        onManage={openManageModal}
        onApprove={(u) =>
          setApproveTarget({
            user: u,
            role: u.role === 'teacher' ? 'teacher' : 'student',
            courseLevel: u.course_level || 'A1',
            confirmStep: false,
          })
        }
        onReject={(u) => setRejectTarget(u)}
      />

      <Pagination
        page={currentPage}
        pages={totalPages}
        total={pagination.total}
        pageSize={pageSize}
        from={from}
        to={to}
        noun="users"
        loading={loading}
        onPage={setPage}
        onPageSize={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      {manageUser && (
        <div className="portal-modal-backdrop" onClick={closeManageModal}>
          <div className="portal-modal manage-modal" onClick={(e) => e.stopPropagation()}>
            {/* Fixed Modal Header */}
            <div className="manage-modal-header">
              <div className="manage-modal-user">
                <div className="manage-modal-avatar">{getInitials(manageUser.name)}</div>
                <div style={{ minWidth: 0 }}>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: '1.06rem',
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {manageConfirmStep
                      ? 'Confirm Changes'
                      : `Manage User — ${manageUser.name || 'User'}`}
                  </h3>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                      marginTop: 2,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {manageUser.email}
                  </div>
                </div>
              </div>

              <div className="manage-modal-header-right">
                <span className={`portal-badge role-${manageUser.role}`}>{manageUser.role}</span>
                <span className={`portal-badge status-${manageUser.status}`}>
                  {manageUser.status}
                </span>
                <button
                  type="button"
                  className="manage-modal-close"
                  onClick={closeManageModal}
                  aria-label="Close modal"
                  disabled={manageSaving}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveManage} className="manage-modal-form" noValidate>
              <div className="manage-modal-body" ref={manageBodyRef}>
                {manageOriginal?.lastRoleChangeReason && !manageConfirmStep && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.82rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>
                      Admin Only — Last Role Change Reason:
                    </strong>{' '}
                    {manageOriginal.lastRoleChangeReason}
                    {manageOriginal.lastRoleChangedAt && (
                      <span style={{ marginLeft: 6, color: 'var(--text-muted)' }}>
                        (
                        {new Date(manageOriginal.lastRoleChangedAt).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                        )
                      </span>
                    )}
                  </div>
                )}

                {manageErrors._form && (
                  <div className="portal-alert-error">{manageErrors._form}</div>
                )}

                {!manageConfirmStep ? (
                  <>
                    {/* Identity & Contact */}
                    <div className="manage-modal-section">
                      <div className="manage-modal-section-title">Identity &amp; Contact</div>
                      <div className="manage-modal-grid">
                        <div className="auth-field">
                          <label>Full Name *</label>
                          <input
                            className="auth-input"
                            required
                            value={manageUser.name}
                            onChange={(e) => {
                              setManageUser({ ...manageUser, name: e.target.value });
                              setManageErrors((p) => ({ ...p, name: '', _form: '' }));
                            }}
                          />
                          {manageErrors.name && (
                            <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                              {manageErrors.name}
                            </div>
                          )}
                        </div>
                        <div className="auth-field">
                          <label>Username *</label>
                          <input
                            className="auth-input"
                            required
                            value={manageUser.username}
                            onChange={(e) => {
                              setManageUser({ ...manageUser, username: e.target.value });
                              setManageErrors((p) => ({ ...p, username: '', _form: '' }));
                            }}
                          />
                          {manageErrors.username && (
                            <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                              {manageErrors.username}
                            </div>
                          )}
                        </div>
                        <div className="auth-field">
                          <label>Email *</label>
                          <input
                            className="auth-input"
                            type="email"
                            required
                            value={manageUser.email}
                            onChange={(e) => {
                              setManageUser({ ...manageUser, email: e.target.value });
                              setManageErrors((p) => ({ ...p, email: '', _form: '' }));
                            }}
                          />
                          {manageErrors.email && (
                            <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                              {manageErrors.email}
                            </div>
                          )}
                        </div>
                        <div className="auth-field">
                          <label>Mobile Number (10 digits)</label>
                          <input
                            className="auth-input"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="e.g. 9876543210"
                            value={manageUser.mobile}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                              setManageUser({ ...manageUser, mobile: digits });
                              setManageErrors((p) => ({ ...p, mobile: '', _form: '' }));
                            }}
                          />
                          {manageErrors.mobile && (
                            <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                              {manageErrors.mobile}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Role & Academic Details */}
                    <div className="manage-modal-section">
                      <div className="manage-modal-section-title">Role &amp; Academic Details</div>
                      <div className="manage-modal-grid">
                        <div className="auth-field">
                          <label>Role</label>
                          <select
                            className="auth-input"
                            value={manageUser.role}
                            onChange={(e) => {
                              setManageUser({ ...manageUser, role: e.target.value });
                              setManageErrors((p) => ({ ...p, roleChangeReason: '', _form: '' }));
                            }}
                          >
                            <option value="student">Student</option>
                            <option value="teacher">Teacher</option>
                            <option value="admin">Admin</option>
                          </select>
                        </div>
                        <div className="auth-field">
                          <label>Status</label>
                          <select
                            className="auth-input"
                            value={manageUser.status}
                            onChange={(e) => {
                              setManageUser({ ...manageUser, status: e.target.value });
                              setManageErrors((p) => ({ ...p, _form: '' }));
                            }}
                          >
                            <option value="approved">Approved</option>
                            <option value="pending">Pending</option>
                            <option value="rejected">Rejected / Deactivated</option>
                          </select>
                        </div>
                        <div className="auth-field">
                          <label>Qualification</label>
                          <input
                            className="auth-input"
                            placeholder="e.g. MA German / Graduate"
                            value={manageUser.qualification}
                            onChange={(e) =>
                              setManageUser({ ...manageUser, qualification: e.target.value })
                            }
                          />
                        </div>
                        {manageUser.role === 'student' && (
                          <div className="auth-field manage-modal-full">
                            <label>Student Courses (Priority over Batch)</label>
                            <CourseLevelPills
                              value={manageUser.courseLevels}
                              onChange={(levels) =>
                                setManageUser({ ...manageUser, courseLevels: levels })
                              }
                            />
                          </div>
                        )}
                        {manageUser.role === 'teacher' && (
                          <div className="auth-field">
                            <label>Subject</label>
                            <input
                              className="auth-input"
                              placeholder="e.g. German A1 & A2"
                              value={manageUser.subject}
                              onChange={(e) =>
                                setManageUser({ ...manageUser, subject: e.target.value })
                              }
                            />
                          </div>
                        )}
                        <div className="auth-field manage-modal-full">
                          <label>Address</label>
                          <input
                            className="auth-input"
                            placeholder="Full address"
                            value={manageUser.address}
                            onChange={(e) =>
                              setManageUser({ ...manageUser, address: e.target.value })
                            }
                          />
                        </div>
                      </div>

                      {manageCourseConflict.hasConflict && (
                      <CoursePriorityConflictCard
                        studentLevels={manageCourseConflict.studentLevels}
                        batchLevels={manageCourseConflict.batchLevels}
                        priority={manageCoursePriority}
                        onChange={setManageCoursePriority}
                        subjectLabel={manageOriginal?.name || 'This student'}
                      />
                    )}

                    {isStudentTeacherSwitch && (
                        <div
                          style={{
                            marginTop: 14,
                            padding: 12,
                            borderRadius: 10,
                            border: '1px solid #f59e0b',
                            background: 'rgba(245, 158, 11, 0.08)',
                          }}
                        >
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              fontWeight: 600,
                              fontSize: '0.84rem',
                              color: 'var(--text-primary)',
                              marginBottom: 6,
                            }}
                          >
                            <ShieldAlert size={15} color="#d97706" />
                            Reason for Role Change ({manageOriginal.role} → {manageUser.role}) *
                            (Visible to Admin Only)
                          </label>
                          <textarea
                            className="auth-input"
                            rows={2}
                            required
                            placeholder="Explain why this user is switching between Student and Teacher..."
                            value={manageUser.roleChangeReason}
                            onChange={(e) => {
                              setManageUser({ ...manageUser, roleChangeReason: e.target.value });
                              setManageErrors((p) => ({ ...p, roleChangeReason: '', _form: '' }));
                            }}
                            style={{ resize: 'vertical', minHeight: 62 }}
                          />
                          {manageErrors.roleChangeReason && (
                            <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                              {manageErrors.roleChangeReason}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Assigned Batches */}
                    <div className="manage-modal-section">
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 12,
                        }}
                      >
                        <span className="manage-modal-section-title" style={{ marginBottom: 0 }}>
                          Assigned Batches
                        </span>
                        <span
                          style={{
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            color: 'var(--accent-blue)',
                          }}
                        >
                          {manageUser.batchIds.length} selected
                        </span>
                      </div>

                      {manageUser.batchIds.length > 0 && (
                        <div className="manage-batch-chips">
                          {manageUser.batchIds.map((bId) => {
                            const b = knownBatchesById.get(bId);
                            if (!b) return null;
                            return (
                              <span key={b.id} className="manage-batch-chip">
                                <span>
                                  {b.name} ({b.level})
                                </span>
                                <button
                                  type="button"
                                  className="manage-batch-chip-remove"
                                  onClick={() => toggleManageBatch(b.id)}
                                  title={`Remove ${b.name}`}
                                  aria-label={`Remove ${b.name}`}
                                >
                                  <X size={11} />
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}

                      <div className="manage-batch-dropdown-wrap">
                        <button
                          type="button"
                          className="manage-batch-trigger"
                          onClick={() => setBatchDropdownOpen((o) => !o)}
                        >
                          <span>
                            {manageUser.batchIds.length > 0
                              ? 'Add or remove batches...'
                              : 'Select batches from dropdown...'}
                          </span>
                          <ChevronDown
                            size={16}
                            style={{
                              transform: batchDropdownOpen ? 'rotate(180deg)' : 'none',
                              transition: 'transform 0.15s ease',
                            }}
                          />
                        </button>

                        {batchDropdownOpen && (
                          <div className="manage-batch-dropdown-menu">
                            <div
                              style={{ padding: 8, borderBottom: '1px solid var(--border-subtle)' }}
                            >
                              <input
                                className="auth-input"
                                placeholder="Search batches..."
                                value={batchSearch}
                                onChange={(e) => setBatchSearch(e.target.value)}
                                style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                              />
                            </div>
                            <div className="manage-batch-dropdown-list">
                              {pickerLoading ? (
                                <div
                                  style={{
                                    padding: '10px 12px',
                                    fontSize: '0.82rem',
                                    color: 'var(--text-muted)',
                                  }}
                                >
                                  Searching batches...
                                </div>
                              ) : pickerBatches.length === 0 ? (
                                <div
                                  style={{
                                    padding: '10px 12px',
                                    fontSize: '0.82rem',
                                    color: 'var(--text-muted)',
                                  }}
                                >
                                  No matching batches
                                </div>
                              ) : (
                                pickerBatches.map((b) => {
                                  const selected = manageUser.batchIds.includes(b.id);
                                  return (
                                    <button
                                      key={b.id}
                                      type="button"
                                      className={`manage-batch-option ${selected ? 'selected' : ''}`}
                                      onClick={() => {
                                        toggleManageBatch(b.id);
                                        setManageErrors((p) => ({
                                          ...p,
                                          batchChangeReason: '',
                                          _form: '',
                                        }));
                                      }}
                                    >
                                      <span>
                                        {b.name} ({b.level})
                                      </span>
                                      {selected && <Check size={15} />}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {isBatchChanged && (
                        <div
                          style={{
                            marginTop: 12,
                            padding: 12,
                            borderRadius: 10,
                            border: '1px solid var(--accent-blue)',
                            background: 'rgba(37, 99, 235, 0.06)',
                          }}
                        >
                          <label
                            style={{
                              display: 'block',
                              fontWeight: 600,
                              fontSize: '0.84rem',
                              color: 'var(--text-primary)',
                              marginBottom: 6,
                            }}
                          >
                            Reason for Batch Change * (Sent to Student &amp; Teacher in
                            Notification)
                          </label>
                          <textarea
                            className="auth-input"
                            rows={2}
                            required
                            placeholder="Explain why the assigned batches are being changed..."
                            value={manageUser.batchChangeReason}
                            onChange={(e) => {
                              setManageUser({ ...manageUser, batchChangeReason: e.target.value });
                              setManageErrors((p) => ({ ...p, batchChangeReason: '', _form: '' }));
                            }}
                            style={{ resize: 'vertical', minHeight: 62 }}
                          />
                          {manageErrors.batchChangeReason && (
                            <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                              {manageErrors.batchChangeReason}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        color: 'var(--text-primary)',
                        marginBottom: 6,
                      }}
                    >
                      <CheckCircle2 size={18} color="var(--accent-blue)" />
                      Are you sure you want to save these changes?
                    </div>
                    <p
                      style={{
                        margin: '0 0 12px 0',
                        fontSize: '0.84rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Review the updates below for <strong>{manageOriginal?.name}</strong> before
                      applying them:
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {manageChanges.map((ch) => (
                        <div key={ch.label} className="manage-modal-diff-row">
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {ch.label}
                          </span>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              color: 'var(--text-secondary)',
                              flexWrap: 'wrap',
                            }}
                          >
                            <span style={{ textDecoration: 'line-through', opacity: 0.7 }}>
                              {ch.from}
                            </span>
                            <ArrowRight size={13} />
                            <strong style={{ color: 'var(--accent-blue)' }}>{ch.to}</strong>
                          </span>
                        </div>
                      ))}
                    </div>

                    {manageCourseConflict.hasConflict && (
                      <CoursePriorityConflictCard
                        studentLevels={manageCourseConflict.studentLevels}
                        batchLevels={manageCourseConflict.batchLevels}
                        priority={manageCoursePriority}
                        onChange={setManageCoursePriority}
                        subjectLabel={manageOriginal?.name || 'This student'}
                      />
                    )}

                    {isStudentTeacherSwitch && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid #f59e0b',
                          background: 'rgba(245, 158, 11, 0.08)',
                          fontSize: '0.83rem',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <strong>Role Change Reason (Admin Only):</strong>{' '}
                        {manageUser.roleChangeReason.trim()}
                      </div>
                    )}

                    {isBatchChanged && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid var(--accent-blue)',
                          background: 'rgba(37, 99, 235, 0.06)',
                          fontSize: '0.83rem',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <strong>Batch Change Reason (Notified to Student &amp; Teacher):</strong>{' '}
                        {manageUser.batchChangeReason.trim()}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Fixed Modal Footer */}
              <div className="manage-modal-footer">
                {!manageConfirmStep ? (
                  <>
                    <button type="button" className="portal-btn-outline" onClick={closeManageModal}>
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="portal-btn-primary"
                      disabled={manageChanges.length === 0}
                    >
                      Save Changes
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="portal-btn-outline"
                      onClick={() => setManageConfirmStep(false)}
                      disabled={manageSaving}
                    >
                      Back to Edit
                    </button>
                    <button type="submit" className="portal-btn-primary" disabled={manageSaving}>
                      {manageSaving ? 'Saving...' : 'Yes, Save Changes'}
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      <CreateUserModal
        isOpen={showCreate}
        mode="admin"
        branches={branches}
        onClose={() => setShowCreate(false)}
        onSuccess={loadUsers}
      />

      <Modal
        open={Boolean(rejectTarget)}
        portal
        title="Deactivate user?"
        onClose={rejectSaving ? undefined : () => setRejectTarget(null)}
      >
        {rejectTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Are you sure you want to deactivate{' '}
              <strong>{rejectTarget.name || rejectTarget.username}</strong>? They will no longer be
              able to log in until reactivated.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="portal-btn-outline"
                disabled={rejectSaving}
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="portal-btn-danger"
                disabled={rejectSaving}
                onClick={async () => {
                  setRejectSaving(true);
                  try {
                    await handleStatusChange(rejectTarget.id, 'rejected');
                    setRejectTarget(null);
                  } catch (err) {
                    setError(err.message || 'Failed to deactivate user');
                    setRejectTarget(null);
                  } finally {
                    setRejectSaving(false);
                  }
                }}
              >
                {rejectSaving ? 'Deactivating…' : 'Deactivate user'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <BulkUploadUsersModal
        open={showBulkUpload}
        branches={branches}
        onClose={() => setShowBulkUpload(false)}
        onImported={loadUsers}
      />

      {approveTarget && (
        <div className="portal-modal-backdrop" onClick={() => setApproveTarget(null)}>
          <div
            className="portal-modal"
            style={{ maxWidth: 440 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>
              {approveTarget.confirmStep
                ? 'Confirm Role & Approval'
                : `Approve User — ${approveTarget.user.name}`}
            </h3>
            <form onSubmit={handleConfirmApprove}>
              {!approveTarget.confirmStep ? (
                <>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 0 }}>
                    Assign this user&apos;s role before approving their account.
                  </p>
                  <div className="auth-field">
                    <label>Assign Role</label>
                    <select
                      className="auth-input"
                      value={approveTarget.role}
                      onChange={(e) => setApproveTarget({ ...approveTarget, role: e.target.value })}
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                    </select>
                  </div>
                  {approveTarget.role === 'student' && (
                    <div className="auth-field">
                      <label>Course Level</label>
                      <select
                        className="auth-input"
                        value={approveTarget.courseLevel}
                        onChange={(e) =>
                          setApproveTarget({ ...approveTarget, courseLevel: e.target.value })
                        }
                      >
                        <option value="A1">A1</option>
                        <option value="A2">A2</option>
                        <option value="B1">B1</option>
                        <option value="">Use Batch Level</option>
                      </select>
                    </div>
                  )}
                  <div
                    style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}
                  >
                    <button
                      type="button"
                      className="portal-btn-outline"
                      onClick={() => setApproveTarget(null)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="portal-btn-primary">
                      Continue
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p
                    style={{
                      fontSize: '0.92rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.55,
                      marginTop: 4,
                    }}
                  >
                    Are you sure you want to approve <strong>{approveTarget.user.name}</strong> as a{' '}
                    <strong>
                      {approveTarget.role === 'teacher'
                        ? 'Teacher'
                        : `Student${approveTarget.courseLevel ? ` (${approveTarget.courseLevel})` : ' (Batch Level)'}`}
                    </strong>
                    ?
                  </p>
                  <div
                    style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}
                  >
                    <button
                      type="button"
                      className="portal-btn-outline"
                      onClick={() => setApproveTarget({ ...approveTarget, confirmStep: false })}
                    >
                      Back
                    </button>
                    <button type="submit" className="portal-btn-primary">
                      Yes, Approve
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {bulkModal && (
        <div className="portal-modal-backdrop" onClick={() => !bulkSaving && setBulkModal(null)}>
          <div
            className="portal-modal"
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>
              {bulkModal.action === 'approve' && `Approve ${selectedIds.length} User(s)`}
              {bulkModal.action === 'assign_batches' &&
                `Assign Batches (${selectedIds.length} User(s))`}
              {bulkModal.action === 'set_course' &&
                `Set Course Level (${selectedIds.length} User(s))`}
              {bulkModal.action === 'reject' && `Reject / Deactivate ${selectedIds.length} User(s)`}
            </h3>
            <form
              onSubmit={handleBulkSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              {!bulkModal.confirmStep ? (
                <>
                  {bulkModal.action === 'approve' && (
                    <>
                      <div className="auth-field" style={{ marginBottom: 0 }}>
                        <label>Role</label>
                        <select
                          className="auth-input"
                          value={bulkModal.role}
                          onChange={(e) => setBulkModal({ ...bulkModal, role: e.target.value })}
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                        </select>
                      </div>
                      {bulkModal.role === 'student' && (
                        <div className="auth-field" style={{ marginBottom: 0 }}>
                          <label>Course Level</label>
                          <select
                            className="auth-input"
                            value={bulkModal.courseLevel}
                            onChange={(e) =>
                              setBulkModal({ ...bulkModal, courseLevel: e.target.value })
                            }
                          >
                            <option value="A1">A1</option>
                            <option value="A2">A2</option>
                            <option value="B1">B1</option>
                          </select>
                        </div>
                      )}
                    </>
                  )}

                  {bulkModal.action === 'set_course' && (
                    <div className="auth-field" style={{ marginBottom: 0 }}>
                      <label>Course Level (applied to selected students)</label>
                      <select
                        className="auth-input"
                        value={bulkModal.courseLevel}
                        onChange={(e) =>
                          setBulkModal({ ...bulkModal, courseLevel: e.target.value })
                        }
                      >
                        <option value="A1">A1</option>
                        <option value="A2">A2</option>
                        <option value="B1">B1</option>
                      </select>
                    </div>
                  )}

                  {bulkModal.action === 'assign_batches' && (
                    <>
                      <div className="auth-field" style={{ marginBottom: 0 }}>
                        <label>Assignment Mode</label>
                        <select
                          className="auth-input"
                          value={bulkModal.mode}
                          onChange={(e) => setBulkModal({ ...bulkModal, mode: e.target.value })}
                        >
                          <option value="add">Add to existing batches</option>
                          <option value="replace">Replace existing batches</option>
                        </select>
                      </div>
                      <div className="auth-field" style={{ marginBottom: 0 }}>
                        <label>Select Batches</label>
                        <div
                          className="manage-modal-batches"
                          style={{ maxHeight: 180, overflowY: 'auto' }}
                        >
                          {batches.map((b) => {
                            const checked = (bulkModal.batchIds || []).includes(b.id);
                            return (
                              <label
                                key={b.id}
                                className={`manage-modal-batch-item ${checked ? 'checked' : ''}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setBulkModal((prev) => ({
                                      ...prev,
                                      batchIds: checked
                                        ? prev.batchIds.filter((id) => id !== b.id)
                                        : [...(prev.batchIds || []), b.id],
                                    }))
                                  }
                                />
                                <span>{b.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                      <div className="auth-field" style={{ marginBottom: 0 }}>
                        <label>Reason (sent in notification, min 5 chars) *</label>
                        <input
                          className="auth-input"
                          placeholder="e.g. Moving to evening batch"
                          value={bulkModal.reason}
                          onChange={(e) => setBulkModal({ ...bulkModal, reason: e.target.value })}
                          required
                          minLength={5}
                        />
                      </div>
                    </>
                  )}

                  {bulkModal.action === 'reject' && (
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>
                      Selected users will be marked as rejected / deactivated. Your own admin
                      account will not be deactivated.
                    </p>
                  )}

                  <div
                    style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}
                  >
                    <button
                      type="button"
                      className="portal-btn-outline"
                      disabled={bulkSaving}
                      onClick={() => setBulkModal(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="portal-btn-primary"
                      disabled={bulkSaving}
                      style={bulkModal.action === 'reject' ? { background: '#b91c1c' } : undefined}
                    >
                      Continue
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        color: 'var(--text-primary)',
                        marginBottom: 6,
                      }}
                    >
                      <CheckCircle2 size={18} color="var(--accent-blue)" />
                      Are you sure you want to save these changes?
                    </div>
                    <p
                      style={{
                        margin: '0 0 12px 0',
                        fontSize: '0.84rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Review the bulk update below for{' '}
                      <strong>{selectedIds.length} selected user(s)</strong>:
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div className="manage-modal-diff-row">
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          Action
                        </span>
                        <strong
                          style={{
                            color: bulkModal.action === 'reject' ? '#b91c1c' : 'var(--accent-blue)',
                          }}
                        >
                          {bulkModal.action === 'approve' &&
                            `Approve as ${bulkModal.role}${bulkModal.role === 'student' ? ` (${bulkModal.courseLevel})` : ''}`}
                          {bulkModal.action === 'assign_batches' &&
                            `${bulkModal.mode === 'replace' ? 'Replace' : 'Add'} Batches (${(bulkModal.batchIds || []).map((id) => batches.find((b) => b.id === id)?.name || `#${id}`).join(', ')})`}
                          {bulkModal.action === 'set_course' &&
                            `Set Course Level → ${bulkModal.courseLevel}`}
                          {bulkModal.action === 'reject' && 'Reject / Deactivate Accounts'}
                        </strong>
                      </div>
                      <div className="manage-modal-diff-row">
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          Selected Users
                        </span>
                        <span>{selectedIds.length} user(s)</span>
                      </div>
                    </div>
                    {bulkModal.action === 'assign_batches' && bulkCourseConflict.hasConflict && (
                      <CoursePriorityConflictCard
                        studentLevels={bulkCourseConflict.studentLevels}
                        batchLevels={bulkCourseConflict.batchLevels}
                        priority={bulkModal.coursePriority || 'student'}
                        onChange={(p) => setBulkModal((prev) => ({ ...prev, coursePriority: p }))}
                        subjectLabel={`${bulkCourseConflict.affectedCount} selected student(s)`}
                      />
                    )}
                    {bulkModal.action === 'assign_batches' && bulkModal.reason?.trim() && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid var(--accent-blue)',
                          background: 'rgba(37, 99, 235, 0.06)',
                          fontSize: '0.83rem',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <strong>Batch Change Reason (Notified to Users):</strong>{' '}
                        {bulkModal.reason.trim()}
                      </div>
                    )}
                  </div>
                  <div
                    style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}
                  >
                    <button
                      type="button"
                      className="portal-btn-outline"
                      disabled={bulkSaving}
                      onClick={() => setBulkModal({ ...bulkModal, confirmStep: false })}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="portal-btn-primary"
                      disabled={bulkSaving}
                      style={bulkModal.action === 'reject' ? { background: '#b91c1c' } : undefined}
                    >
                      {bulkSaving ? 'Applying...' : 'Yes, Apply Changes'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

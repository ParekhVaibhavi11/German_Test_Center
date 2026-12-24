import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  Download,
  Eye,
  Filter,
  GraduationCap,
  Hourglass,
  MoreVertical,
  Pencil,
  Search,
  ShieldAlert,
  Upload,
  UserPlus,
  UserRound,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../../shared/api/api.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import BulkUploadUsersModal from '../../features/users/components/BulkUploadUsersModal.jsx';
import BulkSelectHeader from '../../components/common/BulkSelectHeader.jsx';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';
}

export default function UsersView({ refreshKey, initialTab = 'all' }) {
  const [users, setUsers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(initialTab); // 'all' | 'pending' | 'student' | 'teacher' | 'admin'
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', dir: 'desc' });
  const [showFilters, setShowFilters] = useState(false);
  const [courseFilter, setCourseFilter] = useState('all');
  const [removingIds, setRemovingIds] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  useOutsideMenuClose(Boolean(openMenuId), () => setOpenMenuId(null));
  const [showCreate, setShowCreate] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [branches, setBranches] = useState([]);
  const [createErrors, setCreateErrors] = useState({});
  const [manageUser, setManageUser] = useState(null);
  const [manageOriginal, setManageOriginal] = useState(null);
  const [manageErrors, setManageErrors] = useState({});
  const [manageConfirmStep, setManageConfirmStep] = useState(false);
  const [manageSaving, setManageSaving] = useState(false);
  const [batchDropdownOpen, setBatchDropdownOpen] = useState(false);
  const [batchSearch, setBatchSearch] = useState('');
  const [approveTarget, setApproveTarget] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkModal, setBulkModal] = useState(null);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkNotice, setBulkNotice] = useState('');

  useEffect(() => {
    if (!bulkNotice) return undefined;
    const t = setTimeout(() => setBulkNotice(''), 4000);
    return () => clearTimeout(t);
  }, [bulkNotice]);
  const [createForm, setCreateForm] = useState({
    username: '',
    name: '',
    email: '',
    mobile: '',
    qualification: '',
    password: '',
    role: 'student',
    courseLevel: 'A1',
    branchId: '',
  });
  const [error, setError] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const [data, bData, brData] = await Promise.all([
        apiRequest('/admin/users'),
        apiRequest('/admin/batches'),
        apiRequest('/admin/branches'),
      ]);
      setUsers(data.users || []);
      setBatches(bData.batches || []);
      setBranches(brData.branches || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    const onFocus = () => loadUsers();
    window.addEventListener('focus', onFocus);
    const timer = setInterval(loadUsers, 20000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, [refreshKey]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let students = 0;
    let teachers = 0;
    let admins = 0;
    for (const u of users) {
      if (u.status === 'pending') pending += 1;
      else if (u.status === 'approved') approved += 1;
      else if (u.status === 'rejected') rejected += 1;
      if (u.role === 'student') students += 1;
      else if (u.role === 'teacher') teachers += 1;
      else if (u.role === 'admin') admins += 1;
    }
    return {
      total: users.length,
      pending,
      approved,
      rejected,
      students,
      teachers,
      admins,
    };
  }, [users]);

  const toggleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  const filteredUsers = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const list = users.filter((u) => {
      if (tab === 'pending' && u.status !== 'pending') return false;
      if (['student', 'teacher', 'admin'].includes(tab) && u.role !== tab) return false;
      if (courseFilter !== 'all' && u.course_level !== courseFilter) return false;
      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q)
      );
    });

    const dir = sortConfig.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortConfig.key === 'role') {
        const ra = a.status === 'pending' ? 'pending role' : a.role || '';
        const rb = b.status === 'pending' ? 'pending role' : b.role || '';
        return ra.localeCompare(rb) * dir;
      }
      if (sortConfig.key === 'batches') {
        const ba = (a.batches || []).map((x) => x.name).join(', ');
        const bb = (b.batches || []).map((x) => x.name).join(', ');
        return ba.localeCompare(bb) * dir;
      }
      if (sortConfig.key === 'status') {
        return (a.status || '').localeCompare(b.status || '') * dir;
      }
      const da = new Date(a.created_at || 0).getTime();
      const db = new Date(b.created_at || 0).getTime();
      return (da - db) * dir;
    });
  }, [users, tab, courseFilter, debouncedSearch, sortConfig]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visibleIds = useMemo(() => filteredUsers.map((u) => u.id), [filteredUsers]);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedSet.has(id)) && !allVisibleSelected;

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
        setSelectedIds(filteredUsers.filter((u) => u.status === 'pending').map((u) => u.id)),
    },
    {
      id: 'approved',
      label: 'Approved',
      onSelect: () =>
        setSelectedIds(filteredUsers.filter((u) => u.status === 'approved').map((u) => u.id)),
    },
    {
      id: 'student',
      label: 'Students',
      onSelect: () =>
        setSelectedIds(filteredUsers.filter((u) => u.role === 'student').map((u) => u.id)),
    },
    {
      id: 'teacher',
      label: 'Teachers',
      onSelect: () =>
        setSelectedIds(filteredUsers.filter((u) => u.role === 'teacher').map((u) => u.id)),
    },
  ];

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (!bulkModal || selectedIds.length === 0) return;

    if (!bulkModal.confirmStep) {
      if (bulkModal.action === 'assign_batches' && (!bulkModal.batchIds || bulkModal.batchIds.length === 0)) {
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
      const res = await apiRequest('/admin/users/bulk-action', {
        method: 'POST',
        body: JSON.stringify({
          userIds: selectedIds,
          action: bulkModal.action,
          role: bulkModal.role,
          courseLevel: bulkModal.courseLevel,
          batchIds: bulkModal.batchIds,
          mode: bulkModal.mode,
          reason: bulkModal.reason,
        }),
      });
      const okCount = res.summary?.succeeded ?? 0;
      const failCount = res.summary?.failed ?? 0;
      const failDetails =
        failCount > 0
          ? ` (${failCount} skipped: ${res.failed.map((f) => f.error).slice(0, 2).join('; ')})`
          : '';
      let summaryText = `Updated ${okCount} user(s)`;
      if (bulkModal.action === 'approve') {
        summaryText = `Approved ${okCount} user(s) as ${bulkModal.role}${bulkModal.role === 'student' ? ` (${bulkModal.courseLevel})` : ''}`;
      } else if (bulkModal.action === 'assign_batches') {
        const batchNames = (bulkModal.batchIds || [])
          .map((id) => batches.find((b) => b.id === id)?.name || `#${id}`)
          .join(', ');
        summaryText = `${bulkModal.mode === 'replace' ? 'Replaced' : 'Added'} batches (${batchNames}) for ${okCount} user(s) — Reason: ${bulkModal.reason.trim()}`;
      } else if (bulkModal.action === 'set_course') {
        summaryText = `Updated course level to ${bulkModal.courseLevel} for ${okCount} student(s)`;
      } else if (bulkModal.action === 'reject') {
        summaryText = `Rejected / deactivated ${okCount} user(s)`;
      }
      setBulkNotice(`${summaryText}${failDetails}`);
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
    if (['student', 'teacher', 'admin'].includes(tab)) return u.role === tab && u.status !== 'pending';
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
    const res = await apiRequest(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    applyRowUpdate(userId, {
      status,
      ...(res?.user?.role ? { role: res.user.role } : {}),
      ...(res?.user?.course_level !== undefined ? { course_level: res.user.course_level } : {}),
    });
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
    await apiRequest(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    applyRowUpdate(userId, { role, status: 'approved' });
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
    setBatchDropdownOpen(false);
    setBatchSearch('');
  };

  const closeManageModal = () => {
    if (manageSaving) return;
    setManageUser(null);
    setManageOriginal(null);
    setManageErrors({});
    setManageConfirmStep(false);
    setBatchDropdownOpen(false);
    setBatchSearch('');
  };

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
      const origCourse = manageOriginal.role === 'student' ? manageOriginal.courseLevel || 'Use Batch Level' : '—';
      const nextCourse = manageUser.role === 'student' ? manageUser.courseLevel || 'Use Batch Level' : '—';
      if (origCourse !== nextCourse) diffs.push({ label: 'Student Course', from: origCourse, to: nextCourse });
    }
    check('Qualification', manageOriginal.qualification, manageUser.qualification);
    check('Subject', manageOriginal.subject, manageUser.subject);
    check('Address', manageOriginal.address, manageUser.address);

    const origBatchIds = [...manageOriginal.batchIds].sort((x, y) => x - y);
    const nextBatchIds = [...manageUser.batchIds].sort((x, y) => x - y);
    if (JSON.stringify(origBatchIds) !== JSON.stringify(nextBatchIds)) {
      const formatBatches = (ids) =>
        ids.length ? ids.map((id) => batches.find((b) => b.id === id)?.name || `#${id}`).join(', ') : 'None';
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
      errs.roleChangeReason = 'Please enter a reason (min 5 characters) for switching between Student and Teacher.';
    }
    if (isBatchChanged && (manageUser.batchChangeReason || '').trim().length < 5) {
      errs.batchChangeReason = 'Please enter a reason (min 5 characters) for changing assigned batches.';
    }
    return errs;
  };

  const handleSaveManage = async (e) => {
    e.preventDefault();
    if (!manageUser) return;
    setError('');

    const errs = validateManageForm();
    if (Object.keys(errs).length > 0) {
      setManageErrors(errs);
      setManageConfirmStep(false);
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
      const payload = {
        ...manageUser,
        name: manageUser.name.trim(),
        username: manageUser.username.trim().toLowerCase(),
        email: manageUser.email.trim().toLowerCase(),
        mobile: manageUser.mobile.trim(),
        courseLevel: manageUser.role === 'student' ? manageUser.courseLevel : '',
        roleChangeReason: isStudentTeacherSwitch ? manageUser.roleChangeReason.trim() : undefined,
        batchChangeReason: isBatchChanged ? manageUser.batchChangeReason.trim() : undefined,
      };
      const res = await apiRequest(`/admin/users/${manageUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const updatedBatches = batches.filter((b) => manageUser.batchIds.includes(b.id));
      applyRowUpdate(manageUser.id, { ...res.user, batches: updatedBatches });
      setManageUser(null);
      setManageOriginal(null);
      setManageErrors({});
      setManageConfirmStep(false);
    } catch (err) {
      setError(err.message);
      setManageConfirmStep(false);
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

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    if ((createForm.name || '').trim().length < 2) errs.name = 'Full name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((createForm.email || '').trim())) errs.email = 'Valid email is required.';
    if (createForm.username && !/^[a-zA-Z0-9._-]{2,}$/.test(createForm.username.trim())) {
      errs.username = 'Username must be 2+ chars (letters, numbers, ., _, -).';
    }
    if (createForm.mobile && !/^\d{10}$/.test(createForm.mobile.trim())) {
      errs.mobile = 'Mobile number must be exactly 10 digits.';
    }
    if (!createForm.password || createForm.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }
    if (Object.keys(errs).length > 0) {
      setCreateErrors(errs);
      return;
    }

    try {
      await apiRequest('/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          ...createForm,
          branchId: createForm.branchId ? Number(createForm.branchId) : undefined,
        }),
      });
      setShowCreate(false);
      setCreateErrors({});
      setCreateForm({ username: '', name: '', email: '', mobile: '', qualification: '', password: '', role: 'student', courseLevel: 'A1', branchId: '' });
      loadUsers();
    } catch (err) {
      setCreateErrors({ _form: err.message });
    }
  };

  const exportCsv = () => {
    const headers = ['Name', 'Username', 'Email', 'Mobile', 'Role', 'Status'];
    const rows = users.map((u) => [u.name, u.username || '', u.email, u.mobile || '', u.role, u.status]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bff-users.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div className="portal-page-title-wrap">
          <div className="portal-page-icon">
            <Users size={20} />
          </div>
          <div>
            <h1 className="portal-page-title">Users &amp; Approvals</h1>
            <p className="portal-page-sub">Manage all platform users, roles, and approval request.</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="portal-btn-outline" onClick={exportCsv}>
            <Download size={15} />
            Export CSV
          </button>
          <button type="button" className="portal-btn-outline" onClick={() => setShowBulkUpload(true)}>
            <Upload size={15} />
            Bulk Upload
          </button>
          <button
            type="button"
            className="portal-btn-primary"
            onClick={() => {
              setCreateErrors({});
              setCreateForm((prev) => ({ ...prev, branchId: prev.branchId || String(branches[0]?.id || '') }));
              setShowCreate(true);
            }}
          >
            <UserPlus size={15} />
            Create User
          </button>
        </div>
      </div>

      <div className="portal-kpi-grid portal-kpi-grid-4">
        <div className="portal-kpi-card tint-info">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <Users size={20} />
            </div>
            <div>
              <div className="portal-kpi-value">{counts.total}</div>
              <div className="portal-kpi-label">Total Users</div>
            </div>
          </div>
        </div>
        <div className="portal-kpi-card tint-pending">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <Hourglass size={20} />
            </div>
            <div>
              <div className="portal-kpi-value">{counts.pending}</div>
              <div className="portal-kpi-label">Pending Approval</div>
            </div>
          </div>
        </div>
        <div className="portal-kpi-card tint-approved">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div className="portal-kpi-value">{counts.approved}</div>
              <div className="portal-kpi-label">Approved</div>
            </div>
          </div>
        </div>
        <div className="portal-kpi-card tint-rejected">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <XCircle size={20} />
            </div>
            <div>
              <div className="portal-kpi-value">{counts.rejected}</div>
              <div className="portal-kpi-label">Rejected</div>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          borderBottom: '1px solid var(--border-color)',
          marginBottom: 16,
          paddingBottom: 6,
        }}
      >
        <div className="portal-tabs" style={{ marginBottom: 0, borderBottom: 'none' }}>
          {[
            { id: 'all', label: `All Users (${counts.total})` },
            { id: 'pending', label: `Pending Approval (${counts.pending})` },
            { id: 'student', label: `Students (${counts.students})` },
            { id: 'teacher', label: `Teachers (${counts.teachers})` },
            { id: 'admin', label: `Admins (${counts.admins})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`portal-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="portal-header-search">
            <Search size={14} className="portal-header-search-icon" />
            <input
              type="text"
              className="portal-header-search-input"
              style={{ width: 280, paddingRight: 28 }}
              placeholder="Search name, username, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="portal-search-clear"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <button
            type="button"
            className="portal-btn-outline"
            style={{
              padding: '7px 10px',
              borderColor: courseFilter !== 'all' ? 'var(--accent-blue)' : undefined,
              color: courseFilter !== 'all' ? 'var(--accent-blue)' : undefined,
            }}
            onClick={() => setShowFilters((v) => !v)}
            title="Filter by course level"
            aria-label="Filter users"
          >
            <Filter size={15} />
          </button>
        </div>
      </div>

      {showFilters && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Course Level:</span>
          {['all', 'A1', 'A2', 'B1'].map((lvl) => (
            <button
              key={lvl}
              type="button"
              className={courseFilter === lvl ? 'portal-btn-primary' : 'portal-btn-outline'}
              style={{ padding: '4px 11px', fontSize: '0.78rem' }}
              onClick={() => setCourseFilter(lvl)}
            >
              {lvl === 'all' ? 'All Levels' : lvl}
            </button>
          ))}
        </div>
      )}

      {error && <div className="auth-alert error">{error}</div>}
      {bulkNotice && <div className="portal-alert portal-alert-success" style={{ marginBottom: 12 }}>{bulkNotice}</div>}

      {selectedIds.length > 0 && (
        <div className="portal-bulk-bar">
          <div className="portal-bulk-bar-left">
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
          <div className="portal-bulk-bar-actions">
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
              style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#b91c1c', borderColor: '#fecaca' }}
              onClick={() => setBulkModal({ action: 'reject' })}
            >
              Reject / Deactivate
            </button>
          </div>
        </div>
      )}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th style={{ width: 54 }}>
                <BulkSelectHeader
                  allSelected={allVisibleSelected}
                  someSelected={someVisibleSelected}
                  onToggleAll={toggleSelectAll}
                  options={userQuickSelectOptions}
                />
              </th>
              <th>User</th>
              <th>
                <button type="button" className="portal-sort-btn" onClick={() => toggleSort('role')}>
                  Role <ArrowUpDown size={12} />
                </button>
              </th>
              <th>
                <button type="button" className="portal-sort-btn" onClick={() => toggleSort('batches')}>
                  Batches <ArrowUpDown size={12} />
                </button>
              </th>
              <th>
                <button type="button" className="portal-sort-btn" onClick={() => toggleSort('status')}>
                  Status <ArrowUpDown size={12} />
                </button>
              </th>
              <th>
                <button type="button" className="portal-sort-btn" onClick={() => toggleSort('created_at')}>
                  Joined <ArrowUpDown size={12} />
                </button>
              </th>
              <th style={{ width: 110 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7}>Loading users...</td></tr>
            ) : filteredUsers.length === 0 ? (
              <tr><td colSpan={7}>No users found.</td></tr>
            ) : (
              filteredUsers.map((u) => (
                <tr
                  key={u.id}
                  className={`${removingIds.includes(u.id) ? 'row-removing' : ''} ${
                    selectedSet.has(u.id) ? 'row-selected' : ''
                  }`}
                >
                  <td>
                    <input
                      type="checkbox"
                      className="portal-bulk-checkbox"
                      checked={selectedSet.has(u.id)}
                      onChange={() => toggleSelectOne(u.id)}
                      aria-label={`Select ${u.name}`}
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="portal-avatar">{getInitials(u.name)}</span>
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    {u.status === 'pending' ? (
                      <span className="portal-badge amber">
                        <Hourglass size={12} /> Pending Role
                      </span>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span
                          className={`portal-badge ${
                            u.role === 'admin' ? 'purple' : 'indigo'
                          }`}
                          style={{ textTransform: 'capitalize' }}
                        >
                          {u.role === 'teacher' && <GraduationCap size={12} />}
                          {u.role === 'student' && <UserRound size={12} />}
                          {u.role === 'admin' && <Crown size={12} />}
                          {u.role}
                        </span>
                        {u.role === 'student' && u.course_level && (
                          <span className="portal-badge green">{u.course_level}</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    {u.batches?.length > 0
                      ? u.batches.map((b) => b.name).join(', ')
                      : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}
                  </td>
                  <td>
                    <span
                      className={`portal-badge ${u.status === 'approved' ? 'green' : u.status === 'pending' ? 'amber' : 'red'
                        }`}
                      style={{ textTransform: 'capitalize' }}
                    >
                      {u.status === 'approved' && <Check size={12} />}
                      {u.status === 'pending' && <Hourglass size={12} />}
                      {u.status === 'rejected' && <XCircle size={12} />}
                      {u.status}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="portal-row-actions">
                      <button
                        type="button"
                        className="portal-action-icon-btn"
                        title="View / Manage User"
                        aria-label={`View ${u.name}`}
                        onClick={() => openManageModal(u)}
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        className="portal-action-icon-btn"
                        title="Edit User"
                        aria-label={`Edit ${u.name}`}
                        onClick={() => openManageModal(u)}
                      >
                        <Pencil size={14} />
                      </button>
                      <div className="portal-menu-wrap">
                        <button
                          type="button"
                          className="portal-action-icon-btn"
                          title="More actions"
                          aria-label={`More actions for ${u.name}`}
                          onClick={() => setOpenMenuId(openMenuId === u.id ? null : u.id)}
                        >
                          <MoreVertical size={15} />
                        </button>
                      {openMenuId === u.id && (
                        <div className="portal-menu-dropdown">
                          <button type="button" className="portal-menu-item" onClick={() => openManageModal(u)}>
                            Manage User
                          </button>
                          {u.status !== 'approved' && (
                            <button
                              type="button"
                              className="portal-menu-item"
                              onClick={() => {
                                setOpenMenuId(null);
                                setApproveTarget({
                                  user: u,
                                  role: u.role === 'teacher' ? 'teacher' : 'student',
                                  courseLevel: u.course_level || 'A1',
                                  confirmStep: false,
                                });
                              }}
                            >
                              Approve User
                            </button>
                          )}
                          {u.status !== 'rejected' && (
                            <button type="button" className="portal-menu-item danger" onClick={() => handleStatusChange(u.id, 'rejected')}>
                              Reject / Deactivate
                            </button>
                          )}
                        </div>
                      )}
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {manageUser && (
        <div className="portal-modal-backdrop" onClick={closeManageModal}>
          <div className="portal-modal manage-modal" onClick={(e) => e.stopPropagation()}>
            {/* Fixed Modal Header */}
            <div className="manage-modal-header">
              <div className="manage-modal-user">
                <div className="manage-modal-avatar">{getInitials(manageUser.name)}</div>
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ margin: 0, fontSize: '1.06rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {manageConfirmStep ? 'Confirm Changes' : `Manage User — ${manageUser.name || 'User'}`}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {manageUser.email}
                  </div>
                </div>
              </div>

              <div className="manage-modal-header-right">
                <span className={`portal-badge role-${manageUser.role}`}>{manageUser.role}</span>
                <span className={`portal-badge status-${manageUser.status}`}>{manageUser.status}</span>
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

            <form onSubmit={handleSaveManage} className="manage-modal-form">
              <div className="manage-modal-body">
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
                    <strong style={{ color: 'var(--text-primary)' }}>Admin Only — Last Role Change Reason:</strong>{' '}
                    {manageOriginal.lastRoleChangeReason}
                    {manageOriginal.lastRoleChangedAt && (
                      <span style={{ marginLeft: 6, color: 'var(--text-muted)' }}>
                        ({new Date(manageOriginal.lastRoleChangedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })})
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
                          {manageErrors.name && <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>{manageErrors.name}</div>}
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
                          {manageErrors.username && <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>{manageErrors.username}</div>}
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
                          {manageErrors.email && <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>{manageErrors.email}</div>}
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
                          {manageErrors.mobile && <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>{manageErrors.mobile}</div>}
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
                            onChange={(e) => setManageUser({ ...manageUser, qualification: e.target.value })}
                          />
                        </div>
                        {manageUser.role === 'student' && (
                          <div className="auth-field">
                            <label>Student Course (Priority over Batch)</label>
                            <select
                              className="auth-input"
                              value={manageUser.courseLevel}
                              onChange={(e) => setManageUser({ ...manageUser, courseLevel: e.target.value })}
                            >
                              <option value="">Use Batch Level</option>
                              <option value="A1">A1</option>
                              <option value="A2">A2</option>
                              <option value="B1">B1</option>
                            </select>
                          </div>
                        )}
                        {manageUser.role === 'teacher' && (
                          <div className="auth-field">
                            <label>Subject</label>
                            <input
                              className="auth-input"
                              placeholder="e.g. German A1 & A2"
                              value={manageUser.subject}
                              onChange={(e) => setManageUser({ ...manageUser, subject: e.target.value })}
                            />
                          </div>
                        )}
                        <div className="auth-field manage-modal-full">
                          <label>Address</label>
                          <input
                            className="auth-input"
                            placeholder="Full address"
                            value={manageUser.address}
                            onChange={(e) => setManageUser({ ...manageUser, address: e.target.value })}
                          />
                        </div>
                      </div>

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
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                            <ShieldAlert size={15} color="#d97706" />
                            Reason for Role Change ({manageOriginal.role} → {manageUser.role}) * (Visible to Admin Only)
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
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <span className="manage-modal-section-title" style={{ marginBottom: 0 }}>
                          Assigned Batches
                        </span>
                        <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--accent-blue)' }}>
                          {manageUser.batchIds.length} selected
                        </span>
                      </div>

                      {manageUser.batchIds.length > 0 && (
                        <div className="manage-batch-chips">
                          {manageUser.batchIds.map((bId) => {
                            const b = batches.find((item) => item.id === bId);
                            if (!b) return null;
                            return (
                              <span key={b.id} className="manage-batch-chip">
                                <span>{b.name} ({b.level})</span>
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
                          <ChevronDown size={16} style={{ transform: batchDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
                        </button>

                        {batchDropdownOpen && (
                          <div className="manage-batch-dropdown-menu">
                            <div style={{ padding: 8, borderBottom: '1px solid var(--border-subtle)' }}>
                              <input
                                className="auth-input"
                                placeholder="Search batches..."
                                value={batchSearch}
                                onChange={(e) => setBatchSearch(e.target.value)}
                                style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                              />
                            </div>
                            <div className="manage-batch-dropdown-list">
                              {batches
                                .filter((b) =>
                                  `${b.name} ${b.level}`.toLowerCase().includes(batchSearch.trim().toLowerCase())
                                )
                                .map((b) => {
                                  const selected = manageUser.batchIds.includes(b.id);
                                  return (
                                    <button
                                      key={b.id}
                                      type="button"
                                      className={`manage-batch-option ${selected ? 'selected' : ''}`}
                                      onClick={() => {
                                        toggleManageBatch(b.id);
                                        setManageErrors((p) => ({ ...p, batchChangeReason: '', _form: '' }));
                                      }}
                                    >
                                      <span>{b.name} ({b.level})</span>
                                      {selected && <Check size={15} />}
                                    </button>
                                  );
                                })}
                              {batches.filter((b) =>
                                `${b.name} ${b.level}`.toLowerCase().includes(batchSearch.trim().toLowerCase())
                              ).length === 0 && (
                                  <div style={{ padding: '10px 12px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                    No matching batches
                                  </div>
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
                          <label style={{ display: 'block', fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                            Reason for Batch Change * (Sent to Student &amp; Teacher in Notification)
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                      <CheckCircle2 size={18} color="var(--accent-blue)" />
                      Are you sure you want to save these changes?
                    </div>
                    <p style={{ margin: '0 0 12px 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Review the updates below for <strong>{manageOriginal?.name}</strong> before applying them:
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {manageChanges.map((ch) => (
                        <div key={ch.label} className="manage-modal-diff-row">
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{ch.label}</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                            <span style={{ textDecoration: 'line-through', opacity: 0.7 }}>{ch.from}</span>
                            <ArrowRight size={13} />
                            <strong style={{ color: 'var(--accent-blue)' }}>{ch.to}</strong>
                          </span>
                        </div>
                      ))}
                    </div>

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
                        <strong>Role Change Reason (Admin Only):</strong> {manageUser.roleChangeReason.trim()}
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
                    <button type="submit" className="portal-btn-primary" disabled={manageChanges.length === 0}>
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

      {showCreate && (
        <div className="portal-modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="portal-modal manage-modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
            <div className="manage-modal-header">
              <div className="manage-modal-user">
                <div className="manage-modal-avatar">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.06rem', color: 'var(--text-primary)' }}>Create New User</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Account is created as Approved &amp; Verified immediately
                  </div>
                </div>
              </div>
              <button type="button" className="manage-modal-close" onClick={() => setShowCreate(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="manage-modal-form">
              <div className="manage-modal-body">
                {createErrors._form && <div className="portal-alert-error">{createErrors._form}</div>}

                <div className="manage-modal-section">
                  <div className="manage-modal-section-title">Identity &amp; Contact</div>
                  <div className="manage-modal-grid">
                    <div className="auth-field">
                      <label>Full Name *</label>
                      <input
                        className="auth-input"
                        required
                        placeholder="e.g. Aarav Patel"
                        value={createForm.name}
                        onChange={(e) => {
                          setCreateForm({ ...createForm, name: e.target.value });
                          setCreateErrors((p) => ({ ...p, name: '', _form: '' }));
                        }}
                      />
                      {createErrors.name && <div style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: 4 }}>{createErrors.name}</div>}
                    </div>
                    <div className="auth-field">
                      <label>Username</label>
                      <input
                        className="auth-input"
                        placeholder="Auto-generated from email if blank"
                        value={createForm.username}
                        onChange={(e) => {
                          setCreateForm({ ...createForm, username: e.target.value });
                          setCreateErrors((p) => ({ ...p, username: '', _form: '' }));
                        }}
                      />
                      {createErrors.username && <div style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: 4 }}>{createErrors.username}</div>}
                    </div>
                    <div className="auth-field">
                      <label>Email *</label>
                      <input
                        className="auth-input"
                        type="email"
                        required
                        placeholder="user@example.com"
                        value={createForm.email}
                        onChange={(e) => {
                          setCreateForm({ ...createForm, email: e.target.value });
                          setCreateErrors((p) => ({ ...p, email: '', _form: '' }));
                        }}
                      />
                      {createErrors.email && <div style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: 4 }}>{createErrors.email}</div>}
                    </div>
                    <div className="auth-field">
                      <label>Mobile Number (10 digits)</label>
                      <input
                        className="auth-input"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="e.g. 9876543210"
                        value={createForm.mobile}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setCreateForm({ ...createForm, mobile: digits });
                          setCreateErrors((p) => ({ ...p, mobile: '', _form: '' }));
                        }}
                      />
                      {createErrors.mobile && <div style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: 4 }}>{createErrors.mobile}</div>}
                    </div>
                  </div>
                </div>

                <div className="manage-modal-section">
                  <div className="manage-modal-section-title">Role, Branch &amp; Course</div>
                  <div className="manage-modal-grid">
                    <div className="auth-field">
                      <label>Role *</label>
                      <select
                        className="auth-input"
                        value={createForm.role}
                        onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div className="auth-field">
                      <label>Branch</label>
                      <select
                        className="auth-input"
                        value={createForm.branchId}
                        onChange={(e) => setCreateForm({ ...createForm, branchId: e.target.value })}
                      >
                        {branches.map((br) => (
                          <option key={br.id} value={br.id}>
                            {br.name} ({br.code})
                          </option>
                        ))}
                      </select>
                    </div>
                    {createForm.role === 'student' && (
                      <div className="auth-field">
                        <label>Student Course</label>
                        <select
                          className="auth-input"
                          value={createForm.courseLevel}
                          onChange={(e) => setCreateForm({ ...createForm, courseLevel: e.target.value })}
                        >
                          <option value="">Use Batch Level</option>
                          <option value="A1">A1</option>
                          <option value="A2">A2</option>
                          <option value="B1">B1</option>
                        </select>
                      </div>
                    )}
                    <div className="auth-field">
                      <label>Qualification</label>
                      <input
                        className="auth-input"
                        placeholder="e.g. MA German / Graduate"
                        value={createForm.qualification}
                        onChange={(e) => setCreateForm({ ...createForm, qualification: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="manage-modal-section">
                  <div className="manage-modal-section-title">Credentials</div>
                  <div className="auth-field" style={{ marginBottom: 0 }}>
                    <label>Password * (min 8 characters)</label>
                    <input
                      className="auth-input"
                      type="password"
                      required
                      placeholder="Minimum 8 characters"
                      value={createForm.password}
                      onChange={(e) => {
                        setCreateForm({ ...createForm, password: e.target.value });
                        setCreateErrors((p) => ({ ...p, password: '', _form: '' }));
                      }}
                    />
                    {createErrors.password && <div style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: 4 }}>{createErrors.password}</div>}
                  </div>
                </div>
              </div>

              <div className="manage-modal-footer">
                <button type="button" className="portal-btn-outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button type="submit" className="portal-btn-primary">
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BulkUploadUsersModal
        open={showBulkUpload}
        branches={branches}
        onClose={() => setShowBulkUpload(false)}
        onImported={loadUsers}
      />

      {approveTarget && (
        <div className="portal-modal-backdrop" onClick={() => setApproveTarget(null)}>
          <div className="portal-modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3>{approveTarget.confirmStep ? 'Confirm Role & Approval' : `Approve User — ${approveTarget.user.name}`}</h3>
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
                        onChange={(e) => setApproveTarget({ ...approveTarget, courseLevel: e.target.value })}
                      >
                        <option value="A1">A1</option>
                        <option value="A2">A2</option>
                        <option value="B1">B1</option>
                        <option value="">Use Batch Level</option>
                      </select>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                    <button type="button" className="portal-btn-outline" onClick={() => setApproveTarget(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="portal-btn-primary">
                      Continue
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.55, marginTop: 4 }}>
                    Are you sure you want to approve <strong>{approveTarget.user.name}</strong> as a{' '}
                    <strong>
                      {approveTarget.role === 'teacher'
                        ? 'Teacher'
                        : `Student${approveTarget.courseLevel ? ` (${approveTarget.courseLevel})` : ' (Batch Level)'}`}
                    </strong>
                    ?
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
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
          <div className="portal-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3>
              {bulkModal.action === 'approve' && `Approve ${selectedIds.length} User(s)`}
              {bulkModal.action === 'assign_batches' && `Assign Batches (${selectedIds.length} User(s))`}
              {bulkModal.action === 'set_course' && `Set Course Level (${selectedIds.length} User(s))`}
              {bulkModal.action === 'reject' && `Reject / Deactivate ${selectedIds.length} User(s)`}
            </h3>
            <form onSubmit={handleBulkSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                            onChange={(e) => setBulkModal({ ...bulkModal, courseLevel: e.target.value })}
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
                        onChange={(e) => setBulkModal({ ...bulkModal, courseLevel: e.target.value })}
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
                        <div className="manage-modal-batches" style={{ maxHeight: 180, overflowY: 'auto' }}>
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
                      Selected users will be marked as rejected / deactivated. Your own admin account will not be deactivated.
                    </p>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                      <CheckCircle2 size={18} color="var(--accent-blue)" />
                      Are you sure you want to save these changes?
                    </div>
                    <p style={{ margin: '0 0 12px 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Review the bulk update below for <strong>{selectedIds.length} selected user(s)</strong>:
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div className="manage-modal-diff-row">
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Action</span>
                        <strong style={{ color: bulkModal.action === 'reject' ? '#b91c1c' : 'var(--accent-blue)' }}>
                          {bulkModal.action === 'approve' && `Approve as ${bulkModal.role}${bulkModal.role === 'student' ? ` (${bulkModal.courseLevel})` : ''}`}
                          {bulkModal.action === 'assign_batches' && `${bulkModal.mode === 'replace' ? 'Replace' : 'Add'} Batches (${(bulkModal.batchIds || []).map((id) => batches.find((b) => b.id === id)?.name || `#${id}`).join(', ')})`}
                          {bulkModal.action === 'set_course' && `Set Course Level → ${bulkModal.courseLevel}`}
                          {bulkModal.action === 'reject' && 'Reject / Deactivate Accounts'}
                        </strong>
                      </div>
                      <div className="manage-modal-diff-row">
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Selected Users</span>
                        <span>{selectedIds.length} user(s)</span>
                      </div>
                    </div>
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
                        <strong>Batch Change Reason (Notified to Users):</strong> {bulkModal.reason.trim()}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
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
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Monitor,
  Pencil,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { apiClient } from '../../shared/api/apiClient.js';
import Modal from '../../components/common/Modal.jsx';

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

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatPhone(mobile) {
  const digits = String(mobile || '').replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return mobile || '-';
}

function getMemberCode(user) {
  if (!user?.id) return '-';
  const prefix = user.role === 'admin' ? 'AD' : user.role === 'teacher' ? 'TC' : 'ST';
  return `BFF-${prefix}-${String(user.id).padStart(3, '0')}`;
}

export default function ProfilePage({ user, onUserUpdated }) {
  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';
  const isStudent = user?.role === 'student';

  const [tab, setTab] = useState('personal'); // 'personal' | 'institutional' | 'security'
  const [editOpen, setEditOpen] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '',
    username: user?.username || '',
    email: user?.email || '',
    mobile: user?.mobile || '',
    qualification: user?.qualification || '',
    subject: user?.subject || '',
    address: user?.address || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(() => {
    if (editOpen) return;
    setForm({
      name: user?.name || '',
      username: user?.username || '',
      email: user?.email || '',
      mobile: String(user?.mobile || '').replace(/\D/g, '').slice(0, 10),
      qualification: user?.qualification || '',
      subject: user?.subject || '',
      address: user?.address || '',
    });
  }, [user, editOpen]);

  useEffect(() => {
    if (editOpen) return undefined;
    let active = true;
    const refreshProfile = async () => {
      try {
        const res = await apiClient.get('/auth/me');
        if (active && res?.user) {
          onUserUpdated?.(res.user);
        }
      } catch {
        // ignore transient refresh errors
      }
    };
    refreshProfile();
    window.addEventListener('focus', refreshProfile);
    const timer = setInterval(refreshProfile, 15000);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshProfile);
      clearInterval(timer);
    };
  }, [editOpen]);

  useEffect(() => {
    if (!profileMsg) return undefined;
    const t = setTimeout(() => setProfileMsg(''), 4000);
    return () => clearTimeout(t);
  }, [profileMsg]);

  useEffect(() => {
    if (!pwMsg) return undefined;
    const t = setTimeout(() => setPwMsg(''), 4000);
    return () => clearTimeout(t);
  }, [pwMsg]);

  const handleMobileChange = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 10);
    setForm((prev) => ({ ...prev, mobile: digits }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');

    const cleanName = form.name.trim();
    const cleanUsername = form.username.trim();
    const cleanMobile = form.mobile.trim();

    if (cleanName.length < 2) {
      setProfileErr('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]{2,80}$/.test(cleanUsername)) {
      setProfileErr('Username must be 2–80 characters (letters, numbers, ., _, -).');
      return;
    }
    if (cleanMobile && !/^\d{10}$/.test(cleanMobile)) {
      setProfileErr('Phone number must be exactly 10 digits.');
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        name: cleanName,
        username: cleanUsername,
        mobile: cleanMobile || null,
        qualification: form.qualification.trim() || null,
        address: form.address.trim() || null,
        subject: form.subject.trim() || null,
      };
      if (isAdmin && form.email.trim()) {
        payload.email = form.email.trim();
      }
      const res = await apiClient.patch('/auth/me', payload);
      if (res?.user) {
        onUserUpdated?.(res.user);
      }
      setEditOpen(false);
      setProfileMsg(res?.message || 'Profile updated successfully.');
    } catch (err) {
      setProfileErr(err.response?.data?.error || err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');

    if (!pwForm.currentPassword) {
      setPwErr('Current password is required.');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwErr('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr('New password and confirmation do not match.');
      return;
    }
    if (pwForm.newPassword === pwForm.currentPassword) {
      setPwErr('New password must be different from your current password.');
      return;
    }

    setSavingPw(true);
    try {
      const res = await apiClient.post('/auth/change-password', pwForm);
      setPwMsg(res?.message || 'Password updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwErr(err.response?.data?.error || err.message || 'Failed to change password.');
    } finally {
      setSavingPw(false);
    }
  };

  const batches = Array.isArray(user?.batches) ? user.batches : [];
  const levels = Array.from(new Set(batches.map((b) => b.level).filter(Boolean)));
  const batchTeachers = Array.from(
    new Set(
      batches
        .flatMap((b) => String(b.teachers || '').split(','))
        .map((t) => t.trim())
        .filter(Boolean)
    )
  );
  const batchTimings = Array.from(new Set(batches.map((b) => b.timing).filter(Boolean)));
  const totalBatchStudents = batches.reduce((sum, b) => sum + Number(b.student_count || 0), 0);

  const subtitle = isAdmin
    ? `Administrator • ${user?.subject || 'BFF German CBT'}`
    : isTeacher
      ? `Teacher • ${user?.subject || (levels.length ? `German ${levels.join(' & ')}` : 'German Faculty')}`
      : `Student • ${levels.length ? `German ${levels.join(', ')}` : 'German CBT'}`;

  const institutionalTabLabel = 'Academic Details';

  const personalRows = [
    { label: 'Full name', value: user?.name || '-' },
    { label: 'Username', value: user?.username || '-' },
    { label: 'Email', value: user?.email || '-' },
    { label: 'Phone', value: formatPhone(user?.mobile) },
    { label: isStudent ? 'Enrollment ID' : isTeacher ? 'Faculty ID' : 'Admin ID', value: getMemberCode(user) },
    { label: 'Qualification', value: user?.qualification || '-' },
    { label: 'Address', value: user?.address || '-' },
    { label: 'Joining date', value: formatDate(user?.created_at) },
  ];

  const institutionalRows = [
    {
      label: 'Course',
      value: user?.course_level
        ? `German ${user.course_level}`
        : levels.length
          ? `German ${levels.join(', ')}`
          : 'German CBT',
    },
    { label: 'Batches', value: batches.length ? batches.map((b) => b.name).join(', ') : 'Not assigned yet' },
    { label: 'Teachers', value: batchTeachers.length ? batchTeachers.join(', ') : 'Not assigned yet' },
    { label: 'Timings', value: batchTimings.length ? batchTimings.join(' • ') : 'TBA' },
    { label: 'Students', value: `${totalBatchStudents} ${totalBatchStudents === 1 ? 'student' : 'students'}` },
    { label: 'Status', value: null, activeBadge: true },
  ];

  return (
    <div className="portal-panel" style={{ padding: '20px 24px' }}>
      <div className="portal-page-header" style={{ marginBottom: 10 }}>
        <div>
          <h1 className="portal-page-title" style={{ fontSize: '1.35rem' }}>My Profile</h1>
        </div>
      </div>

      {profileMsg && (
        <div className="auth-alert success" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <CheckCircle2 size={16} />
          {profileMsg}
        </div>
      )}

      {/* Hero Profile Card */}
      <div className="portal-section-card" style={{ padding: '14px 18px', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span
              className="portal-avatar"
              style={{
                width: 52,
                height: 52,
                fontSize: '1.15rem',
                background: '#dbeafe',
                color: '#1e3a8a',
                borderColor: 'var(--color-accent-soft-strong, rgba(67, 56, 202, 0.22))',
              }}
            >
              {getInitials(user?.name)}
            </span>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {user?.name}
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 2 }}>
                <span>{subtitle}</span>
                <span className="portal-badge green" style={{ textTransform: 'capitalize', padding: '2px 8px' }}>
                  <CheckCircle2 size={12} />
                  {user?.status || 'Approved'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="portal-btn-primary"
            onClick={() => {
              setProfileErr('');
              setForm({
                name: user?.name || '',
                username: user?.username || '',
                email: user?.email || '',
                mobile: String(user?.mobile || '').replace(/\D/g, '').slice(0, 10),
                qualification: user?.qualification || '',
                subject: user?.subject || '',
                address: user?.address || '',
              });
              setEditOpen(true);
            }}
          >
            <Pencil size={14} />
            Edit profile
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="portal-tabs" style={{ marginBottom: 12 }}>
        <button
          type="button"
          className={`portal-tab ${tab === 'personal' ? 'active' : ''}`}
          style={{ padding: '7px 12px' }}
          onClick={() => setTab('personal')}
        >
          Personal Information
        </button>
        <button
          type="button"
          className={`portal-tab ${tab === 'institutional' ? 'active' : ''}`}
          style={{ padding: '7px 12px' }}
          onClick={() => setTab('institutional')}
        >
          {institutionalTabLabel}
        </button>
        <button
          type="button"
          className={`portal-tab ${tab === 'security' ? 'active' : ''}`}
          style={{ padding: '7px 12px' }}
          onClick={() => setTab('security')}
        >
          Security
        </button>
      </div>

      {/* Tab 1: Personal Information (Aligned 2-Column Layout, No Scroll) */}
      {tab === 'personal' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 14,
            alignItems: 'stretch',
            flex: 1,
          }}
        >
          {/* Left Card: Personal Information */}
          <div
            className="portal-section-card"
            style={{
              marginBottom: 0,
              padding: '16px 18px',
              height: '100%',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <h3 className="portal-section-title" style={{ marginBottom: 6, fontSize: '0.96rem' }}>
              Personal Information
            </h3>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              {personalRows.map((row, idx) => (
                <div
                  key={row.label}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '125px 1fr',
                    gap: 10,
                    padding: '7px 0',
                    borderBottom: idx < personalRows.length - 1 ? '1px solid #f1f5f9' : 'none',
                    fontSize: '0.84rem',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Institutional Details + Account Security */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%' }}>
            <div className="portal-section-card" style={{ marginBottom: 0, padding: '16px 18px' }}>
              <h3 className="portal-section-title" style={{ marginBottom: 6, fontSize: '0.96rem' }}>
                {institutionalTabLabel}
              </h3>
              <div>
                {institutionalRows.map((row, idx) => (
                  <div
                    key={row.label}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '115px 1fr',
                      gap: 10,
                      padding: '5px 0',
                      borderBottom: idx < institutionalRows.length - 1 ? '1px solid #f1f5f9' : 'none',
                      fontSize: '0.83rem',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                    {row.activeBadge ? (
                      <div>
                        <span className="portal-badge green" style={{ padding: '2px 8px' }}>
                          <CheckCircle2 size={12} />
                          Active
                        </span>
                      </div>
                    ) : (
                      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{row.value}</span>
                    )}
                  </div>
                ))}
              </div>
              {!isAdmin && (
                <div
                  style={{
                    marginTop: 8,
                    padding: '7px 10px',
                    borderRadius: 8,
                    background: 'var(--color-accent-soft, rgba(67, 56, 202, 0.1))',
                    border: '1px solid #dbeafe',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.75rem',
                    color: 'var(--text-muted)',
                  }}
                >
                  <Info size={14} style={{ color: 'var(--color-accent, #4338ca)', flexShrink: 0 }} />
                  <span>Institutional details are read-only. Contact BFF administration for changes.</span>
                </div>
              )}
            </div>

            <div
              className="portal-section-card"
              style={{
                marginBottom: 0,
                padding: '16px 18px',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <h3 className="portal-section-title" style={{ marginBottom: 4, fontSize: '0.96rem' }}>
                Account Security
              </h3>

              <button
                type="button"
                onClick={() => setTab('security')}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 2px',
                  border: 'none',
                  borderBottom: '1px solid var(--border-color)',
                  background: 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <KeyRound size={16} color="#475569" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                      Change password
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Update your account password.
                    </div>
                  </div>
                </div>
                <ChevronRight size={15} color="#94a3b8" />
              </button>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 2px',
                  borderBottom: '1px solid var(--border-color)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ShieldCheck size={16} color="#475569" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                      Email verification
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {user?.is_verified ? 'Your email address is verified.' : 'Verification pending.'}
                    </div>
                  </div>
                </div>
                <span className={`portal-badge ${user?.is_verified ? 'green' : 'amber'}`}>
                  {user?.is_verified ? 'Verified' : 'Pending'}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 2px 2px 2px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Monitor size={16} color="#475569" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                      Active session
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Signed in as {user?.role} ({user?.email})
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Academic Details (Same form for all users) */}
      {tab === 'institutional' && (
        <div className="portal-section-card" style={{ marginBottom: 0 }}>
          <h3 className="portal-section-title">Academic Details</h3>
          {batches.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No batches assigned yet. Please contact the BFF administration.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Level</th>
                    <th>Timings</th>
                    <th>Teacher</th>
                    <th>Students</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 600 }}>{b.name}</td>
                      <td><span className="portal-badge indigo">{b.level}</span></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{b.timing || 'TBA'}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{b.teachers || 'Not assigned yet'}</td>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{b.student_count ?? 0}</td>
                      <td>
                        <span className={`portal-badge ${b.is_active ? 'green' : 'gray'}`}>
                          {b.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Security (Change Password) */}
      {tab === 'security' && (
        <form
          onSubmit={handleChangePassword}
          className="portal-section-card"
          style={{ maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 0 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="portal-section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <KeyRound size={16} />
              Change Password
            </h3>
            <button
              type="button"
              className="portal-btn-outline"
              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
              onClick={() => setShowPw((s) => !s)}
            >
              {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
              {showPw ? 'Hide' : 'Show'}
            </button>
          </div>

          {pwErr && <div className="auth-alert error">{pwErr}</div>}
          {pwMsg && (
            <div className="auth-alert success" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={15} />
              {pwMsg}
            </div>
          )}

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
            Current Password
            <input
              type={showPw ? 'text' : 'password'}
              className="portal-input"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              placeholder="Enter current password"
              required
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
            New Password
            <input
              type={showPw ? 'text' : 'password'}
              className="portal-input"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder="Minimum 6 characters"
              required
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
            Confirm New Password
            <input
              type={showPw ? 'text' : 'password'}
              className="portal-input"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              placeholder="Re-enter new password"
              required
            />
          </label>

          <div>
            <button type="submit" className="portal-btn-primary" disabled={savingPw}>
              <KeyRound size={15} />
              {savingPw ? 'Updating...' : 'Update password'}
            </button>
          </div>
        </form>
      )}

      {/* Edit Profile Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Profile">
        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {profileErr && <div className="auth-alert error">{profileErr}</div>}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
              Full Name *
              <input
                className="portal-input"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Enter your full name"
                required
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
              Username *
              <input
                className="portal-input"
                value={form.username}
                onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                placeholder="e.g. vaibhavi.p"
                required
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
              Email Address
              <input
                type="email"
                className="portal-input"
                value={form.email}
                onChange={(e) => isAdmin && setForm((p) => ({ ...p, email: e.target.value }))}
                disabled={!isAdmin}
                style={!isAdmin ? { background: 'var(--bg-subtle)', color: 'var(--text-muted)', cursor: 'not-allowed' } : undefined}
              />
              {!isAdmin && (
                <span style={{ fontSize: '0.73rem', fontWeight: 400, color: 'var(--text-muted)' }}>
                  Registered email cannot be changed.
                </span>
              )}
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
              Phone (10 digits)
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                className="portal-input"
                value={form.mobile}
                onChange={(e) => handleMobileChange(e.target.value)}
                placeholder="10-digit phone number"
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
              Qualification
              <input
                className="portal-input"
                value={form.qualification}
                onChange={(e) => setForm((p) => ({ ...p, qualification: e.target.value }))}
                placeholder="e.g. B.A. German / Goethe B1"
              />
            </label>

            {!isStudent && (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
                Subject / Specialization
                <input
                  className="portal-input"
                  value={form.subject}
                  onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="e.g. German A1 & A2"
                />
              </label>
            )}
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.84rem', fontWeight: 600 }}>
            Address
            <textarea
              className="portal-input"
              rows={2}
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              placeholder="Enter your current address"
            />
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="portal-btn-outline" onClick={() => setEditOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="portal-btn-primary" disabled={savingProfile}>
              <Save size={15} />
              {savingProfile ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

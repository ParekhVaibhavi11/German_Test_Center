import React, { useEffect, useRef, useState } from 'react';
import { Cloud, Eye, EyeOff, KeyRound, LogOut, Moon, Pencil } from 'lucide-react';
import { apiClient } from '../../shared/api/apiClient.js';
import Modal from '../../components/common/Modal.jsx';
import { CompanionSwitch } from '../../components/companion/Companion.jsx';
import { ThemeSwitch } from '../../components/ThemeToggle.jsx';
import './ProfilePage.css';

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
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

export default function ProfilePage({ user, onUserUpdated, onLogout }) {
  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';
  const isStudent = user?.role === 'student';

  const [passwordOpen, setPasswordOpen] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [profileVersion, setProfileVersion] = useState(0);
  const profilePending = useRef(false);
  const passwordPending = useRef(false);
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
      mobile: String(user?.mobile || '')
        .replace(/\D/g, '')
        .slice(0, 10),
      qualification: user?.qualification || '',
      subject: user?.subject || '',
      address: user?.address || '',
    });
  }, [user, editOpen]);

  useEffect(() => {
    if (editOpen) return undefined;
    let active = true;
    setLoadError('');
    const refreshProfile = async () => {
      try {
        const res = await apiClient.get('/auth/me');
        if (active && res?.user) onUserUpdated?.(res.user);
      } catch (error) {
        if (active)
          setLoadError(error.response?.data?.error || error.message || 'Please try again.');
      } finally {
        if (active) setLoadingProfile(false);
      }
    };
    refreshProfile();
    window.addEventListener('focus', refreshProfile);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshProfile);
    };
  }, [editOpen, profileVersion, user?.id]);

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

    if (profilePending.current) return;
    profilePending.current = true;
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
      profilePending.current = false;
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

    if (passwordPending.current) return;
    passwordPending.current = true;
    setSavingPw(true);
    try {
      const res = await apiClient.post('/auth/change-password', pwForm);
      setPasswordOpen(false);
      setPwMsg(res?.message || 'Password updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwErr(err.response?.data?.error || err.message || 'Failed to change password.');
    } finally {
      passwordPending.current = false;
      setSavingPw(false);
    }
  };

  const batches = Array.isArray(user?.batches) ? user.batches : [];
  const teachers = [
    ...new Set(
      batches
        .flatMap((batch) => String(batch.teachers || '').split(','))
        .map((name) => name.trim())
        .filter(Boolean)
    ),
  ];
  const roleLabel = { student: 'Student', teacher: 'Teacher', admin: 'Administrator' }[user?.role];
  const assigned = batches.length > 0;
  const knownStatuses = batches.filter((batch) => typeof batch.is_active === 'boolean');
  const activeCount = batches.filter((batch) => batch.is_active === true).length;
  const enrollmentStatus = !assigned
    ? 'Pending assignment'
    : knownStatuses.length !== batches.length
      ? 'Unavailable'
      : activeCount
        ? 'Active'
        : 'Inactive';
  const accountStatus = user?.status || 'Unavailable';
  const name = user?.name || user?.studentName || user?.username || 'Unavailable';
  const openEdit = () => {
    setProfileErr('');
    setProfileMsg('');
    setEditOpen(true);
  };
  const closeEdit = savingProfile ? undefined : () => setEditOpen(false);
  const closePassword = savingPw ? undefined : () => setPasswordOpen(false);

  return (
    <section className="profile-page" aria-labelledby="profile-title" aria-busy={loadingProfile}>
      <h2 id="profile-title">My profile</h2>
      {loadError && (
        <div className="profile-feedback">
          <p role="alert">Could not load profile. {loadError}</p>
          <button
            className="secondary-button"
            onClick={() => setProfileVersion((version) => version + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {profileMsg && (
        <p className="profile-success" role="status">
          {profileMsg}
        </p>
      )}
      {pwMsg && (
        <p className="profile-success" role="status">
          {pwMsg}
        </p>
      )}
      <div className="profile-card">
        <header className="profile-identity">
          <span className="profile-avatar" aria-hidden="true">
            {getInitials(name)}
          </span>
          <div className="profile-identity-text">
            <h3>{name}</h3>
            <p>{roleLabel}</p>
            <p className="profile-email">{user?.email || 'Not provided'}</p>
          </div>
          <Status active={accountStatus === 'approved'}>
            {accountStatus.charAt(0).toUpperCase() + accountStatus.slice(1)}
          </Status>
        </header>
        {loadingProfile && (
          <p className="profile-loading" role="status">
            Loading profile details…
          </p>
        )}
        <section className="profile-section">
          <h3>Personal information</h3>
          <Details
            items={[
              ['Username', user?.username || 'Not provided'],
              [
                'Mobile number',
                user?.mobile || 'Not provided',
                <button
                  type="button"
                  className="profile-button profile-edit"
                  aria-label="Edit mobile number"
                  onClick={openEdit}
                >
                  <Pencil size={15} aria-hidden="true" />
                </button>,
              ],
              ['Member since', user?.created_at ? formatDate(user.created_at) : 'Unavailable'],
              [
                'Email verification',
                <Status active={user?.is_verified === true}>
                  {user?.is_verified ? 'Verified' : 'Pending'}
                </Status>,
              ],
            ]}
          />
        </section>
        {isStudent && (
          <section className="profile-section">
            <h3>Enrollment</h3>
            <Details
              items={[
                [
                  batches.length > 1 ? 'Current batches' : 'Current batch',
                  assigned
                    ? batches.map((batch) => batch.name).join(', ')
                    : 'Awaiting batch assignment',
                ],
                [
                  'Enrollment status',
                  <Status active={enrollmentStatus === 'Active'}>{enrollmentStatus}</Status>,
                ],
                ...(assigned
                  ? [
                      ['Enrollment date', 'Unavailable'],
                      ['Assigned teachers', teachers.join(', ') || 'None assigned'],
                    ]
                  : []),
              ]}
            />
            {batches.length > 1 && <BatchList batches={batches} />}
          </section>
        )}
        {isTeacher && (
          <section className="profile-section">
            <h3>Teaching assignments</h3>
            <p className="profile-muted">
              {activeCount} active of {batches.length} assigned batches
              {knownStatuses.length < batches.length ? ' · Some statuses unavailable' : ''}
            </p>
            {assigned ? (
              <BatchList batches={batches} />
            ) : (
              <p className="profile-muted">No batches assigned.</p>
            )}
          </section>
        )}
      </div>
      <section className="profile-card profile-settings">
        <h3>Account settings</h3>
        <div className="profile-setting">
          <span>
            <KeyRound size={18} aria-hidden="true" />
            Password
          </span>
          <button
            type="button"
            className="profile-button"
            onClick={() => {
              setPwErr('');
              setPwMsg('');
              setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
              setShowPw(false);
              setPasswordOpen(true);
            }}
          >
            Change password
          </button>
        </div>
        <div className="profile-setting">
          <span>
            <Moon size={18} aria-hidden="true" />
            Dark mode
          </span>
          <ThemeSwitch />
        </div>
        <div className="profile-setting">
          <span>
            <Cloud size={18} aria-hidden="true" />
            Drizzle, your study cloud
          </span>
          <CompanionSwitch />
        </div>
      </section>
      <div className="profile-session">
        <button type="button" className="profile-button profile-logout" onClick={onLogout}>
          <LogOut size={16} aria-hidden="true" />
          Log out
        </button>
      </div>
      <Modal open={editOpen} onClose={closeEdit} title="Edit profile" maxWidth={500}>
        <form className="profile-form" onSubmit={handleSaveProfile}>
          {profileErr && (
            <p role="alert" className="profile-error">
              {profileErr}
            </p>
          )}
          <fieldset disabled={savingProfile} className="profile-fields">
            <label>
              Full name
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, name: event.target.value }))
                }
                autoComplete="name"
              />
            </label>
            <label>
              Username
              <input
                required
                value={form.username}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, username: event.target.value }))
                }
                autoComplete="username"
              />
            </label>
            <label>
              Email address
              <input
                type="email"
                disabled={!isAdmin}
                value={form.email}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, email: event.target.value }))
                }
                autoComplete="email"
              />
            </label>
            {!isAdmin && <p>Registered email cannot be changed.</p>}
            <label>
              Mobile number
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={form.mobile}
                onChange={(event) => handleMobileChange(event.target.value)}
                autoComplete="tel-national"
              />
            </label>
            <p>Leave this blank to remove your mobile number.</p>
            <label>
              Qualification
              <input
                value={form.qualification}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, qualification: event.target.value }))
                }
              />
            </label>
            {!isStudent && (
              <label>
                Subject / Specialization
                <input
                  value={form.subject}
                  onChange={(event) =>
                    setForm((previous) => ({ ...previous, subject: event.target.value }))
                  }
                />
              </label>
            )}
            <label>
              Address
              <textarea
                rows={2}
                value={form.address}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, address: event.target.value }))
                }
                autoComplete="street-address"
              />
            </label>
          </fieldset>
          <div className="profile-form-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={savingProfile}
              onClick={closeEdit}
            >
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </Modal>
      <Modal open={passwordOpen} onClose={closePassword} title="Change password" maxWidth={500}>
        <form className="profile-form" onSubmit={handleChangePassword}>
          {pwErr && (
            <p role="alert" className="profile-error">
              {pwErr}
            </p>
          )}
          <fieldset disabled={savingPw} className="profile-fields">
            <label>
              Current password
              <input
                required
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                value={pwForm.currentPassword}
                onChange={(event) =>
                  setPwForm((previous) => ({ ...previous, currentPassword: event.target.value }))
                }
              />
            </label>
            <label>
              New password
              <input
                required
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                value={pwForm.newPassword}
                onChange={(event) =>
                  setPwForm((previous) => ({ ...previous, newPassword: event.target.value }))
                }
              />
            </label>
            <label>
              Confirm new password
              <input
                required
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                value={pwForm.confirmPassword}
                onChange={(event) =>
                  setPwForm((previous) => ({ ...previous, confirmPassword: event.target.value }))
                }
              />
            </label>
            <button
              className="profile-button"
              type="button"
              aria-pressed={showPw}
              onClick={() => setShowPw((visible) => !visible)}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              {showPw ? 'Hide passwords' : 'Show passwords'}
            </button>
          </fieldset>
          <div className="profile-form-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={savingPw}
              onClick={closePassword}
            >
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={savingPw}>
              {savingPw ? 'Updating…' : 'Update password'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

function Details({ items }) {
  return (
    <dl className="profile-details">
      {items.map(([label, value, action]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {value}
            {action}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Status({ active, children }) {
  return <span className={`profile-status${active ? ' is-active' : ''}`}>{children}</span>;
}

function BatchStatus({ batch }) {
  return (
    <Status active={batch.is_active === true}>
      {batch.is_active === true ? 'Active' : batch.is_active === false ? 'Inactive' : 'Unavailable'}
    </Status>
  );
}

function BatchList({ batches }) {
  return (
    <ul className="profile-batches">
      {batches.map((batch) => (
        <li key={batch.id}>
          <span>{batch.name}</span>
          <BatchStatus batch={batch} />
        </li>
      ))}
    </ul>
  );
}

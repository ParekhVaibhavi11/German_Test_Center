import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CalendarClock,
  ChevronRight,
  GraduationCap,
  History,
  Layers,
  Pencil,
  Users,
} from 'lucide-react';
import { batchesApi } from '../../features/batches/api/batches.api.js';
import BatchFormModal from '../../features/batches/components/BatchFormModal.jsx';
import BatchMembersTab from '../../features/batches/components/BatchMembersTab.jsx';
import BatchCoursesTab from '../../features/batches/components/BatchCoursesTab.jsx';
import BatchScheduleTab from '../../features/batches/components/BatchScheduleTab.jsx';
import BatchActivityTab from '../../features/batches/components/BatchActivityTab.jsx';

const TABS = [
  { id: 'students', label: 'Students', icon: Users },
  { id: 'teachers', label: 'Teachers', icon: GraduationCap },
  { id: 'courses', label: 'Courses & Levels', icon: BookOpen },
  { id: 'schedule', label: 'Schedule', icon: CalendarClock },
  { id: 'activity', label: 'Activity', icon: History },
];

export default function BatchDetailsPage({ batchId, onBack }) {
  const [batch, setBatch] = useState(null);
  const [branches, setBranches] = useState([]);
  const [courseLevels, setCourseLevels] = useState([]);
  const [studentsCatalog, setStudentsCatalog] = useState([]);
  const [teachersCatalog, setTeachersCatalog] = useState([]);
  const [activeTab, setActiveTab] = useState('students');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEdit, setShowEdit] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bRes, brRes, lvRes, stRes, tcRes] = await Promise.all([
        batchesApi.getBatch(batchId),
        batchesApi.getBranches(),
        batchesApi.getCourseLevels(),
        batchesApi.listApprovedUsers('student'),
        batchesApi.listApprovedUsers('teacher'),
      ]);
      setBatch(bRes.batch);
      setBranches(brRes.branches || []);
      setCourseLevels(lvRes.levels || []);
      setStudentsCatalog(stRes.users || []);
      setTeachersCatalog(tcRes.users || []);
    } catch (err) {
      setError(err.message || 'Failed to load batch details');
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  if (loading) {
    return (
      <div
        className="portal-panel german-extension batch-workspace"
        style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}
      >
        Loading batch details...
      </div>
    );
  }

  if (error || !batch) {
    return (
      <div className="portal-panel german-extension batch-workspace">
        <button
          type="button"
          className="portal-btn-outline"
          onClick={onBack}
          style={{ marginBottom: 16 }}
        >
          <ArrowLeft size={14} />
          Back to Batches
        </button>
        <div className="portal-alert-error">{error || 'Batch not found'}</div>
      </div>
    );
  }

  const members = batch.members || [];
  const studentsList = members.filter((m) => m.member_role === 'student');
  const teachersList = members.filter((m) => m.member_role === 'teacher');
  const studentsCount = studentsList.length;
  const teachersCount = teachersList.length;
  const totalUniqueMembers = new Set(members.map((m) => m.id)).size;
  const enabledLevels = batch.enabled_levels || [];
  const enabledLevelsCount = enabledLevels.length;
  const schedules = batch.schedules || [];
  const capacityPct = batch.capacity
    ? Math.min(100, Math.round((studentsCount / batch.capacity) * 100))
    : null;

  return (
    <div className="portal-panel german-extension batch-workspace">
      {/* Breadcrumb */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: '0.82rem',
          color: 'var(--text-muted)',
          marginBottom: 10,
        }}
      >
        <button
          type="button"
          onClick={onBack}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            color: 'var(--accent-blue)',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Batches
        </button>
        <ChevronRight size={14} />
        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{batch.name}</span>
      </div>

      {/* Header */}
      <div className="portal-page-header" style={{ marginBottom: 18 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="portal-page-title" style={{ margin: 0 }}>
              {batch.name}
            </h1>
            <span className={`portal-badge ${batch.status === 'archived' ? 'red' : 'green'}`}>
              {batch.status === 'archived' ? 'Archived' : 'Active'}
            </span>
          </div>
          <p className="portal-page-sub">
            {batch.branch_name || 'Nadiad'}
            {batch.timing ? ` · ${batch.timing}` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="portal-btn-outline" onClick={onBack}>
            <ArrowLeft size={14} />
            All Batches
          </button>
          <button type="button" className="portal-btn-primary" onClick={() => setShowEdit(true)}>
            <Pencil size={14} />
            Edit Batch
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="portal-kpi-grid portal-kpi-grid-4" style={{ marginBottom: 18 }}>
        <div className="portal-kpi-card">
          <div className="portal-kpi-icon blue">
            <Users size={18} />
          </div>
          <div>
            <div className="portal-kpi-label">Total Members</div>
            <div className="portal-kpi-value">{totalUniqueMembers}</div>
          </div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-icon indigo">
            <Users size={18} />
          </div>
          <div>
            <div className="portal-kpi-label">Students</div>
            <div className="portal-kpi-value">{studentsCount}</div>
          </div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-icon amber">
            <GraduationCap size={18} />
          </div>
          <div>
            <div className="portal-kpi-label">Teachers</div>
            <div className="portal-kpi-value">{teachersCount}</div>
          </div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-icon green">
            <Layers size={18} />
          </div>
          <div>
            <div className="portal-kpi-label">Enabled Levels</div>
            <div className="portal-kpi-value">{enabledLevelsCount}</div>
          </div>
        </div>
      </div>

      {/* Top Batch Details Bar */}
      <div
        className="manage-modal-section"
        style={{
          marginBottom: 18,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
          alignItems: 'start',
        }}
      >
        <div>
          <div className="manage-modal-section-title" style={{ marginBottom: 6 }}>
            Batch Details
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Branch: </span>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Building2 size={13} />
                {batch.branch_name || 'Nadiad'}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Timing: </span>
              <strong>{batch.timing || '—'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Capacity: </span>
              <strong>
                {studentsCount}{' '}
                {batch.capacity ? `/ ${batch.capacity} (${capacityPct}%)` : '(Unlimited)'}
              </strong>
            </div>
          </div>
        </div>

        <div>
          <div className="manage-modal-section-title" style={{ marginBottom: 6 }}>
            Course-Level Distribution
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {enabledLevels.length === 0 ? (
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                No levels enabled
              </span>
            ) : (
              enabledLevels.map((lvl) => {
                const sc = studentsList.filter((s) =>
                  (s.assigned_levels || []).includes(lvl)
                ).length;
                const tc = teachersList.filter((t) =>
                  (t.assigned_levels || []).includes(lvl)
                ).length;
                return (
                  <span
                    key={lvl}
                    className="portal-badge indigo"
                    style={{ fontSize: '0.78rem', padding: '5px 10px' }}
                  >
                    {lvl}: {sc} students · {tc} teachers
                  </span>
                );
              })
            )}
          </div>
          {batch.description && (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 8 }}>
              {batch.description}
            </div>
          )}
        </div>

        <div>
          <div className="manage-modal-section-title" style={{ marginBottom: 6 }}>
            Schedule Slots
          </div>
          {schedules.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              No structured schedule slots yet (add in Schedule tab).
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.82rem' }}>
              {schedules.map((s) => (
                <div key={s.id}>
                  <strong>{s.level}</strong> · {(s.days_of_week || []).join(', ')} ({s.start_time} –{' '}
                  {s.end_time})
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="portal-tabs" style={{ marginBottom: 18 }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`portal-tab ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Icon size={14} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'students' && (
        <BatchMembersTab
          batch={batch}
          memberRole="student"
          candidates={studentsCatalog}
          onBatchUpdated={setBatch}
        />
      )}
      {activeTab === 'teachers' && (
        <BatchMembersTab
          batch={batch}
          memberRole="teacher"
          candidates={teachersCatalog}
          onBatchUpdated={setBatch}
        />
      )}
      {activeTab === 'courses' && (
        <BatchCoursesTab batch={batch} courseLevels={courseLevels} onBatchUpdated={setBatch} />
      )}
      {activeTab === 'schedule' && <BatchScheduleTab batch={batch} onBatchUpdated={setBatch} />}
      {activeTab === 'activity' && <BatchActivityTab activity={batch.activity || []} />}

      <BatchFormModal
        open={showEdit}
        mode="edit"
        initialBatch={batch}
        branches={branches}
        courseLevels={courseLevels}
        onClose={() => setShowEdit(false)}
        onSubmit={async (payload) => {
          const res = await batchesApi.updateBatch(batch.id, payload);
          setBatch(res.batch);
          setShowEdit(false);
        }}
      />
    </div>
  );
}

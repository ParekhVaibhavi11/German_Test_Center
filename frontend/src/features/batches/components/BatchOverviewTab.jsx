import React from 'react';
import { Building2, CalendarClock, Layers, Users } from 'lucide-react';

export default function BatchOverviewTab({ batch }) {
  const members = batch.members || [];
  const students = members.filter((m) => m.member_role === 'student');
  const teachers = members.filter((m) => m.member_role === 'teacher');
  const enabledLevels = batch.enabled_levels || [];
  const schedules = batch.schedules || [];

  const levelDistribution = enabledLevels.map((lvl) => ({
    level: lvl,
    students: students.filter((s) => (s.assigned_levels || []).includes(lvl)).length,
    teachers: teachers.filter((t) => (t.assigned_levels || []).includes(lvl)).length,
  }));

  const capacityPct = batch.capacity
    ? Math.min(100, Math.round((students.length / batch.capacity) * 100))
    : null;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
      <div className="manage-modal-section">
        <div className="manage-modal-section-title">Batch Information</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.88rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ color: 'var(--text-muted)' }}>Branch</span>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={14} />
              {batch.branch_name || 'Unassigned'}
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ color: 'var(--text-muted)' }}>Timing Summary</span>
            <strong>{batch.timing || '—'}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ color: 'var(--text-muted)' }}>Student Capacity</span>
            <strong>
              {students.length} {batch.capacity ? `/ ${batch.capacity} (${capacityPct}%)` : '(Unlimited)'}
            </strong>
          </div>
          {capacityPct !== null && (
            <div style={{ height: 8, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${capacityPct}%`,
                  height: '100%',
                  background: capacityPct >= 95 ? '#A8312D' : 'var(--color-accent, #4338ca)',
                }}
              />
            </div>
          )}
          {batch.description && (
            <div style={{ marginTop: 6, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
              {batch.description}
            </div>
          )}
        </div>
      </div>

      <div className="manage-modal-section">
        <div className="manage-modal-section-title">Course-Level Distribution</div>
        {levelDistribution.length === 0 ? (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No course levels enabled yet.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {levelDistribution.map((row) => (
              <div
                key={row.level}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                  <Layers size={15} color="var(--color-accent, #4338ca)" />
                  {row.level}
                </span>
                <span style={{ display: 'inline-flex', gap: 12, fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                  <span><Users size={13} style={{ verticalAlign: -2 }} /> {row.students} students</span>
                  <span>{row.teachers} teachers</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="manage-modal-section" style={{ gridColumn: '1 / -1' }}>
        <div className="manage-modal-section-title">Active Schedule Slots</div>
        {schedules.length === 0 ? (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            No structured schedule slots configured yet. Add slots in the Schedule tab to enable conflict detection.
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {schedules.map((s) => (
              <div
                key={s.id}
                style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-subtle)',
                  fontSize: '0.84rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                  <CalendarClock size={14} color="var(--color-accent, #4338ca)" />
                  {s.level} · {s.start_time} – {s.end_time}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  {(s.days_of_week || []).join(', ')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

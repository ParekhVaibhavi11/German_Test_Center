import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../services/api.js';

const MODULE_PERFORMANCE = [
  { label: 'Listening', pct: 72 },
  { label: 'Reading', pct: 84 },
  { label: 'Grammar', pct: 65 },
  { label: 'Writing', pct: 76 },
];

export default function TeacherDashboardView({ onNavigate }) {
  const [studentCount, setStudentCount] = useState(0);

  const loadCounts = useCallback(async () => {
    try {
      const data = await apiRequest('/teacher/students');
      setStudentCount((data.students || []).length);
    } catch {
      // Keep previous count if request fails
    }
  }, []);

  useEffect(() => {
    loadCounts();
    window.addEventListener('focus', loadCounts);
    return () => window.removeEventListener('focus', loadCounts);
  }, [loadCounts]);

  return (
    <div>
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Dashboard</h1>
          <p className="portal-page-sub">Your assigned batches and tests</p>
        </div>
      </div>

      <div className="portal-kpi-grid">
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">My students</div>
          <div className="portal-kpi-value">{studentCount}</div>
          <div className="portal-kpi-sub">Assigned roster</div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">Live exams</div>
          <div className="portal-kpi-value">1</div>
          <div className="portal-kpi-sub">Monitor session</div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">Writing to review</div>
          <div className="portal-kpi-value">4</div>
          <div className="portal-kpi-sub">Awaiting evaluation</div>
        </div>
      </div>

      <div className="portal-section-card">
        <h2 className="portal-section-title">Action queue</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="portal-next-exam">
            <span style={{ fontSize: '0.92rem', color: '#111827', fontWeight: 500 }}>
              Writing evaluations awaiting review
            </span>
            <button
              type="button"
              className="portal-btn-primary"
              onClick={() => onNavigate('writing')}
            >
              Open queue
            </button>
          </div>
          <div className="portal-next-exam">
            <span style={{ fontSize: '0.92rem', color: '#111827', fontWeight: 500 }}>
              Exam sessions
            </span>
            <button
              type="button"
              className="portal-btn-outline"
              onClick={() => onNavigate('sessions')}
            >
              View sessions
            </button>
          </div>
          <div className="portal-next-exam">
            <span style={{ fontSize: '0.92rem', color: '#111827', fontWeight: 500 }}>
              Test library
            </span>
            <button
              type="button"
              className="portal-btn-outline"
              onClick={() => onNavigate('library')}
            >
              View tests
            </button>
          </div>
        </div>
      </div>

      <div className="portal-section-card">
        <h2 className="portal-section-title">Module performance</h2>
        <div className="portal-progress-list">
          {MODULE_PERFORMANCE.map((mod) => (
            <div key={mod.label}>
              <div className="portal-progress-meta">
                <span>{mod.label}</span>
                <span className="portal-progress-pct">{mod.pct}%</span>
              </div>
              <div className="portal-progress-track">
                <div
                  className="portal-progress-fill"
                  style={{ width: `${mod.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

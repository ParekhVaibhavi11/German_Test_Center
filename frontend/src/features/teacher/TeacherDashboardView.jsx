import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../services/api.js';
import { fetchDashboardStats } from '../exam/api/attempts.api.js';

export default function TeacherDashboardView({ onNavigate }) {
  const [studentCount, setStudentCount] = useState(0);
  const [liveExamsCount, setLiveExamsCount] = useState(0);
  const [writingPendingCount, setWritingPendingCount] = useState(0);
  const [moduleAverages, setModuleAverages] = useState({
    listening: 0,
    reading: 0,
    grammar: 0,
    writing: 0,
  });

  const loadCounts = useCallback(async () => {
    try {
      const [studentsRes, statsRes] = await Promise.all([
        apiRequest('/teacher/students'),
        fetchDashboardStats().catch(() => null),
      ]);
      setStudentCount((studentsRes.students || []).length);
      if (statsRes) {
        setLiveExamsCount(statsRes.liveExamsCount ?? 0);
        setWritingPendingCount(statsRes.writingPendingCount ?? 0);
        if (statsRes.moduleAverages) {
          setModuleAverages(statsRes.moduleAverages);
        }
      }
    } catch {
      // Keep previous counts if request fails
    }
  }, []);

  useEffect(() => {
    loadCounts();
    window.addEventListener('focus', loadCounts);
    const timer = setInterval(loadCounts, 20000);
    return () => {
      window.removeEventListener('focus', loadCounts);
      clearInterval(timer);
    };
  }, [loadCounts]);

  const moduleBars = [
    { label: 'Listening', pct: moduleAverages.listening ?? 0 },
    { label: 'Reading', pct: moduleAverages.reading ?? 0 },
    { label: 'Grammar', pct: moduleAverages.grammar ?? 0 },
    { label: 'Writing', pct: moduleAverages.writing ?? 0 },
  ];

  return (
    <div className="portal-panel">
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
          <div className="portal-kpi-value">{liveExamsCount}</div>
          <div className="portal-kpi-sub">Open right now</div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">Writing to review</div>
          <div className="portal-kpi-value">{writingPendingCount}</div>
          <div className="portal-kpi-sub">Awaiting evaluation</div>
        </div>
      </div>

      <div className="portal-section-card">
        <h2 className="portal-section-title">Action queue</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="portal-next-exam">
            <span style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 500 }}>
              Writing evaluations awaiting review ({writingPendingCount})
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
            <span style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 500 }}>
              Exam sessions ({liveExamsCount} live)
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
            <span style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 500 }}>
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

      <div className="portal-section-card" style={{ marginBottom: 0 }}>
        <h2 className="portal-section-title">Module performance</h2>
        <div className="portal-progress-list">
          {moduleBars.map((mod) => (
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

import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../services/api.js';
import { fetchStudentSessions } from '../sessions/api/sessions.api.js';
import { fetchDashboardStats } from '../exam/api/attempts.api.js';

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function StudentDashboardView({
  user,
  onSelectTest,
  onNavigate,
  onOpenLevel,
}) {
  const [papers, setPapers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState({
    listening: 0,
    reading: 0,
    grammar: 0,
    writing: 0,
    overall: null,
  });

  const loadDashboard = useCallback(async () => {
    try {
      const [libRes, sessRes, statsRes] = await Promise.all([
        apiRequest('/library'),
        fetchStudentSessions().catch(() => ({ sessions: [] })),
        fetchDashboardStats().catch(() => ({ moduleAverages: {} })),
      ]);
      setPapers(libRes.papers || []);
      setSessions(sessRes.sessions || []);
      if (statsRes?.moduleAverages) {
        setStats(statsRes.moduleAverages);
      }
    } catch {
      // keep existing state on transient error
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    window.addEventListener('focus', loadDashboard);
    const timer = setInterval(loadDashboard, 20000);
    return () => {
      window.removeEventListener('focus', loadDashboard);
      clearInterval(timer);
    };
  }, [loadDashboard]);

  const upcomingSessions = sessions.filter((s) => s.status === 'open' || s.status === 'upcoming');
  const nextExam = upcomingSessions[0] || null;
  const featuredPapers = papers.slice(0, 2);

  const moduleBars = [
    { label: 'Listening', pct: stats.listening ?? 0 },
    { label: 'Reading', pct: stats.reading ?? 0 },
    { label: 'Grammar', pct: stats.grammar ?? 0 },
    { label: 'Writing', pct: stats.writing ?? 0 },
  ];

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Dashboard</h1>
          <p className="portal-page-sub">Welcome back, {user.name}</p>
        </div>
      </div>

      <div className="portal-kpi-grid">
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">Available practice</div>
          <div className="portal-kpi-value">{papers.length}</div>
          <div className="portal-kpi-sub">Published tests</div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">Upcoming exams</div>
          <div className="portal-kpi-value">{upcomingSessions.length}</div>
          <div className="portal-kpi-sub">Scheduled for your batch</div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">Average score</div>
          <div className="portal-kpi-value">
            {stats.overall !== null && stats.overall !== undefined ? `${stats.overall}%` : '-'}
          </div>
          <div className="portal-kpi-sub">Across your attempts</div>
        </div>
      </div>

      <div className="portal-section-card">
        <h2 className="portal-section-title">Quick access</h2>
        <div className="portal-card-grid-2">
          <button
            type="button"
            className="portal-btn-primary"
            style={{ width: '100%', justifyContent: 'space-between', padding: '12px 16px' }}
            onClick={() => onOpenLevel?.('A1')}
          >
            <span>Go to A1 Practice Tests</span>
            <span>&rarr;</span>
          </button>
          <button
            type="button"
            className="portal-btn-outline"
            style={{ width: '100%', justifyContent: 'space-between', padding: '12px 16px' }}
            onClick={() => onOpenLevel?.('A2')}
          >
            <span>Go to A2 Practice Tests</span>
            <span>&rarr;</span>
          </button>
        </div>
      </div>

      <div className="portal-section-card">
        <h2 className="portal-section-title">Next scheduled exam</h2>
        {nextExam ? (
          <div className="portal-next-exam">
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-primary)', marginBottom: 4 }}>
                {nextExam.title}
              </div>
              <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                {formatDateTime(nextExam.start_time)} &middot; {nextExam.duration_minutes} minutes &middot; {nextExam.batch_name}
              </div>
            </div>
            <button
              type="button"
              className="portal-btn-primary"
              onClick={() => onNavigate('assigned')}
            >
              View assigned exams
            </button>
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No upcoming exams scheduled for your batch right now.
          </div>
        )}
      </div>

      <div className="portal-section-card">
        <h2 className="portal-section-title">Continue preparing</h2>
        <div className="portal-card-grid-2">
          {featuredPapers.length > 0 ? (
            featuredPapers.map((paper) => {
              const modCount = Array.isArray(paper.modules) ? paper.modules.length : 0;
              return (
                <div key={paper.id} className="portal-practice-card">
                  <div className="portal-practice-head">
                    <span className="portal-pill">
                      {paper.level} &middot; {paper.category_name || 'Practice'}
                    </span>
                    <span className="portal-version">{modCount} modules</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>
                    {paper.name || paper.id}
                  </div>
                  <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                    Published test &middot; Ready for practice
                  </div>
                  <button
                    type="button"
                    className="portal-btn-primary"
                    style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
                    onClick={() => onSelectTest?.(paper.id)}
                  >
                    Start practice
                  </button>
                </div>
              );
            })
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              No published practice tests available yet.
            </div>
          )}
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

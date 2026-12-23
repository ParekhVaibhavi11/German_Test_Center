import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Target,
} from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { fetchStudentSessions } from '../../services/api/sessions.api.js';
import { fetchDashboardStats, fetchMyAttempts } from '../../services/api/attempts.api.js';

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTimeRange(startTime, endTime, durationMinutes) {
  if (!startTime) return durationMinutes ? `${durationMinutes} minutes` : 'TBA';
  const start = new Date(startTime);
  const s = start.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  if (!endTime) return `${s}${durationMinutes ? ` • ${durationMinutes} mins` : ''}`;
  const end = new Date(endTime);
  const e = end.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${s} – ${e}`;
}

export default function StudentDashboardView({
  user,
  onSelectTest,
  onNavigate,
  onOpenLevel,
}) {
  const [papers, setPapers] = useState([]);
  const [allowedLevels, setAllowedLevels] = useState([]);
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [recentAttempts, setRecentAttempts] = useState([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [stats, setStats] = useState({
    listening: 0,
    reading: 0,
    grammar: 0,
    writing: 0,
    overall: null,
  });

  const loadDashboard = useCallback(async () => {
    try {
      const [libRes, coursesRes, sessRes, statsRes, myRes] = await Promise.all([
        apiRequest('/library').catch(() => ({ papers: [] })),
        apiRequest('/student/courses').catch(() => ({ courses: [] })),
        fetchStudentSessions().catch(() => ({ sessions: [] })),
        fetchDashboardStats().catch(() => ({ moduleAverages: {} })),
        fetchMyAttempts().catch(() => ({ attempts: [] })),
      ]);

      const loadedPapers = libRes.papers || [];
      setPapers(loadedPapers);
      setAllowedLevels(
        Array.isArray(libRes.allowedLevels)
          ? libRes.allowedLevels
          : [...new Set(loadedPapers.map((p) => p.level).filter(Boolean))]
      );
      setCourses(coursesRes.courses || []);
      setSessions(sessRes.sessions || []);

      if (statsRes?.moduleAverages) {
        setStats(statsRes.moduleAverages);
      }

      const allAttempts = myRes.attempts || [];
      const submitted = allAttempts.filter((a) => a.status !== 'in_progress');
      setCompletedCount(submitted.length);
      setRecentAttempts(submitted.slice(0, 3));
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

  const primaryCourse = courses[0] || null;
  const courseLevelLabel =
    primaryCourse?.effective_level ||
    user?.course_level ||
    allowedLevels[0] ||
    '';
  const headerSubtitle = primaryCourse
    ? `German ${courseLevelLabel || primaryCourse.level} • ${primaryCourse.name}`
    : courseLevelLabel
      ? `German ${courseLevelLabel}`
      : 'Your German CBT preparation overview';

  const moduleBars = [
    { label: 'Listening', pct: Math.round(stats.listening ?? 0) },
    { label: 'Reading', pct: Math.round(stats.reading ?? 0) },
    { label: 'Grammar', pct: Math.round(stats.grammar ?? 0) },
    { label: 'Writing', pct: Math.round(stats.writing ?? 0) },
  ];

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Welcome back, {user?.name || 'Student'}!</h1>
          <p className="portal-page-sub">{headerSubtitle}</p>
        </div>
        {allowedLevels.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {allowedLevels.map((lvl, idx) => (
              <button
                key={lvl}
                type="button"
                className={idx === 0 ? 'portal-btn-primary' : 'portal-btn-outline'}
                onClick={() => onOpenLevel?.(lvl)}
              >
                <span>Go to {lvl} Practice</span>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4 KPI Cards */}
      <div className="portal-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="portal-kpi-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FileText size={20} />
          </span>
          <div>
            <div className="portal-kpi-label">Available practice tests</div>
            <div className="portal-kpi-value">{papers.length}</div>
          </div>
        </div>

        <div className="portal-kpi-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Calendar size={20} />
          </span>
          <div>
            <div className="portal-kpi-label">Upcoming exams</div>
            <div className="portal-kpi-value">{upcomingSessions.length}</div>
          </div>
        </div>

        <div className="portal-kpi-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={20} />
          </span>
          <div>
            <div className="portal-kpi-label">Completed attempts</div>
            <div className="portal-kpi-value">{completedCount}</div>
          </div>
        </div>

        <div className="portal-kpi-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <BarChart3 size={20} />
          </span>
          <div>
            <div className="portal-kpi-label">Average released score</div>
            <div className="portal-kpi-value">
              {stats.overall !== null && stats.overall !== undefined ? `${stats.overall}%` : '-'}
            </div>
          </div>
        </div>
      </div>

      {/* Middle 2-Column Row: Upcoming Examination + Module-wise Performance */}
      <div className="portal-card-grid-2" style={{ marginBottom: 20 }}>
        <div
          className="portal-section-card"
          style={{ marginBottom: 0, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
        >
          <div
            style={{
              background: 'var(--accent-blue)',
              color: '#ffffff',
              padding: '11px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 700,
              fontSize: '0.94rem',
            }}
          >
            <Calendar size={16} />
            <span>Upcoming examination</span>
          </div>

          <div style={{ padding: 18, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
            {nextExam ? (
              <>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1.08rem', color: 'var(--text-primary)' }}>
                      {nextExam.title}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        flexWrap: 'wrap',
                        marginTop: 8,
                        fontSize: '0.82rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Calendar size={14} color="var(--text-muted)" />
                        {formatDate(nextExam.start_time)}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Clock size={14} color="var(--text-muted)" />
                        {formatTimeRange(nextExam.start_time, nextExam.end_time, nextExam.duration_minutes)}
                      </span>
                    </div>
                  </div>
                  <span className={`portal-badge ${nextExam.status === 'open' ? 'green' : 'indigo'}`}>
                    {nextExam.status === 'open' ? 'Live now' : 'Scheduled'}
                  </span>
                </div>

                <div>
                  <button
                    type="button"
                    className="portal-btn-primary"
                    onClick={() => onNavigate?.('assigned')}
                  >
                    <FileText size={14} />
                    <span>View instructions</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '12px 0' }}>
                No upcoming exams scheduled for your batch right now.
              </div>
            )}
          </div>
        </div>

        <div className="portal-section-card" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 className="portal-section-title" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={17} color="var(--accent-blue)" />
              Module-wise performance
            </h2>
            <span className="portal-pill">
              Overall{courseLevelLabel ? ` (${courseLevelLabel})` : ''}
              {stats.overall !== null && stats.overall !== undefined ? `: ${stats.overall}%` : ''}
            </span>
          </div>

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

      {/* Recommended Practice for You */}
      <div className="portal-section-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 className="portal-section-title" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Target size={17} color="var(--accent-blue)" />
            Recommended practice for you
          </h2>
          {allowedLevels.length > 0 && (
            <button
              type="button"
              className="portal-back-btn"
              style={{ marginBottom: 0, fontSize: '0.8rem' }}
              onClick={() => onOpenLevel?.(allowedLevels[0])}
            >
              Browse all <ArrowRight size={13} />
            </button>
          )}
        </div>

        {featuredPapers.length > 0 ? (
          <div className="portal-card-grid-2">
            {featuredPapers.map((paper) => {
              const modCount = Array.isArray(paper.modules) ? paper.modules.length : 0;
              return (
                <div
                  key={paper.id}
                  className="portal-practice-card"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <span
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 10,
                        background: 'var(--accent-blue-soft)',
                        color: 'var(--accent-blue)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <BookOpen size={18} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-primary)' }}>
                        {paper.name || paper.id}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {paper.level} • {paper.category_name || 'Practice'} • {modCount} modules
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="portal-btn-primary"
                    onClick={() => onSelectTest?.(paper.id)}
                  >
                    <span>Start practice</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {allowedLevels.length === 0
              ? 'No active course level assigned yet. Contact your administrator to unlock practice materials.'
              : 'No published practice tests available yet.'}
          </div>
        )}
      </div>

      {/* Recent Results */}
      <div className="portal-section-card" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 className="portal-section-title" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={17} color="var(--accent-blue)" />
            Recent results
          </h2>
          <button
            type="button"
            className="portal-back-btn"
            style={{ marginBottom: 0, fontSize: '0.8rem' }}
            onClick={() => onNavigate?.('results')}
          >
            View all results <ArrowRight size={13} />
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="portal-table">
            <thead>
              <tr>
                <th>Test</th>
                <th>Date</th>
                <th>Score</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recentAttempts.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: 'var(--text-muted)' }}>
                    No completed attempts yet. Start a practice test to see your results here.
                  </td>
                </tr>
              ) : (
                recentAttempts.map((a) => {
                  const isReleased = a.status === 'graded';
                  const pct =
                    a.max_score > 0
                      ? Math.round((Number(a.total_score || 0) / Number(a.max_score)) * 100)
                      : a.objective_max_score > 0
                        ? Math.round((Number(a.objective_score || 0) / Number(a.objective_max_score)) * 100)
                        : 0;
                  return (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {a.paper_name || a.test_title || a.paper_id || 'German CBT'}
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {formatDate(a.submitted_at || a.started_at)}
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{pct}%</td>
                      <td>
                        <span className={`portal-badge ${isReleased ? 'green' : 'amber'}`}>
                          {isReleased ? 'Released' : 'Pending review'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="portal-btn-outline"
                          style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                          onClick={() => onNavigate?.('results')}
                        >
                          <Eye size={13} />
                          View result
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

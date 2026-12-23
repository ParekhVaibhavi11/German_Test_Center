import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarClock,
  Clock,
  GraduationCap,
  Search,
  Users,
  X,
} from 'lucide-react';
import { apiRequest } from '../../services/api.js';

function formatEnrolledDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function StudentCoursesView({ onOpenLevel, onNavigate }) {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCourses = useCallback(async () => {
    try {
      setError('');
      const data = await apiRequest('/student/courses');
      setCourses(data.courses || []);
    } catch (err) {
      setError(err.message || 'Failed to load enrolled courses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
    window.addEventListener('focus', loadCourses);
    const timer = setInterval(loadCourses, 20000);
    return () => {
      window.removeEventListener('focus', loadCourses);
      clearInterval(timer);
    };
  }, [loadCourses]);

  const filtered = courses.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const teacherNames = (c.teachers || []).map((t) => t.name).join(' ').toLowerCase();
    const effectiveLevel = (c.effective_level || c.level || '').toLowerCase();
    return (
      (c.name || '').toLowerCase().includes(q) ||
      effectiveLevel.includes(q) ||
      (c.batch_level || '').toLowerCase().includes(q) ||
      teacherNames.includes(q)
    );
  });

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">My courses &amp; batches</h1>
          <p className="portal-page-sub">
            Live batch schedule, assigned instructor, and course material access
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="portal-header-search">
            <Search size={14} className="portal-header-search-icon" />
            <input
              type="text"
              className="portal-header-search-input"
              style={{ width: 260, paddingRight: 28 }}
              placeholder="Search batch, course (A1/A2/B1), teacher..."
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
          <button type="button" className="portal-btn-outline" onClick={loadCourses}>
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="auth-alert error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
          Loading courses...
        </div>
      ) : filtered.length === 0 ? (
        <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
          {courses.length === 0
            ? 'You are not assigned to any batch yet. Please contact your administrator.'
            : 'No courses match your search.'}
        </div>
      ) : (
        <div className="portal-card-grid-2">
          {filtered.map((course) => {
            const effectiveLevel = course.effective_level || course.level || 'A1';
            const hasIndividualCourse = Boolean(course.student_course_level);
            const batchLevel = course.batch_level || course.level;
            return (
              <div
                key={course.id}
                className="portal-practice-card"
                style={{
                  borderTop: '3px solid var(--accent-blue)',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="portal-practice-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="portal-pill">German {effectiveLevel}</span>
                      <span
                        className="portal-badge indigo"
                        style={{ fontSize: '0.72rem' }}
                      >
                        {hasIndividualCourse ? 'Assigned Course' : `Batch Level (${batchLevel})`}
                      </span>
                    </div>
                    <span className={`portal-badge ${course.is_active ? 'green' : 'gray'}`}>
                      {course.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                      {course.name}
                    </div>
                    {course.description && (
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {course.description}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                      gap: 8,
                      padding: 10,
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--text-secondary)' }}>
                      <Clock size={14} color="var(--accent-blue)" />
                      <span>
                        <strong style={{ color: 'var(--text-primary)' }}>Timing:</strong>{' '}
                        {course.timing || 'TBA'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--text-secondary)' }}>
                      <Calendar size={14} color="var(--accent-blue)" />
                      <span>
                        <strong style={{ color: 'var(--text-primary)' }}>Enrolled:</strong>{' '}
                        {formatEnrolledDate(course.assigned_at)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--text-secondary)', gridColumn: '1 / -1' }}>
                      <GraduationCap size={14} color="var(--accent-blue)" />
                      <span>
                        <strong style={{ color: 'var(--text-primary)' }}>Instructor:</strong>{' '}
                        {course.teachers?.length
                          ? course.teachers.map((t) => `${t.name}${t.email ? ` (${t.email})` : ''}`).join(', ')
                          : 'Not assigned yet'}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: '1px solid var(--border-color)',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                        <Users size={12} /> Students
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-primary)', marginTop: 2 }}>
                        {course.student_count ?? 0}
                      </div>
                    </div>
                    <div
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: '1px solid var(--border-color)',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                        <BookOpen size={12} /> {effectiveLevel} Tests
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-primary)', marginTop: 2 }}>
                        {course.published_test_count ?? 0}
                      </div>
                    </div>
                    <div
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: '1px solid var(--border-color)',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                        <CalendarClock size={12} /> Exams
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--text-primary)', marginTop: 2 }}>
                        {course.upcoming_exam_count ?? 0}
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
                  <button
                    type="button"
                    className="portal-btn-primary"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => onOpenLevel?.(effectiveLevel)}
                  >
                    <span>Open {effectiveLevel} Practice</span>
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="portal-btn-outline"
                    onClick={() => onNavigate?.('assigned')}
                  >
                    Assigned Exams
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

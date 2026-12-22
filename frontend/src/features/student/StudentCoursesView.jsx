import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../../services/api.js';

export default function StudentCoursesView() {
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
    return () => window.removeEventListener('focus', loadCourses);
  }, [loadCourses]);

  const filtered = courses.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const teacherNames = (c.teachers || []).map((t) => t.name).join(' ').toLowerCase();
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.level || '').toLowerCase().includes(q) ||
      teacherNames.includes(q)
    );
  });

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">My courses</h1>
          <p className="portal-page-sub">Batches you are currently enrolled in</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="portal-header-search">
            <Search size={14} className="portal-header-search-icon" />
            <input
              type="text"
              className="portal-header-search-input"
              placeholder="Search courses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="button" className="portal-btn-outline" onClick={loadCourses}>
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="portal-section-card" style={{ color: '#b91c1c', borderColor: '#fecaca', background: '#fef2f2' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>Loading courses...</div>
      ) : filtered.length === 0 ? (
        <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
          {courses.length === 0
            ? 'You are not assigned to any batch yet. Please contact your administrator.'
            : 'No courses match your search.'}
        </div>
      ) : (
        <div className="portal-card-grid-2">
          {filtered.map((course) => (
            <div key={course.id} className="portal-practice-card">
              <div className="portal-practice-head">
                <span className="portal-pill">{course.level}</span>
                <span className="portal-version">{course.is_active ? 'Active' : 'Inactive'}</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                {course.name}
              </div>
              {course.description && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{course.description}</div>
              )}
              <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                <strong>Timing:</strong> {course.timing || 'TBA'}
              </div>
              <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                <strong>Teacher:</strong>{' '}
                {course.teachers?.length
                  ? course.teachers.map((t) => t.name).join(', ')
                  : 'Not assigned yet'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

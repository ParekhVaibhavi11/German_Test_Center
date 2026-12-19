import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../services/api.js';

export default function StudentCoursesView() {
  const [courses, setCourses] = useState([]);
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

  return (
    <div>
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">My courses</h1>
          <p className="portal-page-sub">Batches you are currently enrolled in</p>
        </div>
        <button type="button" className="portal-btn-outline" onClick={loadCourses}>
          Refresh
        </button>
      </div>

      {error && (
        <div className="portal-section-card" style={{ color: '#b91c1c', borderColor: '#fecaca', background: '#fef2f2' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="portal-section-card" style={{ color: '#6b7280' }}>Loading courses...</div>
      ) : courses.length === 0 ? (
        <div className="portal-section-card" style={{ color: '#6b7280' }}>
          You are not assigned to any batch yet. Please contact your administrator.
        </div>
      ) : (
        <div className="portal-card-grid-2">
          {courses.map((course) => (
            <div key={course.id} className="portal-practice-card">
              <div className="portal-practice-head">
                <span className="portal-pill">{course.level}</span>
                <span className="portal-version">{course.is_active ? 'Active' : 'Inactive'}</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#111827' }}>
                {course.name}
              </div>
              {course.description && (
                <div style={{ fontSize: '0.85rem', color: '#4b5563' }}>{course.description}</div>
              )}
              <div style={{ fontSize: '0.825rem', color: '#6b7280' }}>
                <strong>Timing:</strong> {course.timing || 'TBA'}
              </div>
              <div style={{ fontSize: '0.825rem', color: '#6b7280' }}>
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

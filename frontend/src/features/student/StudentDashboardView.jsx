import React from 'react';

const MODULE_PERFORMANCE = [
  { label: 'Listening', pct: 72 },
  { label: 'Reading', pct: 84 },
  { label: 'Grammar', pct: 65 },
  { label: 'Writing', pct: 76 },
];

export default function StudentDashboardView({
  user,
  tests = [],
  onSelectTest,
  onNavigate,
  onOpenLevel,
}) {
  const featuredTests = tests.slice(0, 2);

  return (
    <div>
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Dashboard</h1>
          <p className="portal-page-sub">Welcome back, {user.name}</p>
        </div>
      </div>

      <div className="portal-kpi-grid">
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">Available practice</div>
          <div className="portal-kpi-value">{tests.length}</div>
          <div className="portal-kpi-sub">Eligible tests</div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">Upcoming exams</div>
          <div className="portal-kpi-value">2</div>
          <div className="portal-kpi-sub">Check your schedule</div>
        </div>
        <div className="portal-kpi-card">
          <div className="portal-kpi-label">Average score</div>
          <div className="portal-kpi-value">78%</div>
          <div className="portal-kpi-sub">Released results</div>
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
        <div className="portal-next-exam">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#111827', marginBottom: 4 }}>
              German A1 Mock Test 01
            </div>
            <div style={{ fontSize: '0.825rem', color: '#6b7280' }}>
              20 Dec &middot; 10:00 AM &middot; 90 minutes
            </div>
          </div>
          <button
            type="button"
            className="portal-btn-primary"
            onClick={() => onNavigate('assigned')}
          >
            View instructions
          </button>
        </div>
      </div>

      <div className="portal-section-card">
        <h2 className="portal-section-title">Continue preparing</h2>
        <div className="portal-card-grid-2">
          {featuredTests.length > 0 ? (
            featuredTests.map((test, idx) => (
              <div key={test.id} className="portal-practice-card">
                <div className="portal-practice-head">
                  <span className="portal-pill">
                    {test.level || (idx === 0 ? 'A1' : 'A2')} &middot; {idx === 0 ? 'Regular' : 'Fastrack'}
                  </span>
                  <span className="portal-version">v{idx === 0 ? 2 : 1}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: '#111827' }}>
                  {test.title || test.name}
                </div>
                <div style={{ fontSize: '0.825rem', color: '#6b7280' }}>
                  {test.modules?.length ? `${test.modules.length} modules` : '4 modules'} &middot; 100 marks
                </div>
                <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                  Practice &middot; Attempts according to assignment
                </div>
                <button
                  type="button"
                  className="portal-btn-primary"
                  style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
                  onClick={() => onSelectTest?.(test.id)}
                >
                  View test
                </button>
              </div>
            ))
          ) : (
            <div style={{ color: '#6b7280', fontSize: '0.875rem' }}>
              No practice tests available yet.
            </div>
          )}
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

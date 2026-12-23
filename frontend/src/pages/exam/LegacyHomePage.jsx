import React, { useState } from 'react';
import { Download, Eye, FileText, GraduationCap, UserRound } from 'lucide-react';
import { MODULE_META } from '../../app/config';
import { BrandMark } from '../../components/common/BrandMark';
import { TestCard } from '../../components/common/TestCard';
import { InteractiveReportModal } from '../../features/reports/InteractiveReportModal';
import { downloadCompleteReport } from '../../utils/report';

export function HomePage({ profile, selectedTest, moduleStatuses, onStart, onChangeStudent, onChangeTest }) {
  const [showReport, setShowReport] = useState(false);
  const activeModules = selectedTest.modules || ['listening', 'reading', 'writing'];
  const completedCount = activeModules.filter((m) => moduleStatuses[m]?.completedAt).length;
  const allModulesCompleted = true;

  return (
    <div className="portal-dashboard-layout">
      {showReport && (
        <InteractiveReportModal
          profile={profile}
          selectedTest={selectedTest}
          onClose={() => setShowReport(false)}
        />
      )}
      <header className="test-portal-topbar">
        <div className="test-portal-topbar-inner">
          <BrandMark />
          <div className="portal-header-student-tag">
            <span className="student-tag-label">Candidate</span>
            <strong className="student-tag-name">{profile?.studentName || 'Student'}</strong>
          </div>
        </div>
      </header>

      <main className="portal-dashboard-main">
        <div className="portal-dashboard-container">
          <section className="portal-dashboard-hero">
            <div className="dashboard-hero-content">
              <span className="portal-badge primary">
                <GraduationCap size={15} /> German Level {selectedTest.level || 'A1'}
              </span>
              <h1>Computer-Based Examination Dashboard</h1>
              <p className="dashboard-hero-subtitle">
                Complete your assigned test modules below. Follow the on-screen German instructions carefully for each section.
              </p>
              <div className="dashboard-hero-actions">
                <button className="secondary-button" onClick={onChangeTest}>
                  <FileText size={16} /> Switch Assessment Paper
                </button>
                <button className="secondary-button" onClick={onChangeStudent}>
                  <UserRound size={16} /> Edit Candidate Details
                </button>
                {allModulesCompleted ? (
                  <>
                    <button className="primary-button" onClick={() => setShowReport(true)}>
                      <Eye size={16} /> View Examination Report
                    </button>
                    <button className="secondary-button" onClick={() => downloadCompleteReport(profile, selectedTest)}>
                      <Download size={16} /> Download Results
                    </button>
                  </>
                ) : (
                  <span className="portal-badge" style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)', border: '1px solid var(--border-strong)', padding: '8px 14px', borderRadius: '8px', fontSize: '0.85rem' }}>
                    🔒 Report locked until all modules are completed ({completedCount}/{activeModules.length})
                  </span>
                )}
              </div>
            </div>

            <div className="dashboard-hero-summary-card">
              <div className="summary-card-level-badge">{selectedTest.level || 'A1'}</div>
              <div className="summary-card-details">
                <span className="summary-card-title">Assessment Level</span>
                <span className="summary-card-sub">Common European Framework (CEFR)</span>
              </div>
            </div>
          </section>

          <section className="portal-modules-section">
            <div className="section-title-bar">
              <h2>Examination Modules</h2>
              <span className="section-count-tag">
                {(selectedTest.modules || ['listening', 'reading', 'writing']).length} Sections
              </span>
            </div>

            <div className="portal-modules-grid">
              {(selectedTest.modules || ['listening', 'reading', 'writing']).map((moduleId) => {
                const meta = MODULE_META[moduleId];
                if (!meta) return null;
                const status = moduleStatuses[moduleId];
                return (
                  <TestCard
                    key={moduleId}
                    icon={<meta.Icon size={26} />}
                    title={meta.title}
                    subtitle={meta.subtitle}
                    text={meta.text}
                    onClick={() => onStart(moduleId)}
                    status={status}
                  />
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

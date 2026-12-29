import React, { useEffect, useMemo, useState } from 'react';
import { Award, Check, Download, Filter, Printer, X } from 'lucide-react';
import { generateEvaluationData, downloadCompleteReport } from '../../../utils/report';

export function InteractiveReportModal({ profile, selectedTest, onClose }) {
  useEffect(() => {
    document.body.classList.add('printing-report-modal');
    return () => document.body.classList.remove('printing-report-modal');
  }, []);

  const data = useMemo(() => generateEvaluationData(profile, selectedTest), [profile, selectedTest]);
  const [activeTab, setActiveTab] = useState('all');
  const [filterResult, setFilterResult] = useState('all');

  const filteredModules = useMemo(() => {
    if (activeTab === 'all') return data.moduleResults;
    return data.moduleResults.filter((m) => m.id === activeTab);
  }, [data.moduleResults, activeTab]);

  const totalQuestions = useMemo(() => {
    return data.moduleResults.reduce((acc, m) => acc + (m.rows ? m.rows.length : 0), 0);
  }, [data.moduleResults]);

  const totalCorrectQuestions = useMemo(() => {
    return data.moduleResults.reduce((acc, m) => acc + (m.rows ? m.rows.filter((r) => r.ok).length : 0), 0);
  }, [data.moduleResults]);

  return (
    <div className="report-modal-backdrop" onClick={onClose}>
      <div className="report-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="report-modal-header">
          <div className="report-modal-title">
            <div className="report-modal-title-row">
              <span className="report-cert-badge"><Award size={15} /> Official Transcript</span>
              <h2>Examination Evaluation Report</h2>
            </div>
            <span>Bright Future Foundation · German Computer-Based Assessment</span>
          </div>
          <div className="report-modal-header-actions">
            <button className="primary-button compact" onClick={() => downloadCompleteReport(profile, selectedTest)}>
              <Download size={15} /> Download Results
            </button>
            <button className="secondary-button compact" onClick={() => window.print()}>
              <Printer size={15} /> Print / PDF
            </button>
            <button className="icon-close-button" onClick={onClose} aria-label="Close modal">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="report-modal-body">
          <div className="report-meta-grid">
            <div className="report-meta-item">
              <span className="meta-label">Candidate Name</span>
              <strong className="meta-value">{data.studentName}</strong>
            </div>
            <div className="report-meta-item">
              <span className="meta-label">Paper / Test Title</span>
              <strong className="meta-value">{data.testName}</strong>
            </div>
            <div className="report-meta-item">
              <span className="meta-label">Assessment Level</span>
              <strong className="meta-value">CEFR Level {data.level}</strong>
            </div>
            <div className="report-meta-item">
              <span className="meta-label">Final Evaluation</span>
              <span className={`report-status-badge ${data.percentage >= 60 ? 'status-pass' : 'status-practice'}`}>
                {data.percentage >= 60 ? <Check size={14} style={{ display: 'inline', marginRight: 4 }} /> : <X size={14} style={{ display: 'inline', marginRight: 4 }} />}
                {data.status} ({data.percentage}%)
              </span>
            </div>
          </div>

          <div className="report-score-cards-row">
            <div className="report-summary-score-card total-score">
              <span className="card-label">Overall Score</span>
              <div className="card-marks">{data.totalObtained} / {data.totalMax}</div>
              <div className="card-progress-bar">
                <div className="card-progress-fill" style={{ width: `${Math.min(100, Math.max(0, data.percentage))}%` }} />
              </div>
              <span className="card-sub">{data.percentage}% Overall Accuracy · {totalCorrectQuestions}/{totalQuestions} Questions</span>
            </div>
            {data.moduleResults.map((m) => {
              if (m.isManualReview) {
                return (
                  <div className="report-summary-score-card" key={m.id}>
                    <span className="card-label">{m.id}</span>
                    <div className="card-marks" style={{ fontSize: '18px', color: 'var(--text-muted)' }}>Manual Review</div>
                    <div className="card-progress-bar light">
                      <div className="card-progress-fill accent" style={{ width: '0%' }} />
                    </div>
                    <span className="card-sub">Pending Review · Max {m.total} Marks</span>
                  </div>
                );
              }
              const modPct = m.total > 0 ? Math.round((m.correct / m.total) * 100) : 0;
              return (
                <div className="report-summary-score-card" key={m.id}>
                  <span className="card-label">{m.id}</span>
                  <div className="card-marks">{m.correct} / {m.total}</div>
                  <div className="card-progress-bar light">
                    <div className="card-progress-fill accent" style={{ width: `${Math.min(100, Math.max(0, modPct))}%` }} />
                  </div>
                  <span className="card-sub">{modPct}% Score ({m.correct}/{m.total} Marks)</span>
                </div>
              );
            })}
          </div>

          <div className="report-filter-toolbar">
            <div className="report-module-tabs">
              <button
                className={`report-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All Modules ({data.moduleResults.length})
              </button>
              {data.moduleResults.map((m) => (
                <button
                  key={m.id}
                  className={`report-tab-btn ${activeTab === m.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(m.id)}
                >
                  {m.id.charAt(0).toUpperCase() + m.id.slice(1)} ({m.isManualReview ? `Pending / ${m.total} M` : `${m.correct}/${m.total} M`})
                </button>
              ))}
            </div>

            <div className="report-status-filter">
              <span className="filter-label"><Filter size={13} /> Filter:</span>
              <button
                className={`filter-btn ${filterResult === 'all' ? 'active' : ''}`}
                onClick={() => setFilterResult('all')}
              >
                All
              </button>
              <button
                className={`filter-btn filter-btn-pass ${filterResult === 'correct' ? 'active' : ''}`}
                onClick={() => setFilterResult('correct')}
              >
                ✓ Correct
              </button>
              <button
                className={`filter-btn filter-btn-fail ${filterResult === 'incorrect' ? 'active' : ''}`}
                onClick={() => setFilterResult('incorrect')}
              >
                ✗ Incorrect
              </button>
            </div>
          </div>

          <div className="report-detailed-sections">
            {filteredModules.map((m) => {
              const visibleRows = (m.rows || []).filter((r) => {
                if (filterResult === 'correct') return r.ok;
                if (filterResult === 'incorrect') return !r.ok;
                return true;
              });

              return (
                <div className="report-module-block" key={m.id}>
                  <div className="report-module-block-header">
                    <div>
                      <h3>{m.title}</h3>
                      <span className="report-module-subtext">Module ID: {m.id.toUpperCase()}</span>
                    </div>
                    <span className="report-block-score">
                      {m.isManualReview ? `Pending Faculty Review · Max ${m.total} Marks` : `${m.correct} / ${m.total} Marks`}
                    </span>
                  </div>

                  {visibleRows.length > 0 ? (
                    <div className="report-table-wrap">
                      <table className="report-evaluation-table">
                        <thead>
                          <tr>
                            <th style={{ width: '70px' }}>Frage #</th>
                            <th style={{ width: '32%' }}>Question / Statement</th>
                            <th>Candidate Response</th>
                            <th>Expected Answer Key</th>
                            <th style={{ width: '90px', textAlign: 'center' }}>Marks</th>
                            <th style={{ width: '120px', textAlign: 'center' }}>Result</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visibleRows.map((row) => (
                            <tr key={row.q} className={row.ok ? 'row-pass' : 'row-fail'}>
                              <td><strong className="q-badge">Q{row.q}</strong></td>
                              <td className="cell-prompt">
                                {row.questionText ? row.questionText : <em style={{ color: 'var(--text-muted)' }}>Frage {row.q}</em>}
                              </td>
                              <td className="cell-student">
                                {row.student ? String(row.student) : <span className="empty-response">[No Answer Submitted]</span>}
                              </td>
                              <td className="cell-expected">{row.correct ? String(row.correct) : '-'}</td>
                              <td style={{ textAlign: 'center', fontWeight: '700' }}>
                                <span className={`marks-badge ${row.ok ? 'marks-pass' : 'marks-fail'}`}>
                                  {row.marksObtained} / {row.maxMarks}
                                </span>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <span className={`eval-pill ${row.ok ? 'pill-correct' : 'pill-wrong'}`}>
                                  {row.ok ? <><Check size={12} /> Correct</> : <><X size={12} /> Incorrect</>}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : m.rows && m.rows.length > 0 ? (
                    <div className="report-empty-filter-note">
                      No questions matching "{filterResult}" filter in this section.
                    </div>
                  ) : null}

                  {m.textResponse && (
                    <div className="report-writing-review">
                      <div className="writing-review-label">Candidate Written Submission (Faculty Evaluation):</div>
                      <div className="writing-review-content">{m.textResponse}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

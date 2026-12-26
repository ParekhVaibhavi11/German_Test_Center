import React, { useEffect, useMemo, useState } from 'react';
import './result-detail.css';
import './score-ring.css';
import '../../../shared/styles/performance.css';
import { BookOpen, ChevronLeft, Mic, PenLine, Printer } from 'lucide-react';
import { testService } from '../../../services/testService.js';
import { gradeAttemptSpeaking, gradeAttemptWriting } from '../../../shared/api/attempts.api.js';
import { acceptedAnswersFor, isCorrect, objectiveRows } from '../../../utils/report.js';
import StudentPaperReviewPage from '../../practice-review/PracticeReview.jsx';
import { ScoreRing } from './ScoreBadges.jsx';

const OBJECTIVE_MODULES = [
  { key: 'listening', label: 'Listening (Hören)', short: 'Listening' },
  { key: 'reading', label: 'Reading (Lesen)', short: 'Reading' },
  { key: 'grammar', label: 'Grammar (Grammatik)', short: 'Grammar' },
];

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatElapsedDuration(startedAt, submittedAt) {
  if (!startedAt) return '-';
  if (!submittedAt) return 'In progress';
  const diffMs = Math.max(0, new Date(submittedAt).getTime() - new Date(startedAt).getTime());
  const totalSec = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function getStatusBadge(status) {
  if (status === 'graded') return { label: 'Graded', tone: 'green' };
  if (status === 'pending_review') return { label: 'Pending review', tone: 'amber' };
  return { label: 'In progress', tone: 'indigo' };
}

function normalizeAnswersMap(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    out[String(k)] = v;
  }
  return out;
}

export default function AttemptResultPage({
  attempt: initialAttempt,
  testBundle: initialBundle = null,
  backLabel = 'Go to dashboard',
  allowReview = false,
  initialReview = false,
  initialTab = 'overview',
  staff = false,
  onGraded = null,
  onBack,
}) {
  const [attempt, setAttempt] = useState(initialAttempt);
  const [tab, setTab] = useState(initialTab || 'overview');
  const [bundle, setBundle] = useState(initialBundle);
  const [loadingBundle, setLoadingBundle] = useState(false);
  const [reviewing, setReviewing] = useState(initialReview);

  const [editingWriting, setEditingWriting] = useState(false);
  const [writingScoreInput, setWritingScoreInput] = useState('');
  const [writingMaxInput, setWritingMaxInput] = useState('');
  const [writingFeedbackInput, setWritingFeedbackInput] = useState('');
  const [writingSaving, setWritingSaving] = useState(false);
  const [writingError, setWritingError] = useState('');

  const [speakingScoreInput, setSpeakingScoreInput] = useState('');
  const [speakingMaxInput, setSpeakingMaxInput] = useState('25');
  const [speakingFeedbackInput, setSpeakingFeedbackInput] = useState('');
  const [speakingSaving, setSpeakingSaving] = useState(false);
  const [speakingMsg, setSpeakingMsg] = useState('');
  const [speakingError, setSpeakingError] = useState('');

  useEffect(() => {
    setAttempt(initialAttempt);
    const spk = initialAttempt?.responses_json?.speaking;
    setSpeakingScoreInput(spk?.score !== undefined && spk?.score !== null ? String(spk.score) : '');
    setSpeakingMaxInput(spk?.maxScore ? String(spk.maxScore) : '25');
    setSpeakingFeedbackInput(spk?.feedback || '');
    setWritingScoreInput(
      initialAttempt?.writing_score !== undefined && initialAttempt?.writing_score !== null
        ? String(initialAttempt.writing_score)
        : ''
    );
    setWritingMaxInput(initialAttempt?.writing_max ? String(initialAttempt.writing_max) : '25');
    setWritingFeedbackInput(initialAttempt?.writing_feedback || '');
  }, [initialAttempt]);

  useEffect(() => {
    setBundle(initialBundle);
  }, [initialBundle]);

  useEffect(() => {
    if (initialBundle || !attempt?.paper_id) return;
    let active = true;
    setLoadingBundle(true);
    testService
      .getTestById(attempt.paper_id)
      .then((loaded) => {
        if (active) setBundle(loaded);
      })
      .catch(() => {
        // Keep rendering attempt summary even if paper files are unavailable
      })
      .finally(() => {
        if (active) setLoadingBundle(false);
      });
    return () => {
      active = false;
    };
  }, [attempt?.paper_id, initialBundle]);

  const responses = attempt?.responses_json || {};

  const moduleBreakdowns = useMemo(() => {
    return OBJECTIVE_MODULES.map(({ key, label, short }) => {
      const modTest = bundle?.[key];
      const modResp = responses?.[key];
      if (!modTest && !modResp) return null;

      const answers = normalizeAnswersMap(modResp?.answers);
      if (modTest) {
        const rows = objectiveRows(modTest, answers);
        const obtained = rows.reduce((sum, r) => sum + Number(r.marksObtained || 0), 0);
        const max = rows.reduce((sum, r) => sum + Number(r.maxMarks || 0), 0);
        return { key, label, short, rows, obtained, max };
      }

      const fallbackKeys = Object.keys(answers).sort((a, b) => Number(a) - Number(b));
      const rows = fallbackKeys.map((q) => ({
        q,
        questionText: '',
        student: String(answers[q] ?? '').trim(),
        correct: '-',
        marksObtained: null,
        maxMarks: null,
        ok: null,
      }));
      return {
        key,
        label,
        short,
        rows,
        obtained: modResp?.score ?? null,
        max: modResp?.maxScore ?? null,
      };
    }).filter(Boolean);
  }, [bundle, responses]);

  const writingDetails = useMemo(() => {
    const writingTest = bundle?.writing;
    const writingAnswers = responses?.writing?.answers || {};
    const part1Answers = normalizeAnswersMap(writingAnswers.part1);
    const letters =
      writingAnswers.letters && typeof writingAnswers.letters === 'object'
        ? writingAnswers.letters
        : {};
    const tasks = Array.isArray(writingTest?.tasks) ? writingTest.tasks : [];

    const formRows = [];
    const freeTextTasks = [];

    tasks.forEach((task, idx) => {
      if (Array.isArray(task.rows)) {
        task.rows
          .filter((r) => r.q != null)
          .forEach((r) => {
            const qKey = String(r.q);
            const given = String(part1Answers[qKey] ?? '').trim();
            const accepted = acceptedAnswersFor(writingTest?.answerKey?.[qKey]);
            const ok = given ? isCorrect(given, accepted) : false;
            formRows.push({
              q: qKey,
              label: r.label || `Field ${qKey}`,
              given,
              correct: accepted.join(' / '),
              ok,
            });
          });
      } else {
        const tId = task.id || `task-${idx + 1}`;
        const text = letters[tId] ?? (freeTextTasks.length === 0 ? writingAnswers.part2 : '') ?? '';
        freeTextTasks.push({
          id: tId,
          title: task.title || `Writing Task ${idx + 1}`,
          text: String(text || '').trim(),
        });
      }
    });

    if (tasks.length === 0 && writingAnswers) {
      Object.entries(part1Answers).forEach(([qKey, val]) => {
        formRows.push({
          q: qKey,
          label: `Field ${qKey}`,
          given: String(val ?? '').trim(),
          correct: '-',
          ok: null,
        });
      });
      if (Object.keys(letters).length > 0) {
        Object.entries(letters).forEach(([tId, text]) => {
          freeTextTasks.push({ id: tId, title: tId, text: String(text || '').trim() });
        });
      } else if (writingAnswers.part2) {
        freeTextTasks.push({
          id: 'part2',
          title: 'Writing Response',
          text: String(writingAnswers.part2).trim(),
        });
      }
    }

    return { formRows, freeTextTasks };
  }, [bundle?.writing, responses?.writing]);

  if (!attempt) return null;

  const attemptStatus = attempt.status || attempt.attempt_status;
  const badge = getStatusBadge(attemptStatus);
  const computedObjScore = moduleBreakdowns.reduce((s, m) => s + Number(m.obtained || 0), 0);
  const computedObjMax = moduleBreakdowns.reduce((s, m) => s + Number(m.max || 0), 0);
  const objScore =
    Number(attempt.objective_max ?? 0) > 0
      ? Number(attempt.objective_score ?? 0)
      : computedObjScore;
  const objMax =
    Number(attempt.objective_max ?? 0) > 0 ? Number(attempt.objective_max ?? 0) : computedObjMax;

  const hasWritingModule = Boolean(bundle?.writing || responses?.writing);
  const hasWritingScore = attempt.writing_score !== null && attempt.writing_score !== undefined;
  const writingQuestionMarks = Array.isArray(responses?.writing?.questionMarks)
    ? responses.writing.questionMarks
    : [];
  const speakingData = responses?.speaking || null;
  const hasSpeakingScore =
    speakingData && speakingData.score !== null && speakingData.score !== undefined;
  const timeTaken = formatElapsedDuration(attempt.started_at, attempt.submitted_at);

  const handleSaveWriting = async (e) => {
    e.preventDefault();
    setWritingSaving(true);
    setWritingError('');
    try {
      const res = await gradeAttemptWriting(attempt.id, {
        writingScore: Number(writingScoreInput),
        writingMax: Number(writingMaxInput) || 25,
        writingFeedback: writingFeedbackInput,
      });
      if (res?.attempt) {
        setAttempt((prev) => ({ ...prev, ...res.attempt }));
      }
      setEditingWriting(false);
      onGraded?.();
    } catch (err) {
      setWritingError(err.message || 'Could not save writing grade.');
    } finally {
      setWritingSaving(false);
    }
  };

  const handleSaveSpeaking = async (e) => {
    e.preventDefault();
    setSpeakingSaving(true);
    setSpeakingError('');
    setSpeakingMsg('');
    try {
      const res = await gradeAttemptSpeaking(attempt.id, {
        speakingScore: Number(speakingScoreInput),
        speakingMax: Number(speakingMaxInput) || 25,
        speakingFeedback: speakingFeedbackInput,
      });
      if (res?.attempt) {
        setAttempt((prev) => ({ ...prev, ...res.attempt }));
      }
      setSpeakingMsg('Speaking mark saved.');
      onGraded?.();
    } catch (err) {
      setSpeakingError(err.message || 'Could not save speaking mark.');
    } finally {
      setSpeakingSaving(false);
    }
  };

  if (reviewing && attempt?.id) {
    return <StudentPaperReviewPage attemptId={attempt.id} onBack={() => setReviewing(false)} />;
  }

  return (
    <div className="perf perf-panel result-detail printable-result">
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        {onBack ? (
          <button
            type="button"
            className="portal-back-btn"
            style={{ color: 'var(--accent-blue)', paddingLeft: 0 }}
            onClick={onBack}
          >
            <ChevronLeft size={15} />
            {backLabel}
          </button>
        ) : (
          <div />
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {allowReview && attempt?.id && attempt?.status !== 'in_progress' && (
            <button type="button" className="portal-btn-outline" onClick={() => setReviewing(true)}>
              <BookOpen size={15} />
              Review &amp; Revise Paper
            </button>
          )}
          <button type="button" className="portal-btn-primary" onClick={() => window.print()}>
            <Printer size={15} />
            Download result (PDF)
          </button>
        </div>
      </div>

      <div className="perf-detail-head">
        <div>
          <h1 className="perf-detail-name">{attempt.paper_name || attempt.paper_id}</h1>
          <p className="perf-detail-meta">
            {attempt.student_name ? `${attempt.student_name} • ` : ''}
            {attempt.mode === 'exam' ? 'Scheduled exam' : 'Full practice test'}
            {attempt.paper_level ? ` • ${attempt.paper_level}` : ''}
          </p>
        </div>
        <span className={`portal-badge ${badge.tone}`}>
          <span className="portal-status-dot" />
          {badge.label}
        </span>
        <ScoreRing score={objScore} maximum={objMax} />
      </div>

      <nav className="perf-tabs no-print" aria-label="Result modules">
        {[
          { key: 'overview', label: 'Overview' },
          ...moduleBreakdowns.map((mod) => ({ key: mod.key, label: mod.short })),
          ...(hasWritingModule ? [{ key: 'writing', label: 'Writing' }] : []),
          ...(staff || hasSpeakingScore ? [{ key: 'speaking', label: 'Speaking' }] : []),
        ].map((item) => (
          <button
            type="button"
            key={item.key}
            className={tab === item.key ? 'active' : ''}
            aria-current={tab === item.key ? 'page' : undefined}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {tab !== 'overview' &&
        !moduleBreakdowns.some((mod) => mod.key === tab) &&
        !(tab === 'writing' && hasWritingModule) &&
        !(tab === 'speaking' && (staff || hasSpeakingScore)) && (
          <div className="perf-ph-empty">
            <strong>No saved results for this module</strong>
          </div>
        )}
      <div className="perf-metrics result-overview" hidden={tab !== 'overview'}>
        <div className="perf-metric">
          <div className="portal-user-sub">Total Objective Score</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 6 }}>
            {objScore} / {objMax}
          </div>
          {moduleBreakdowns.length > 0 && (
            <div
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
                marginTop: 6,
                display: 'flex',
                flexWrap: 'wrap',
                gap: '4px 10px',
              }}
            >
              {moduleBreakdowns.map((m) => (
                <span key={m.key}>
                  <strong>{m.short}:</strong> {m.obtained ?? 0}/{m.max ?? 0}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="perf-metric">
          <div className="portal-user-sub">Writing Score</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 6 }}>
            {hasWritingScore
              ? `${attempt.writing_score} / ${attempt.writing_max ?? 0}`
              : hasWritingModule
                ? 'Pending'
                : 'Not included'}
          </div>
          {staff && hasWritingModule && (
            <div style={{ marginTop: 8 }}>
              <button
                type="button"
                className="perf-btn perf-btn-ghost perf-modcard-edit no-print"
                onClick={() => {
                  setEditingWriting(true);
                  setTab('writing');
                }}
              >
                <PenLine size={13} /> Edit
              </button>
            </div>
          )}
          {writingQuestionMarks.length > 0 && (
            <div
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
                marginTop: 6,
                display: 'flex',
                flexWrap: 'wrap',
                gap: '4px 10px',
              }}
            >
              {writingQuestionMarks.map((qm, idx) => (
                <span key={qm.id || idx}>
                  <strong>{qm.label || `Q.${idx + 1}`}:</strong> {qm.score}/{qm.maxScore}
                </span>
              ))}
            </div>
          )}
        </div>
        {(staff || hasSpeakingScore) && (
          <div className="perf-metric">
            <div className="portal-user-sub">Speaking</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 6 }}>
              {hasSpeakingScore
                ? `${speakingData.score} / ${speakingData.maxScore ?? 25}`
                : 'Pending'}
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className={`perf-status-badge ${hasSpeakingScore ? 'is-evaluated' : 'is-pending'}`}>
                {hasSpeakingScore ? 'Teacher evaluated' : 'Pending evaluation'}
              </span>
              {staff && (
                <button
                  type="button"
                  className="perf-btn perf-btn-ghost perf-modcard-edit no-print"
                  onClick={() => setTab('speaking')}
                >
                  {hasSpeakingScore ? <PenLine size={13} /> : <Mic size={13} />}{' '}
                  {hasSpeakingScore ? 'Edit' : 'Add speaking mark'}
                </button>
              )}
            </div>
          </div>
        )}
        <div className="perf-metric">
          <div className="portal-user-sub">Timestamps, Time Taken &amp; Warnings</div>
          <div style={{ fontSize: '0.82rem', fontWeight: 600, marginTop: 6 }}>
            Started: {formatDateTime(attempt.started_at)}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
            Submitted: {formatDateTime(attempt.submitted_at)}
          </div>
          <div
            style={{
              fontSize: '0.82rem',
              color: 'var(--accent-blue)',
              fontWeight: 600,
              marginTop: 2,
            }}
          >
            Time taken: {timeTaken}
          </div>
          <div
            style={{
              fontSize: '0.82rem',
              color:
                Number(attempt.warning_count || 0) > 0
                  ? 'var(--color-danger)'
                  : 'var(--color-text-secondary)',
              fontWeight: 600,
              marginTop: 2,
            }}
          >
            Warnings: {Number(attempt.warning_count || 0)}
          </div>
        </div>
      </div>

      {loadingBundle && (
        <div
          className="portal-section-card"
          style={{ color: 'var(--text-muted)', marginBottom: 16 }}
        >
          Loading question-by-question answer breakdown...
        </div>
      )}

      {moduleBreakdowns.map((mod) => (
        <div
          key={mod.key}
          hidden={tab !== mod.key}
          className="portal-section-card result-module"
          style={{ marginBottom: 16 }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <h2 className="portal-section-title" style={{ margin: 0 }}>
              {mod.label} — Attempted Answers
            </h2>
            {mod.max !== null && (
              <span className="portal-pill">
                Total: {mod.obtained ?? 0} / {mod.max}
              </span>
            )}
          </div>

          {mod.rows.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              No questions recorded for this module.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <div className="portal-separated-wrap">
                <table className="portal-separated-table" style={{ fontSize: '0.84rem' }}>
                  <thead>
                    <tr>
                      <th style={{ width: 64 }}>Q#</th>
                      <th>Question</th>
                      <th>Given Answer</th>
                      <th>Correct Answer</th>
                      <th style={{ width: 110 }}>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mod.rows.map((row) => {
                      const isEmpty = !row.student || String(row.student).trim() === '';
                      const statusLabel =
                        row.ok === true
                          ? 'Correct'
                          : isEmpty
                            ? 'Empty'
                            : row.ok === false
                              ? 'Incorrect'
                              : 'Recorded';
                      const statusTone =
                        row.ok === true
                          ? 'green'
                          : isEmpty
                            ? 'gray'
                            : row.ok === false
                              ? 'red'
                              : 'indigo';
                      return (
                        <tr key={`${mod.key}-${row.q}`}>
                          <td style={{ fontWeight: 700 }}>Q{row.q}</td>
                          <td style={{ color: 'var(--text-secondary)', maxWidth: 320 }}>
                            {row.questionText || '-'}
                          </td>
                          <td
                            style={{
                              fontWeight: 600,
                              color: isEmpty ? 'var(--color-text-tertiary)' : 'var(--color-text)',
                            }}
                          >
                            {isEmpty ? <em>Empty</em> : row.student}
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--color-success)' }}>
                            {row.correct || '-'}
                          </td>
                          <td>
                            <span className={`portal-badge ${statusTone}`}>
                              <span className="portal-status-dot" />
                              {statusLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ))}

      {hasWritingModule && (
        <div className="portal-section-card result-module" hidden={tab !== 'writing'}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <h2 className="portal-section-title" style={{ margin: 0 }}>
              Writing (Schreiben)
            </h2>
            <span className={`portal-badge ${hasWritingScore ? 'green' : 'amber'}`}>
              <span className="portal-status-dot" />
              {hasWritingScore
                ? `${attempt.writing_score} / ${attempt.writing_max ?? 0}`
                : 'Pending'}
            </span>
          </div>

          {writingQuestionMarks.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {writingQuestionMarks.map((qm, idx) => (
                <span key={qm.id || idx} className="portal-pill">
                  {qm.label || `Q.${idx + 1}`}: {qm.score} / {qm.maxScore}
                </span>
              ))}
            </div>
          )}

          {writingDetails.formRows.length > 0 && (
            <div style={{ marginBottom: 14, overflowX: 'auto' }}>
              <div
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: 'var(--text-secondary)',
                  textTransform: 'uppercase',
                  marginBottom: 6,
                }}
              >
                Form Answers (Teil 1)
              </div>
              <div className="portal-separated-wrap">
                <table className="portal-separated-table" style={{ fontSize: '0.84rem' }}>
                  <thead>
                    <tr>
                      <th style={{ width: 64 }}>Q#</th>
                      <th>Field</th>
                      <th>Given Answer</th>
                      <th>Correct Answer</th>
                      <th style={{ width: 110 }}>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {writingDetails.formRows.map((row) => {
                      const isEmpty = !row.given;
                      const statusLabel =
                        row.ok === true
                          ? 'Correct'
                          : isEmpty
                            ? 'Empty'
                            : row.ok === false
                              ? 'Incorrect'
                              : 'Recorded';
                      const statusTone =
                        row.ok === true
                          ? 'green'
                          : isEmpty
                            ? 'gray'
                            : row.ok === false
                              ? 'red'
                              : 'indigo';
                      return (
                        <tr key={`writing-form-${row.q}`}>
                          <td style={{ fontWeight: 700 }}>Q{row.q}</td>
                          <td style={{ color: 'var(--text-secondary)' }}>{row.label}</td>
                          <td style={{ fontWeight: 600, color: isEmpty ? '#9ca3af' : '#111827' }}>
                            {isEmpty ? <em>Empty</em> : row.given}
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--color-success)' }}>
                            {row.correct || '-'}
                          </td>
                          <td>
                            <span className={`portal-badge ${statusTone}`}>
                              <span className="portal-status-dot" />
                              {statusLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {writingDetails.freeTextTasks.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
              {writingDetails.freeTextTasks.map((task) => (
                <div
                  key={task.id}
                  style={{
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 10,
                    padding: '12px 14px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      marginBottom: 6,
                    }}
                  >
                    {task.title}
                  </div>
                  <div
                    style={{
                      fontSize: '0.88rem',
                      color: task.text ? 'var(--color-text)' : 'var(--color-text-tertiary)',
                      whiteSpace: 'pre-wrap',
                      lineHeight: 1.55,
                    }}
                  >
                    {task.text || <em>Empty — no response submitted</em>}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Teacher Writing Feedback</div>
            {staff && !editingWriting && (
              <button
                type="button"
                className="perf-btn perf-btn-ghost perf-modcard-edit no-print"
                onClick={() => setEditingWriting(true)}
              >
                <PenLine size={13} /> Edit
              </button>
            )}
          </div>
          {editingWriting && staff ? (
            <form onSubmit={handleSaveWriting} className="no-print" style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {writingError && <p role="alert" style={{ color: 'var(--color-danger)', margin: 0 }}>{writingError}</p>}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                  Writing score
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={writingScoreInput}
                    onChange={(e) => setWritingScoreInput(e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-color)', width: 120 }}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                  Max score
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={writingMaxInput}
                    onChange={(e) => setWritingMaxInput(e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-color)', width: 120 }}
                  />
                </label>
              </div>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                Examiner feedback (optional)
                <textarea
                  rows={3}
                  value={writingFeedbackInput}
                  onChange={(e) => setWritingFeedbackInput(e.target.value)}
                  style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)' }}
                />
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="portal-btn-primary" disabled={writingSaving}>
                  {writingSaving ? 'Saving…' : 'Save writing mark'}
                </button>
                <button type="button" className="portal-btn-outline" onClick={() => setEditingWriting(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <p
              style={{
                margin: 0,
                color: attempt.writing_feedback ? '#111827' : '#6b7280',
                fontSize: '0.9rem',
              }}
            >
              {attempt.writing_feedback ||
                'Pending — writing evaluation will be updated after teacher review.'}
            </p>
          )}
        </div>
      )}

      {(staff || hasSpeakingScore) && (
        <div
          hidden={tab !== 'speaking'}
          className="portal-section-card result-module"
          style={{ marginBottom: 16 }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <h2 className="portal-section-title" style={{ margin: 0 }}>
              Speaking detail &amp; evaluation
            </h2>
            {hasSpeakingScore && (
              <span className="portal-pill">
                Score: {speakingData.score} / {speakingData.maxScore ?? 25}
              </span>
            )}
          </div>

          {staff ? (
            <form onSubmit={handleSaveSpeaking} className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Speaking evaluation</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Award official speaking marks and optional examiner feedback.
                </div>
              </div>
              {speakingError && <p role="alert" style={{ color: 'var(--color-danger)', margin: 0 }}>{speakingError}</p>}
              {speakingMsg && <p role="status" style={{ color: 'var(--dark-success, #15803d)', margin: 0 }}>{speakingMsg}</p>}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                  Speaking score
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    placeholder="e.g. 18"
                    value={speakingScoreInput}
                    onChange={(e) => setSpeakingScoreInput(e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-color)', width: 140 }}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                  Max score
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={speakingMaxInput}
                    onChange={(e) => setSpeakingMaxInput(e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-color)', width: 140 }}
                  />
                </label>
              </div>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                Examiner feedback (optional)
                <textarea
                  rows={3}
                  value={speakingFeedbackInput}
                  onChange={(e) => setSpeakingFeedbackInput(e.target.value)}
                  placeholder="Optional feedback on pronunciation, fluency, and interaction..."
                  style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-color)' }}
                />
              </label>
              <div>
                <button type="submit" className="portal-btn-primary" disabled={speakingSaving}>
                  {speakingSaving ? 'Saving…' : hasSpeakingScore ? 'Update speaking mark' : 'Save speaking mark'}
                </button>
              </div>
            </form>
          ) : (
            <div>
              <div style={{ fontWeight: 600, marginBottom: 4, fontSize: '0.88rem' }}>
                Teacher Speaking Feedback
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {speakingData?.feedback || 'No examiner feedback recorded.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

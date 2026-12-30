import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  Download,
  FileText,
  Mic,
  PenLine,
  Printer,
  Users2,
} from 'lucide-react';
import './result-detail.css';
import './score-ring.css';
import '../../../shared/styles/performance.css';
import { testService } from '../../../services/testService.js';
import { acceptedAnswersFor, isCorrect, objectiveRows } from '../../../utils/report.js';
import { dateText, dateTimeText, percentage } from '../../../components/performanceModel.js';
import StudentPaperReviewPage from '../../practice-review/PracticeReview.jsx';
import { ALL_MODULES, MODULE_ICON, OBJECTIVE_MODULES } from '../constants.js';
import { ScoreRing, StatusBadge } from './ScoreBadges.jsx';
import { ResultOverview } from './ResultOverview.jsx';
import { SpeakingMark, WritingMark } from './MarkingPanel.jsx';
import { ObjectiveQuestionReview, WritingQuestionReview } from './QuestionReview.jsx';
import { completeReport } from '../utils/resultReports.js';

export function formatElapsedDuration(startedAt, submittedAt) {
  if (!startedAt) return '—';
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

function normalizeAnswersMap(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    out[String(k)] = v;
  }
  return out;
}

export function isUnattemptedResult(attempt) {
  if (!attempt) return false;
  const status = attempt.status || attempt.attempt_status;
  return !attempt.id || status === 'absent' || status === 'not_attempted';
}

export default function ResultDetail({
  attempt: initialAttempt,
  testBundle: initialBundle = null,
  backLabel = 'All results',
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
  const [bundleError, setBundleError] = useState('');
  const [bundleReloadKey, setBundleReloadKey] = useState(0);
  const [reviewing, setReviewing] = useState(initialReview);

  useEffect(() => {
    setAttempt(initialAttempt);
  }, [initialAttempt]);

  useEffect(() => {
    setBundle(initialBundle);
  }, [initialBundle]);

  const isUnattempted = isUnattemptedResult(attempt);

  useEffect(() => {
    if (initialBundle || !attempt?.paper_id || isUnattempted) return;
    let active = true;
    setLoadingBundle(true);
    setBundleError('');
    testService
      .getTestById(attempt.paper_id, attempt.attempt_id ?? attempt.id)
      .then((loaded) => {
        if (active) setBundle(loaded);
      })
      .catch((err) => {
        if (active) {
          setBundleError(err?.message || 'Could not load paper questions and answer key.');
        }
      })
      .finally(() => {
        if (active) setLoadingBundle(false);
      });
    return () => {
      active = false;
    };
  }, [attempt?.paper_id, attempt?.id, attempt?.attempt_id, initialBundle, bundleReloadKey, isUnattempted]);

  const responses = attempt?.responses_json || {};

  const moduleBreakdowns = useMemo(() => {
    return OBJECTIVE_MODULES.map(({ key, label, fullLabel }) => {
      const modTest = bundle?.[key];
      const modResp = responses?.[key];
      if (!modTest && !modResp) return null;

      const answers = normalizeAnswersMap(modResp?.answers);
      if (modTest) {
        const rows = modTest.reviewRows ?? objectiveRows(modTest, answers);
        const obtained = rows.reduce((sum, r) => sum + Number(r.marksObtained || 0), 0);
        const max = rows.reduce((sum, r) => sum + Number(r.maxMarks || 0), 0);
        return { key, label: fullLabel, short: label, rows, obtained, max };
      }

      const fallbackKeys = Object.keys(answers).sort((a, b) => Number(a) - Number(b));
      const rows = fallbackKeys.map((q) => ({
        q,
        questionText: '',
        student: String(answers[q] ?? '').trim(),
        correct: '—',
        marksObtained: null,
        maxMarks: null,
        ok: null,
      }));
      return {
        key,
        label: fullLabel,
        short: label,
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
            const assessed = writingTest?.reviewRows?.find(row => row.q === qKey);
            const ok = assessed?.ok ?? (given ? isCorrect(given, accepted) : false);
            formRows.push({
              q: qKey,
              label: r.label || `Field ${qKey}`,
              given,
              correct: assessed?.correct ?? accepted.join(' / '),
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
          correct: '—',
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

  const isExam = attempt.mode === 'exam';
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

  const overallScore =
    objScore +
    (hasWritingScore ? Number(attempt.writing_score) : 0) +
    (hasSpeakingScore ? Number(speakingData.score) : 0);
  const overallMax =
    objMax +
    (hasWritingScore ? Number(attempt.writing_max || 0) : 0) +
    (hasSpeakingScore ? Number(speakingData.maxScore ?? 25) : 0);

  const isProvisional =
    (hasWritingModule && !hasWritingScore) ||
    (attempt.status || attempt.attempt_status) === 'pending_review';
  const timeTaken = formatElapsedDuration(attempt.started_at, attempt.submitted_at);

  const modMap = Object.fromEntries(moduleBreakdowns.map((m) => [m.key, m]));
  const visibleModules = ALL_MODULES.filter(({ key }) => {
    if (key === 'speaking') return isExam && !isUnattempted && (staff || hasSpeakingScore);
    if (key === 'writing') return hasWritingModule || isExam;
    return Boolean(modMap[key]) || isExam;
  });

  const handleSavedMark = (updatedAttempt) => {
    if (updatedAttempt) {
      setAttempt((prev) => ({ ...prev, ...updatedAttempt }));
    }
    onGraded?.();
  };

  const canReview = allowReview && !staff && attempt?.id &&
    ['submitted', 'pending_review', 'graded'].includes(attempt.status || attempt.attempt_status);

  if (reviewing && canReview) {
    return <StudentPaperReviewPage attemptId={attempt.id} onBack={() => setReviewing(false)} />;
  }

  const activeObjective = modMap[tab] || null;

  return (
    <div className="perf printable-result">
      <section className="perf-panel">
        <div className="perf-detail-head">
          {onBack && (
            <button type="button" className="perf-btn perf-btn-ghost no-print" onClick={onBack}>
              <ArrowLeft size={16} /> {backLabel}
            </button>
          )}
          <div className="perf-detail-id">
            <h2 className="perf-detail-name">
              {attempt.student_name || attempt.paper_name || attempt.paper_id}
            </h2>
            <div className="perf-detail-meta">
              {attempt.batch_name && (
                <span>
                  <Users2 size={14} /> {attempt.batch_name}
                </span>
              )}
              <span>
                <FileText size={14} /> {attempt.paper_name || attempt.paper_id || '—'}
                {attempt.paper_level ? ` (${attempt.paper_level})` : ''}
              </span>
              <span>
                <CalendarDays size={14} />{' '}
                {dateText(attempt.submitted_at || attempt.started_at || attempt.session_starts_at)}
              </span>
              <span>{isExam ? 'Exam' : 'Practice'}</span>
            </div>
          </div>

          <ScoreRing
            score={overallScore}
            maximum={overallMax}
            label={isProvisional ? 'Provisional' : 'Overall'}
          />

          <div className="perf-head-actions no-print">
            {canReview && (
              <button
                type="button"
                className="perf-btn perf-btn-primary"
                onClick={() => setReviewing(true)}
              >
                Review paper
              </button>
            )}
            <button
              type="button"
              className="perf-btn perf-btn-primary"
              onClick={() => window.print()}
            >
              <Printer size={15} /> Download / Print PDF
            </button>
            <button
              type="button"
              className="perf-btn perf-btn-ghost"
              onClick={() =>
                completeReport({
                  attempt,
                  moduleBreakdowns,
                  writingDetails,
                  speakingData,
                  overallScore,
                  overallMax,
                })
              }
            >
              <Download size={15} /> Text report
            </button>
          </div>
        </div>

        <div className="perf-modcards">
          {visibleModules.map(({ key, label }) => {
            const Icon = MODULE_ICON[key];
            const objMod = modMap[key];
            const isWriting = key === 'writing';
            const isSpeaking = key === 'speaking';
            const hasData = isWriting
              ? hasWritingModule
              : isSpeaking
                ? hasSpeakingScore
                : Boolean(objMod);

            let valueText = 'Not attempted';
            if (isWriting) {
              valueText = hasWritingScore
                ? `${attempt.writing_score}/${attempt.writing_max ?? 25}`
                : hasWritingModule
                  ? 'Pending'
                  : 'Not attempted';
            } else if (isSpeaking) {
              valueText = hasSpeakingScore
                ? `${speakingData.score}/${speakingData.maxScore ?? 25}`
                : 'Pending';
            } else if (objMod) {
              valueText =
                objMod.obtained !== null && objMod.max !== null
                  ? `${objMod.obtained}/${objMod.max}`
                  : 'Recorded';
            }

            const objPct = objMod ? percentage(objMod.obtained, objMod.max) : null;

            return (
              <div
                className={`perf-modcard${hasData ? '' : ' is-empty'}`}
                data-module={key}
                key={key}
              >
                <div className="perf-modcard-head">
                  <Icon size={14} /> {label}
                </div>
                <div className="perf-modcard-value">{valueText}</div>
                <div className="perf-modcard-foot">
                  {!isWriting && !isSpeaking && objPct !== null && (
                    <span>{Math.round(objPct)}% correct</span>
                  )}
                  {isWriting && hasWritingModule && (
                    <StatusBadge
                      status={hasWritingScore ? 'evaluated' : 'pending'}
                      evaluatedAt={attempt.graded_at || attempt.submitted_at}
                      showDate
                    />
                  )}
                  {isWriting && staff && hasWritingModule && (
                    <button
                      type="button"
                      className="perf-btn perf-btn-ghost perf-modcard-edit no-print"
                      onClick={() => setTab('writing')}
                    >
                      <PenLine size={13} /> Edit
                    </button>
                  )}
                  {isSpeaking && (
                    <StatusBadge
                      status={hasSpeakingScore ? 'evaluated' : 'pending'}
                      evaluatedAt={speakingData?.gradedAt}
                      showDate
                    />
                  )}
                  {isSpeaking && staff && attempt?.id && (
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
            );
          })}
        </div>

        <div className="perf-tabs no-print" role="tablist" aria-label="Result modules">
          <button
            type="button"
            role="tab"
            className={`perf-tab${tab === 'overview' ? ' is-active' : ''}`}
            aria-selected={tab === 'overview'}
            onClick={() => setTab('overview')}
          >
            <BarChart3 size={15} /> Overview
          </button>
          {visibleModules.map(({ key, label }) => {
            const Icon = MODULE_ICON[key];
            const hasModule =
              key === 'writing'
                ? hasWritingModule
                : key === 'speaking'
                  ? staff || hasSpeakingScore
                  : Boolean(modMap[key]);
            return (
              <button
                type="button"
                role="tab"
                key={key}
                data-module={key}
                className={`perf-tab${tab === key ? ' is-active' : ''}`}
                aria-selected={tab === key}
                disabled={!hasModule}
                onClick={() => setTab(key)}
              >
                <Icon size={15} /> {label}
              </button>
            );
          })}
        </div>

        {loadingBundle && (
          <div className="perf-section no-print">
            <p className="perf-chart-note">Loading question-by-question answer breakdown…</p>
          </div>
        )}
        {bundleError && !loadingBundle && (
          <div className="perf-section no-print" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span className="perf-chart-note" style={{ margin: 0, color: 'var(--dark-danger, #b42318)' }}>
              {bundleError}
            </span>
            <button
              type="button"
              className="perf-btn perf-btn-ghost"
              onClick={() => setBundleReloadKey((n) => n + 1)}
            >
              Retry
            </button>
          </div>
        )}

        <div className="perf-screen-only">

        {tab === 'overview' && (
          <ResultOverview
            attempt={attempt}
            moduleBreakdowns={moduleBreakdowns}
            hasWritingScore={hasWritingScore}
            hasSpeakingScore={hasSpeakingScore}
            speakingData={speakingData}
            timeTaken={timeTaken}
          />
        )}

        {tab === 'speaking' && (
          <div className="perf-section">
            <h3 className="perf-section-title">
              Speaking detail &amp; evaluation
              <small>
                {attempt.paper_name || attempt.paper_id} ·{' '}
                {dateTimeText(attempt.submitted_at || attempt.started_at)}
              </small>
            </h3>
            {staff && attempt?.id ? (
              <SpeakingMark attempt={attempt} onSaved={handleSavedMark} />
            ) : null}
            {!staff && (
              <div
                style={{
                  margin: '12px 0',
                  padding: 16,
                  background: 'var(--surface-sunk)',
                  borderRadius: 12,
                  border: '1px solid var(--line-soft)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>Speaking Score:</span>
                  <span
                    className="perf-score"
                    style={{ fontSize: 17, fontWeight: 800, color: 'var(--accent)' }}
                  >
                    {hasSpeakingScore
                      ? `${speakingData.score} / ${speakingData.maxScore ?? 25}`
                      : 'Pending evaluation'}
                  </span>
                  <StatusBadge
                    status={hasSpeakingScore ? 'evaluated' : 'pending'}
                    evaluatedAt={speakingData?.gradedAt}
                    showDate
                  />
                </div>
                {speakingData?.feedback && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: 12,
                      background: 'var(--surface)',
                      borderRadius: 8,
                      border: '1px solid var(--line-soft)',
                    }}
                  >
                    <strong style={{ fontSize: 13 }}>Examiner Feedback:</strong>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-soft)' }}>
                      {speakingData.feedback}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'writing' && (
          <>
            <div className="perf-section">
              <h3 className="perf-section-title">
                Writing detail
                <small>
                  {attempt.paper_name || attempt.paper_id} ·{' '}
                  {dateTimeText(attempt.submitted_at || attempt.started_at)}
                </small>
              </h3>
              {staff && attempt?.id && <WritingMark attempt={attempt} onSaved={handleSavedMark} />}
            </div>
            <WritingQuestionReview
              writingDetails={writingDetails}
              writingQuestionMarks={writingQuestionMarks}
              feedback={attempt.writing_feedback}
            />
          </>
        )}

        {activeObjective && (
          <>
            <div className="perf-section">
              <h3 className="perf-section-title">
                {activeObjective.short} detail
                <small>
                  {attempt.paper_name || attempt.paper_id} ·{' '}
                  {dateTimeText(attempt.submitted_at || attempt.started_at)}
                </small>
              </h3>
            </div>
            <ObjectiveQuestionReview rows={activeObjective.rows} />
          </>
        )}
        </div>

        <div className="perf-print-only">
          <div className="perf-print-section">
            <ResultOverview
              attempt={attempt}
              moduleBreakdowns={moduleBreakdowns}
              hasWritingScore={hasWritingScore}
              hasSpeakingScore={hasSpeakingScore}
              speakingData={speakingData}
              timeTaken={timeTaken}
            />
          </div>
          {moduleBreakdowns.map((mod) => (
            <div className="perf-section perf-print-section" key={`print-${mod.key}`}>
              <h3 className="perf-print-module-title">
                {mod.label} ({mod.obtained ?? '—'}/{mod.max ?? '—'})
              </h3>
              <ObjectiveQuestionReview rows={mod.rows} printMode />
            </div>
          ))}
          {hasWritingModule && (
            <div className="perf-section perf-print-section">
              <h3 className="perf-print-module-title">
                Writing ({hasWritingScore ? `${attempt.writing_score}/${attempt.writing_max ?? 25}` : 'Pending'})
              </h3>
              <WritingQuestionReview
                writingDetails={writingDetails}
                writingQuestionMarks={writingQuestionMarks}
                feedback={attempt.writing_feedback}
              />
            </div>
          )}
          {(hasSpeakingScore || speakingData?.feedback) && (
            <div className="perf-section perf-print-section">
              <h3 className="perf-print-module-title">
                Speaking ({hasSpeakingScore ? `${speakingData.score}/${speakingData.maxScore ?? 25}` : 'Pending'})
              </h3>
              {speakingData?.feedback && (
                <article className="perf-essay">
                  <h5>Examiner feedback</h5>
                  <p className="perf-essay-body">{speakingData.feedback}</p>
                </article>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

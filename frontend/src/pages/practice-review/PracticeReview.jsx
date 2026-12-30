import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Headphones,
  Lock,
  Save,
  XCircle,
} from 'lucide-react';
import { testService } from '../../services/testService.js';
import {
  fetchAttemptRevision,
  revealRevisionAnswer,
  saveAttemptRevision,
} from '../exam/api/attemptsApi.js';
import { blockSlots } from '../../utils/paperSlots.js';
import { BRAND_LOGO } from '../../config.js';
import ThemeToggle from '../../components/ThemeToggle.jsx';
import { PartNavigator } from '../exam/components/toolbar/ExamChrome.jsx';
import { ObjectiveLayout } from '../exam/components/runner/ObjectiveLayout.jsx';
import '../exam/components/audio/listening.css';
import { partNumbers } from '../exam/utils/partProgress.js';
import { ExamFlagContext } from '../exam/components/questions/shared/FlagButton.jsx';
import { GuidanceBanner } from '../exam/components/banners/GuidanceBanner.jsx';
import { QuestionBlock } from '../exam/components/questions/QuestionBlock.jsx';
import {
  WritingWorkspace,
  WritingNavigation,
} from '../exam/components/writing/WritingWorkspace.jsx';
import './review-layout.css';
import ReviewMarks from './ReviewMarks.jsx';
import { formatMarks, hasDraftChanges, reviewMarks } from './reviewMarks.js';

const noFlags = { flags: {}, toggleFlag: null };

const MODULES = [
  { key: 'listening', label: 'Listening' },
  { key: 'reading', label: 'Reading' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'writing', label: 'Writing' },
];

function normalizeAnswersMap(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    out[String(k)] = v;
  }
  return out;
}

function getBlockQuestionIds(block) {
  return blockSlots(block).map((item) => String(item.q));
}

function ReviewAudioPlayer({ src }) {
  if (!src) return null;
  return (
    <div className="review-audio-inline">
      <audio controls src={src} />
    </div>
  );
}

function formatOriginalAnswer(row) {
  if (!row) return 'No answer';
  const val = row.student;
  if (val === undefined || val === null) return 'No answer';
  const text = Array.isArray(val) ? val.filter(Boolean).join(', ') : String(val).trim();
  return text || 'No answer';
}

export default function StudentPaperReviewPage({ attemptId, onBack }) {
  const [attempt, setAttempt] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [bundle, setBundle] = useState(null);
  const [activeModule, setActiveModule] = useState('reading');
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [versionMode, setVersionMode] = useState('revision'); // 'revision' | 'original'

  // { [mod]: { [qId]: value } }
  const [revisedByModule, setRevisedByModule] = useState({});
  // { [mod]: Set<string> }
  const [revealedByModule, setRevealedByModule] = useState({});
  // { [blockKey]: boolean } — controls visual expand/collapse once revealed
  const [openAnswerBoxes, setOpenAnswerBoxes] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [revealingId, setRevealingId] = useState('');
  const [error, setError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  useEffect(() => {
    if (!saveNotice) return undefined;
    const t = setTimeout(() => setSaveNotice(''), 4000);
    return () => clearTimeout(t);
  }, [saveNotice]);

  // Lock background page scroll while full-size review shell is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchAttemptRevision(attemptId)
      .then(async (res) => {
        if (!active) return;
        const att = res.attempt;
        const rev = res.revision;
        setAttempt(att);
        setAssessment(res);

        const loadedBundle = await testService.getTestById(att.paper_id, att.id);
        if (!active) return;
        setBundle(loadedBundle);

        const availableMod = loadedBundle.modules.find((key) => loadedBundle[key]);
        setActiveModule(availableMod);

        const revResp = rev?.revised_responses_json || att?.responses_json || {};
        const initAnswers = {};
        for (const { key } of MODULES) {
          if (key === 'writing') continue;
          const modAnswers = revResp?.[key]?.answers || att?.responses_json?.[key]?.answers || {};
          initAnswers[key] = normalizeAnswersMap(modAnswers);
        }
        setRevisedByModule(initAnswers);

        const revRevealed = rev?.revealed_questions_json || {};
        const initRevealed = {};
        for (const { key } of MODULES) {
          if (key === 'writing') continue;
          initRevealed[key] = new Set(
            Array.isArray(revRevealed[key]) ? revRevealed[key].map(String) : []
          );
        }
        setRevealedByModule(initRevealed);
      })
      .catch((err) => {
        if (active)
          setError(err.response?.data?.error || err.message || 'Failed to load paper review.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attemptId]);

  const originalRowMaps = useMemo(() => {
    const maps = {};
    if (!bundle || !attempt) return maps;
    for (const { key } of MODULES) {
      if (key === 'writing' || !bundle[key]) continue;
      const origAns = normalizeAnswersMap(attempt.responses_json?.[key]?.answers);
      const rows = bundle[key].reviewRows || [];
      const byQ = {};
      rows.forEach((r) => {
        byQ[String(r.q)] = r;
      });
      maps[key] = { rows, byQ, answers: origAns };
    }
    return maps;
  }, [bundle, attempt]);

  const availableModules = useMemo(
    () =>
      (bundle?.modules || [])
        .map((id) => MODULES.find((m) => m.key === id))
        .filter((m) => m && bundle[m.key]),
    [bundle]
  );

  const currentModTest = bundle?.[activeModule];
  const sections = currentModTest?.sections || [];
  const currentSection = sections[activeSectionIdx] || sections[0];
  const currentRevealedSet = revealedByModule[activeModule] || new Set();
  const currentRevisedAnswers = revisedByModule[activeModule] || {};
  const currentOriginalAnswers = originalRowMaps[activeModule]?.answers || {};
  const dirty = hasDraftChanges(
    currentRevisedAnswers,
    assessment?.revision?.revised_responses_json?.[activeModule]?.answers ?? currentOriginalAnswers
  );
  const displayAnswers =
    versionMode === 'original' ? currentOriginalAnswers : currentRevisedAnswers;

  const numbers = useMemo(
    () => (currentModTest?.sections || []).map(partNumbers),
    [currentModTest]
  );
  const questionNumbers = numbers[activeSectionIdx] || [];

  const revisedRowByQ = useMemo(() => {
    if (!currentModTest || activeModule === 'writing') return {};
    const rows = assessment?.rows?.[activeModule] || [];
    const map = {};
    rows.forEach((r) => {
      map[String(r.q)] = r;
    });
    return map;
  }, [currentModTest, activeModule, assessment]);

  const handleSetAnswer = (qId, value) => {
    if (versionMode === 'original') return;
    const key = String(qId);
    const origRow = originalRowMaps[activeModule]?.byQ?.[key];
    if (origRow?.ok || currentRevealedSet.has(key)) return;

    setSaveNotice('');
    setRevisedByModule((prev) => ({
      ...prev,
      [activeModule]: {
        ...(prev[activeModule] || {}),
        [key]: value,
      },
    }));
  };

  const handleRevealQuestion = async (qIds, blockKey) => {
    if (!attempt || qIds.length === 0) return;
    setError('');
    setSaveNotice('');
    setRevealingId(qIds[0]);
    try {
      for (const qId of qIds) {
        const updated = await revealRevisionAnswer(attempt.id, {
          module: activeModule,
          questionId: String(qId),
        });
        setAssessment(updated);
        setRevisedByModule((previous) => ({
          ...previous,
          [activeModule]: {
            ...previous[activeModule],
            [qId]: updated.revision.revised_responses_json[activeModule].answers[qId],
          },
        }));
      }
      setRevealedByModule((prev) => {
        const nextSet = new Set(prev[activeModule] || []);
        qIds.forEach((id) => nextSet.add(String(id)));
        return { ...prev, [activeModule]: nextSet };
      });
      setOpenAnswerBoxes((prev) => ({ ...prev, [blockKey]: true }));
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to reveal answer.');
    } finally {
      setRevealingId('');
    }
  };

  const toggleAnswerBox = (blockKey) => {
    setOpenAnswerBoxes((prev) => ({
      ...prev,
      [blockKey]: prev[blockKey] === undefined ? false : !prev[blockKey],
    }));
  };

  const handleSaveRevision = async (isCheck = false) => {
    if (!attempt || activeModule === 'writing') return;
    setSaving(true);
    setError('');
    setSaveNotice('');
    try {
      const updated = await saveAttemptRevision(attempt.id, {
        module: activeModule,
        responses: { answers: currentRevisedAnswers },
      });
      setAssessment(updated);
      const scores = reviewMarks(attempt, updated, bundle, activeModule);
      setSaveNotice(
        isCheck
          ? `${activeModLabel} checked · Original ${formatMarks(scores.original)} · Revised ${formatMarks(scores.revised)}`
          : `${activeModLabel} draft saved. Official marks are unchanged.`
      );
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to save revision.');
    } finally {
      setSaving(false);
    }
  };

  const activeModLabel = MODULES.find((m) => m.key === activeModule)?.label || 'Paper';
  const writing = activeModule === 'writing';
  const submission = attempt?.responses_json?.writing;
  const writingResponses = submission?.answers ?? submission ?? {};
  const audio =
    activeModule === 'listening' &&
    (currentModTest?.audioMode === 'perTask' ? currentSection?.audio : currentModTest?.audio);
  const title = attempt?.paper_name || bundle?.name || attempt?.paper_id || 'Paper review';

  return (
    <div className={`exam-shell cbt-exam review-shell ${writing ? 'german-writing-shell' : ''}`}>
      <header className="paper-review-header">
        <div className="cbt-brand">
          <img src={BRAND_LOGO} alt="BFF" />
          <ThemeToggle />
          <button type="button" className="link-button" onClick={onBack}>
            <ArrowLeft size={16} /> Results
          </button>
        </div>
        <div className="cbt-title">
          <h1>{title}</h1>
          <span>
            {loading
              ? 'Loading paper review…'
              : bundle
                ? activeModLabel + ' review'
                : 'Paper unavailable'}
            {dirty && <strong className="review-unsaved"> · Unsaved changes</strong>}
          </span>
        </div>
        {bundle && (
          <div className="review-tools">
            {availableModules.length > 1 && (
              <select
                aria-label="Module"
                className="review-select"
                value={activeModule}
                onChange={(e) => {
                  setActiveModule(e.target.value);
                  setActiveSectionIdx(0);
                  setSaveNotice('');
                }}
              >
                {availableModules.map(({ key, label }) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            )}

            {activeModule !== 'writing' && (
              <label className="review-version-wrap">
                <span className="review-version-label">Version</span>
                <select
                  aria-label="Version"
                  className="review-select"
                  value={versionMode}
                  onChange={(e) => setVersionMode(e.target.value)}
                >
                  <option value="revision">Revision draft</option>
                  <option value="original">Original</option>
                </select>
              </label>
            )}
            <ReviewMarks
              key={activeModule}
              active={activeModule}
              modules={availableModules}
              attempt={attempt}
              assessment={assessment}
              bundle={bundle}
              version={versionMode}
            />
          </div>
        )}
      </header>

      {(error || saveNotice) && (
        <div
          role={error ? 'alert' : 'status'}
          className={`review-status-bar ${error ? 'is-error' : 'is-success'}`}
        >
          {error || saveNotice}
        </div>
      )}
      {loading ? (
        <div role="status" className="review-loading-state">
          Loading paper review…
        </div>
      ) : !currentModTest ? null : writing ? (
        <>
          <WritingWorkspace
            readOnly
            test={currentModTest}
            responses={writingResponses}
            active={activeSectionIdx}
            setActive={setActiveSectionIdx}
            feedback={attempt.writing_feedback}
          />
          <footer className="exam-footer">
            <WritingNavigation
              test={currentModTest}
              active={activeSectionIdx}
              setActive={setActiveSectionIdx}
            />
            <span className="review-writing-readonly-tag">Read-only submission</span>
          </footer>
        </>
      ) : currentSection ? (
        <>
          <div className="cbt-part-bar review-part-bar">
            <PartNavigator
              sections={sections}
              numbers={numbers}
              answers={displayAnswers}
              active={activeSectionIdx}
              onSelect={setActiveSectionIdx}
            />
            {audio && (
              <div className="review-track">
                <Headphones size={18} aria-hidden="true" />
                <audio controls preload="metadata" src={audio} aria-label="Listening recording" />
              </div>
            )}
          </div>
          <ExamFlagContext.Provider value={noFlags}>
            <ObjectiveLayout key={activeModule} test={currentModTest} active={activeSectionIdx}>
              {(currentSection.blocks || []).map((block, bIdx) => {
                const qIds = getBlockQuestionIds(block, currentModTest);
                const isInstruction =
                  block.type === 'instructionBlock' ||
                  block.type === 'sectionLabel' ||
                  String(block.type || '').startsWith('example');

                if (isInstruction || qIds.length === 0) {
                  return (
                    <QuestionBlock
                      key={`blk-${bIdx}`}
                      block={block}
                      answers={displayAnswers}
                      setAnswer={() => {}}
                      AudioPlayerComponent={ReviewAudioPlayer}
                      GuidanceBannerComponent={GuidanceBanner}
                    />
                  );
                }

                const origRows = qIds
                  .map((id) => originalRowMaps[activeModule]?.byQ?.[id])
                  .filter(Boolean);
                const allOrigCorrect = origRows.length > 0 && origRows.every((r) => r.ok);
                const anyRevealed = qIds.some((id) => currentRevealedSet.has(id));
                const isLocked = versionMode === 'original' || allOrigCorrect || anyRevealed;

                const revRows = qIds.map((id) => revisedRowByQ[id]).filter(Boolean);
                const allRevCorrect = revRows.length > 0 && revRows.every((r) => r.ok);

                const blockKey = `${activeModule}-${activeSectionIdx}-${bIdx}-${qIds.join('-')}`;
                const isAnswerBoxOpen =
                  anyRevealed &&
                  (openAnswerBoxes[blockKey] === undefined || openAnswerBoxes[blockKey]);

                const origSummaryText = origRows
                  .map((r) =>
                    origRows.length > 1
                      ? `Q${r.q}: ${formatOriginalAnswer(r)}`
                      : formatOriginalAnswer(r)
                  )
                  .join(' · ');

                const firstUnanswered = origRows.every(
                  (r) => formatOriginalAnswer(r) === 'No answer'
                );

                return (
                  <div
                    key={blockKey}
                    className={`review-question-wrap ${
                      allOrigCorrect || (versionMode === 'revision' && allRevCorrect)
                        ? 'is-correct'
                        : anyRevealed
                          ? 'is-revealed'
                          : 'is-incorrect'
                    }`}
                  >
                    <fieldset disabled={isLocked} className="review-controls">
                      <QuestionBlock
                        block={block}
                        answers={displayAnswers}
                        setAnswer={isLocked ? () => {} : handleSetAnswer}
                        AudioPlayerComponent={ReviewAudioPlayer}
                        GuidanceBannerComponent={GuidanceBanner}
                      />
                    </fieldset>

                    <div className="review-question-footer">
                      <div className="review-question-meta">
                        <span className="review-q-tag">
                          {qIds.length > 1 ? `Q${qIds[0]}–${qIds[qIds.length - 1]}` : `Q${qIds[0]}`}
                        </span>
                        <span className="review-original-text">
                          Original <strong>{origSummaryText || 'No answer'}</strong>
                        </span>

                        {allOrigCorrect ? (
                          <span className="review-status-pill green">
                            <CheckCircle2 size={12} />
                            Correct
                          </span>
                        ) : anyRevealed ? (
                          <span className="review-status-pill amber">
                            <Lock size={12} />
                            Answer revealed (locked)
                          </span>
                        ) : versionMode === 'revision' && allRevCorrect ? (
                          <span className="review-status-pill blue">
                            <CheckCircle2 size={12} />
                            Revised: Correct
                          </span>
                        ) : firstUnanswered ? (
                          <span className="review-status-pill muted">Unanswered</span>
                        ) : (
                          <span className="review-status-pill red">
                            <XCircle size={12} />
                            Incorrect
                          </span>
                        )}
                      </div>

                      {!allOrigCorrect && (
                        <button
                          type="button"
                          className="review-show-answer-btn"
                          disabled={revealingId === qIds[0]}
                          onClick={() =>
                            anyRevealed
                              ? toggleAnswerBox(blockKey)
                              : handleRevealQuestion(qIds, blockKey)
                          }
                        >
                          {revealingId === qIds[0] ? (
                            'Showing...'
                          ) : anyRevealed && isAnswerBoxOpen ? (
                            <>
                              Hide answer <ChevronUp size={14} />
                            </>
                          ) : (
                            <>
                              Show answer <ChevronDown size={14} />
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {isAnswerBoxOpen && origRows.length > 0 && (
                      <div className="review-accepted-box">
                        <div className="review-accepted-title">Accepted answer</div>
                        <div className="review-accepted-chips">
                          {origRows.map((r) => (
                            <span key={r.q} className="review-accepted-chip">
                              {origRows.length > 1 ? `Q${r.q}: ` : ''}
                              {revisedRowByQ[r.q]?.correct || r.correct || '—'}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </ObjectiveLayout>
          </ExamFlagContext.Provider>
        </>
      ) : (
        <div className="review-loading-state">No sections found for this module.</div>
      )}

      {/* Bottom Exam-Style Footer */}
      {!writing && currentSection && (
        <footer className="exam-footer review-footer">
          <div key={`${activeModule}-${activeSectionIdx}`} className="palette">
            {questionNumbers.map((num) => {
              const key = String(num);
              const origRow = originalRowMaps[activeModule]?.byQ?.[key];
              const revRow = revisedRowByQ[key];
              const isRevealed = currentRevealedSet.has(key);

              let stateClass = '';
              if (origRow?.ok) stateClass = 'review-pal-correct';
              else if (isRevealed) stateClass = 'review-pal-revealed';
              else if (versionMode === 'revision' && revRow?.ok) stateClass = 'review-pal-revised';
              else stateClass = 'review-pal-incorrect';

              return (
                <button
                  key={num}
                  type="button"
                  className={stateClass}
                  onClick={() =>
                    document
                      .getElementById(`q-${num}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                >
                  <span>{num}</span>
                </button>
              );
            })}
          </div>

          <div className="footer-actions">
            {versionMode === 'original' ? (
              <button
                type="button"
                className="primary-button"
                onClick={() => setVersionMode('revision')}
              >
                Switch to Revision draft
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={saving}
                  onClick={() => handleSaveRevision(false)}
                >
                  <Save size={16} />
                  <span>{saving ? 'Saving...' : 'Save draft'}</span>
                </button>
                <button
                  type="button"
                  className="primary-button"
                  disabled={saving}
                  onClick={() => handleSaveRevision(true)}
                >
                  <Check size={16} />
                  <span>Check revision</span>
                </button>
              </>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}

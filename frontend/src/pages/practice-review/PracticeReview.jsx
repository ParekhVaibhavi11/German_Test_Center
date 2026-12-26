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
} from '../../shared/api/attempts.api.js';
import { objectiveRows } from '../../utils/report.js';
import { BrandMark } from '../../components/common/BrandMark.jsx';
import { SectionMeta, hasInputBlanks } from '../exam/components/toolbar/SectionMeta.jsx';
import { PassagePanel } from '../exam/components/runner/PassagePanel.jsx';
import { GuidanceBanner } from '../exam/components/banners/GuidanceBanner.jsx';
import { QuestionBlock } from '../exam/components/questions/QuestionBlock.jsx';
import { WritingPart1 } from '../exam/components/writing/WritingPart1.jsx';
import { StructuredWritingPart } from '../exam/components/writing/StructuredWritingPart.jsx';
import { WritingPart2 } from '../exam/components/writing/WritingPart2.jsx';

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

function getBlockQuestionIds(block, modTest) {
  if (!block || String(block.type || '').startsWith('example')) return [];
  const ids = [];
  const add = (q) => {
    if (q !== undefined && q !== null && String(q).trim() !== '') {
      ids.push(String(q));
    }
  };
  add(block.q);
  const collectFrom = (arr) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((item) => {
      if (item && !item.example) add(item.q);
    });
  };
  collectFrom(block.items);
  collectFrom(block.questions);
  collectFrom(block.lines);
  collectFrom(block.leftItems);
  collectFrom(block.rows);
  collectFrom(block.fields);
  collectFrom(block.slots);
  collectFrom(block.clues);
  collectFrom(block.blanks);
  collectFrom(block.gaps);
  if (Array.isArray(block.sentences)) {
    block.sentences.forEach((sent) => collectFrom(sent?.segments));
  }
  if (block.type === 'wordSearch' && modTest?.wordSearchConfig?.question != null) {
    add(modTest.wordSearchConfig.question);
  }
  return Array.from(new Set(ids));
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

        const loadedBundle = await testService.getTestById(att.paper_id);
        if (!active) return;
        setBundle(loadedBundle);

        const availableMod = MODULES.find((m) => Boolean(loadedBundle?.[m.key]))?.key || 'reading';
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
      const rows = objectiveRows(bundle[key], origAns);
      const byQ = {};
      rows.forEach((r) => {
        byQ[String(r.q)] = r;
      });
      maps[key] = { rows, byQ, answers: origAns };
    }
    return maps;
  }, [bundle, attempt]);

  const liveScores = useMemo(() => {
    let originalScore = Number(attempt?.objective_score ?? 0);
    let originalMax = Number(attempt?.objective_max ?? 0);
    let revisedScore = 0;
    let revisedMax = 0;

    if (bundle) {
      let computedOrig = 0;
      let computedMax = 0;
      for (const { key } of MODULES) {
        if (key === 'writing' || !bundle[key]) continue;
        const origRows = originalRowMaps[key]?.rows || [];
        computedOrig += origRows.reduce((s, r) => s + Number(r.marksObtained || 0), 0);
        computedMax += origRows.reduce((s, r) => s + Number(r.maxMarks || 0), 0);

        const revAns = revisedByModule[key] || {};
        const revRows = objectiveRows(bundle[key], revAns);
        revisedScore += revRows.reduce((s, r) => s + Number(r.marksObtained || 0), 0);
        revisedMax += revRows.reduce((s, r) => s + Number(r.maxMarks || 0), 0);
      }
      if (computedMax > 0) {
        originalScore = computedOrig;
        originalMax = computedMax;
      }
    }

    return { originalScore, originalMax, revisedScore, revisedMax };
  }, [attempt, bundle, originalRowMaps, revisedByModule]);

  const availableModules = useMemo(
    () => MODULES.filter(({ key }) => Boolean(bundle?.[key])),
    [bundle]
  );

  const currentModTest = bundle?.[activeModule];
  const sections = currentModTest?.sections || [];
  const currentSection = sections[activeSectionIdx] || sections[0];
  const currentRevealedSet = revealedByModule[activeModule] || new Set();
  const currentRevisedAnswers = revisedByModule[activeModule] || {};
  const currentOriginalAnswers = originalRowMaps[activeModule]?.answers || {};
  const displayAnswers =
    versionMode === 'original' ? currentOriginalAnswers : currentRevisedAnswers;

  const questionNumbers = useMemo(() => {
    if (!currentModTest?.answerKey) return [];
    return Object.keys(currentModTest.answerKey)
      .map(Number)
      .filter((n) => !Number.isNaN(n))
      .sort((a, b) => a - b);
  }, [currentModTest]);

  const revisedRowByQ = useMemo(() => {
    if (!currentModTest || activeModule === 'writing') return {};
    const rows = objectiveRows(currentModTest, currentRevisedAnswers);
    const map = {};
    rows.forEach((r) => {
      map[String(r.q)] = r;
    });
    return map;
  }, [currentModTest, activeModule, currentRevisedAnswers]);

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
        await revealRevisionAnswer(attempt.id, {
          module: activeModule,
          questionId: String(qId),
        });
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
      await saveAttemptRevision(attempt.id, {
        module: activeModule,
        responses: { answers: currentRevisedAnswers },
        revisedScore: liveScores.revisedScore,
        revisedMax: liveScores.revisedMax,
      });
      setSaveNotice(
        isCheck
          ? `Revision checked & saved! Revised score: ${liveScores.revisedScore}/${liveScores.revisedMax} (Original: ${liveScores.originalScore}/${liveScores.originalMax})`
          : 'Revision draft saved. Original attempt remains unchanged.'
      );
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to save revision.');
    } finally {
      setSaving(false);
    }
  };

  const activeModLabel = MODULES.find((m) => m.key === activeModule)?.label || 'Paper';
  const hasDocuments =
    Array.isArray(currentSection?.documents) && currentSection.documents.length > 0;
  const singleColumn =
    activeModule === 'listening' || (activeModule === 'grammar' && !hasDocuments);
  const perTaskAudio = activeModule === 'listening' && currentModTest?.audioMode === 'perTask';

  if (loading) {
    return (
      <div className="exam-shell review-shell">
        <header className="exam-header branded-header review-header">
          <div className="review-header-left">
            <BrandMark compact />
            <button type="button" className="link-button" onClick={onBack}>
              <ArrowLeft size={16} />
              Results
            </button>
          </div>
          <div className="exam-title">
            <h1>Loading paper review...</h1>
            <span>Preparing your exam view</span>
          </div>
          <div />
        </header>
        <div className="review-loading-state">Loading paper review...</div>
      </div>
    );
  }

  if (error && !attempt) {
    return (
      <div className="exam-shell review-shell">
        <header className="exam-header branded-header review-header">
          <div className="review-header-left">
            <BrandMark compact />
            <button type="button" className="link-button" onClick={onBack}>
              <ArrowLeft size={16} />
              Results
            </button>
          </div>
          <div className="exam-title">
            <h1>Paper Review</h1>
            <span>Unable to load attempt</span>
          </div>
          <div />
        </header>
        <div style={{ padding: 28 }}>
          <div className="portal-alert-error">{error}</div>
        </div>
      </div>
    );
  }

  const writingResponses = attempt?.responses_json?.writing || {};

  return (
    <div className="exam-shell review-shell">
      {/* Top Exam-Style Header */}
      <header className="exam-header branded-header review-header">
        <div className="review-header-left">
          <BrandMark compact />
          <button type="button" className="link-button review-back-btn" onClick={onBack}>
            <ArrowLeft size={16} />
            Results
          </button>
        </div>

        <div className="exam-title">
          <h1>{attempt?.paper_name || attempt?.paper_id}</h1>
          <span>
            {activeModLabel} review • Level {bundle?.level || attempt?.level || 'A1'}
          </span>
        </div>

        <div className="review-header-right">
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

          <div className="review-score-badges">
            <span className="review-score-pill original">
              Original {liveScores.originalScore}/{liveScores.originalMax}
            </span>
            {activeModule !== 'writing' && (
              <span className="review-score-pill revised">
                Revised {liveScores.revisedScore}/{liveScores.revisedMax}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Section / Part Tabs (same as ExamPlayer) */}
      {activeModule !== 'writing' && sections.length > 0 && (
        <nav className="section-tabs">
          {sections.map((item, index) => (
            <button
              key={item.id || item.title || index}
              type="button"
              className={index === activeSectionIdx ? 'active' : ''}
              onClick={() => setActiveSectionIdx(index)}
            >
              Part {index + 1}
              <span>
                {item.title}
                {item.source ? ` • ${item.source}` : ''}
              </span>
            </button>
          ))}
        </nav>
      )}

      {/* Listening global audio bar (same as ObjectiveExamPage) */}
      {activeModule === 'listening' && !perTaskAudio && currentModTest?.audio && (
        <div className="audio-bar">
          <div>
            <strong>Audio Track</strong>
            <p>Replay the listening recording as needed while reviewing.</p>
          </div>
          <audio controls src={currentModTest.audio} />
        </div>
      )}

      {/* Paper intro strip (same as ObjectiveExamPage) */}
      {activeModule !== 'writing' && currentModTest?.intro && (
        <div className="paper-intro">
          {String(currentModTest.intro)
            .replace(/von Kapitel \d+/gi, 'des Tests')
            .replace(/Kapitel \d+/gi, 'diesem Test')}
        </div>
      )}

      {/* Slim Feedback Banner */}
      {(error || saveNotice) && (
        <div className={`review-status-bar ${error ? 'is-error' : 'is-success'}`}>
          {error || saveNotice}
        </div>
      )}

      {/* Main Content Area — Identical Structure to Live Exam */}
      {activeModule === 'writing' ? (
        <main className="german-writing-grid review-writing-grid">
          <div className="review-writing-summary">
            <div>
              <strong>Writing Score:</strong> {attempt?.writing_score ?? 0} /{' '}
              {attempt?.writing_max ?? 0}
              <span className="review-writing-readonly-tag">Read-Only Submission</span>
            </div>
            {attempt?.writing_feedback && (
              <div className="review-writing-feedback">
                <strong>Teacher Feedback:</strong> {attempt.writing_feedback}
              </div>
            )}
          </div>

          <div style={{ pointerEvents: 'none' }}>
            {(currentModTest?.tasks || []).map((task, index) => {
              if (task.type === 'form' || task.rows) {
                return (
                  <WritingPart1
                    key={task.id || index}
                    task={task}
                    answers={writingResponses.part1 || {}}
                    setAnswer={() => {}}
                  />
                );
              }
              if (task.type === 'structuredWriting' || task.items) {
                return (
                  <StructuredWritingPart
                    key={task.id || index}
                    task={task}
                    answers={writingResponses.part1 || {}}
                    setAnswer={() => {}}
                  />
                );
              }
              if (
                task.type === 'letter' ||
                task.type === 'email' ||
                task.points ||
                task.sourceEmail
              ) {
                const taskId = task.id || `task_${index}`;
                const taskValue =
                  writingResponses.letters && typeof writingResponses.letters[taskId] === 'string'
                    ? writingResponses.letters[taskId]
                    : index === 0
                      ? typeof writingResponses.part2 === 'string'
                        ? writingResponses.part2
                        : typeof writingResponses.part1 === 'string'
                          ? writingResponses.part1
                          : ''
                      : '';
                return (
                  <WritingPart2 key={taskId} task={task} value={taskValue} setValue={() => {}} />
                );
              }
              return null;
            })}
          </div>
        </main>
      ) : currentSection ? (
        <main
          className={`exam-content ${singleColumn ? 'single-column-layout' : ''} ${
            activeModule === 'listening' ? 'listening-layout' : ''
          } ${perTaskAudio ? 'per-task-audio' : ''}`}
        >
          {!singleColumn && <PassagePanel section={currentSection} />}

          <section className="question-panel">
            {singleColumn && (
              <div className="section-intro">
                <SectionMeta section={currentSection} />
                {perTaskAudio && currentSection.audio && (
                  <ReviewAudioPlayer src={currentSection.audio} />
                )}
              </div>
            )}

            {!singleColumn &&
              hasInputBlanks(currentSection) &&
              !currentSection.blocks?.some((b) => b.type === 'instructionBlock' && b.guidance) && (
                <GuidanceBanner section={currentSection} />
              )}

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
                  id={qIds[0] ? `q-${qIds[0]}` : undefined}
                  className={`review-question-wrap ${
                    allOrigCorrect || (versionMode === 'revision' && allRevCorrect)
                      ? 'is-correct'
                      : anyRevealed
                        ? 'is-revealed'
                        : 'is-incorrect'
                  }`}
                >
                  <div className={isLocked ? 'review-question-locked' : undefined}>
                    <QuestionBlock
                      block={block}
                      answers={displayAnswers}
                      setAnswer={isLocked ? () => {} : handleSetAnswer}
                      AudioPlayerComponent={ReviewAudioPlayer}
                      GuidanceBannerComponent={GuidanceBanner}
                    />
                  </div>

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
                            {r.correct || '—'}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </main>
      ) : (
        <div className="review-loading-state">No sections found for this module.</div>
      )}

      {/* Bottom Exam-Style Footer */}
      {activeModule !== 'writing' && (
        <footer className="exam-footer review-footer">
          <div className="palette">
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

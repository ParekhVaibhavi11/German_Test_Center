import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, History, Info, RotateCcw, X } from 'lucide-react';
import SharedModal from '../../../components/common/Modal.jsx';
import { StatusState } from '../../../components/common/StatusState.jsx';
import { buildModulePreviewBundle } from '../../../services/loadTest.js';
import { QuestionBlock } from '../../exam/components/questions/QuestionBlock.jsx';
import { PassagePanel } from '../../exam/components/runner/PassagePanel.jsx';
import * as libraryApi from '../api/libraryApi.js';
import {
  applyCorrectionToEntry,
  buildPreviewAnswersMap,
  editorStateToCorrectionPayload,
  entryToEditorState,
  formatAnswerSummary,
  validateEditorState,
} from '../utils/correctionEditor.js';
import { extractModuleParts, extractPartQuestions } from '../utils/correctionNavigation.js';
import { dateLabel, moduleLabel } from '../utils/libraryPresentation.js';
import AnswerCorrectionEditor from './AnswerCorrectionEditor.jsx';
import './CorrectQuestionModal.css';

const MODULE_ORDER = ['listening', 'reading', 'grammar', 'writing'];

function getPaperModules(paper) {
  if (Array.isArray(paper?.modules) && paper.modules.length) {
    return MODULE_ORDER.filter((mod) => paper.modules.includes(mod));
  }
  const validatedMods = Object.keys(paper?.validation?.modules || {});
  if (validatedMods.length) {
    return MODULE_ORDER.filter((mod) => validatedMods.includes(mod));
  }
  return ['reading'];
}

export default function CorrectQuestionModal({ paper, open, onClose }) {
  const modules = useMemo(() => getPaperModules(paper), [paper]);
  const [activeModule, setActiveModule] = useState(modules[0] || 'reading');
  const [activePartIndex, setActivePartIndex] = useState(0);
  const [activeQuestionId, setActiveQuestionId] = useState(null);
  const [moduleBundle, setModuleBundle] = useState(null);
  const [resolvedTest, setResolvedTest] = useState(null);
  const [corrections, setCorrections] = useState([]);
  const [editorState, setEditorState] = useState(null);
  const [showPassage, setShowPassage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [pendingJumpQuestionId, setPendingJumpQuestionId] = useState(null);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const loadModule = useCallback(async (paperObj, mod, { loadDetails = false } = {}) => {
    const paperId = paperObj?.id;
    if (!paperId || !mod) return;
    setLoading(true);
    setError('');
    try {
      const requests = [libraryApi.fetchPaperModuleBundle(paperId, mod)];
      if (loadDetails) {
        requests.push(libraryApi.fetchPaperDetails(paperId));
      }
      const [bundleRes, detailsRes] = await Promise.all(requests);
      setModuleBundle(bundleRes || null);
      if (detailsRes) {
        setCorrections(Array.isArray(detailsRes.corrections) ? detailsRes.corrections : []);
      }

      if (bundleRes?.data) {
        try {
          const previewBundle = await buildModulePreviewBundle({
            testId: paperId,
            name: paperObj.name,
            level: paperObj.level,
            moduleId: mod,
            config: bundleRes.config,
            data: bundleRes.data,
            answers: bundleRes.answers,
          });
          setResolvedTest(previewBundle?.[mod] || bundleRes.data);
        } catch {
          setResolvedTest(bundleRes.data);
        }
      } else {
        setResolvedTest(null);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load module data.');
      setModuleBundle(null);
      setResolvedTest(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open || !paper?.id) {
      setModuleBundle(null);
      setResolvedTest(null);
      setCorrections([]);
      setActivePartIndex(0);
      setActiveQuestionId(null);
      setEditorState(null);
      setShowPassage(false);
      setShowHistory(false);
      setConfirmRestore(false);
      setPendingJumpQuestionId(null);
      setError('');
      setSaveError('');
      setSaveSuccess('');
      return;
    }
    const firstMod = modules[0] || 'reading';
    setActiveModule(firstMod);
    setActivePartIndex(0);
    setActiveQuestionId(null);
    setShowPassage(false);
    loadModule(paper, firstMod, { loadDetails: true });
  }, [open, paper, modules, loadModule]);

  const handleModuleChange = (mod) => {
    if (mod === activeModule || !paper?.id) return;
    setActiveModule(mod);
    setActivePartIndex(0);
    setActiveQuestionId(null);
    setShowPassage(false);
    setConfirmRestore(false);
    setSaveError('');
    setSaveSuccess('');
    loadModule(paper, mod);
  };

  const displayData = resolvedTest || moduleBundle?.data || null;

  const parts = useMemo(
    () => extractModuleParts(activeModule, displayData),
    [activeModule, displayData]
  );

  const partQuestionsList = useMemo(
    () => parts.map((part) => extractPartQuestions(part, moduleBundle?.answers)),
    [parts, moduleBundle]
  );

  const safePartIndex = activePartIndex < parts.length ? activePartIndex : 0;
  const currentPart = parts[safePartIndex] || null;
  const currentQuestions = useMemo(
    () => partQuestionsList[safePartIndex] || [],
    [partQuestionsList, safePartIndex]
  );

  useEffect(() => {
    if (!pendingJumpQuestionId || !partQuestionsList.length) return;
    const targetId = String(pendingJumpQuestionId);
    const foundPartIdx = partQuestionsList.findIndex((list) =>
      list.some((slot) => slot.q === targetId)
    );
    if (foundPartIdx >= 0) {
      setActivePartIndex(foundPartIdx);
      setActiveQuestionId(targetId);
    }
    setPendingJumpQuestionId(null);
  }, [pendingJumpQuestionId, partQuestionsList]);

  useEffect(() => {
    if (!currentQuestions.length) {
      setActiveQuestionId(null);
      return;
    }
    if (pendingJumpQuestionId) return;
    if (!currentQuestions.some((item) => item.q === activeQuestionId)) {
      setActiveQuestionId(currentQuestions[0].q);
    }
  }, [currentQuestions, activeQuestionId, pendingJumpQuestionId]);

  const activeQuestionIndex = useMemo(
    () => currentQuestions.findIndex((item) => item.q === activeQuestionId),
    [currentQuestions, activeQuestionId]
  );
  const activeQuestion =
    activeQuestionIndex >= 0 ? currentQuestions[activeQuestionIndex] : currentQuestions[0] || null;

  const moduleCorrectionCounts = useMemo(() => {
    const counts = {};
    for (const item of corrections) {
      if (item?.module) {
        counts[item.module] = (counts[item.module] || 0) + 1;
      }
    }
    return counts;
  }, [corrections]);

  const correctionMap = useMemo(() => {
    const map = new Map();
    for (const item of corrections) {
      if (item?.module === activeModule && item?.question_id != null) {
        map.set(String(item.question_id), item);
      }
    }
    return map;
  }, [corrections, activeModule]);

  const activeCorrectionRecord = activeQuestion ? correctionMap.get(activeQuestion.q) || null : null;

  const effectiveEntry = useMemo(() => {
    if (!activeQuestion) return null;
    if (!activeCorrectionRecord) return activeQuestion.answerEntry;
    return applyCorrectionToEntry(activeQuestion.answerEntry, activeCorrectionRecord.correction_json);
  }, [activeQuestion, activeCorrectionRecord]);

  useEffect(() => {
    if (!activeQuestion) {
      setEditorState(null);
      return;
    }
    setEditorState(entryToEditorState(activeQuestion.blockType, effectiveEntry));
    setConfirmRestore(false);
    setSaveError('');
    setSaveSuccess('');
  }, [activeQuestion, effectiveEntry]);

  const handleJumpToCorrection = (item) => {
    const targetMod = item.module;
    const targetQ = String(item.question_id);
    setShowHistory(false);
    setConfirmRestore(false);
    setSaveError('');
    setSaveSuccess('');
    if (targetMod === activeModule) {
      setPendingJumpQuestionId(targetQ);
    } else {
      setActiveModule(targetMod);
      setActivePartIndex(0);
      setActiveQuestionId(null);
      setPendingJumpQuestionId(targetQ);
      loadModule(paper, targetMod);
    }
  };

  const handleRestoreOriginal = async () => {
    if (!paper?.id || !activeQuestion || !activeCorrectionRecord || restoring) return;
    setRestoring(true);
    setSaveError('');
    setSaveSuccess('');
    try {
      await libraryApi.deleteQuestionCorrection(paper.id, activeModule, activeQuestion.q);
      setCorrections((prev) =>
        prev.filter(
          (item) =>
            !(
              item.module === activeModule &&
              String(item.question_id) === String(activeQuestion.q)
            )
        )
      );
      setConfirmRestore(false);
      setSaveSuccess('Original answer restored for future attempts.');
    } catch (err) {
      setSaveError(err?.message || 'Failed to restore original answer.');
      setConfirmRestore(false);
    } finally {
      setRestoring(false);
    }
  };

  const handleSaveCorrection = async () => {
    if (!paper?.id || !activeQuestion || !editorState || saving) return;
    const clientProblem = validateEditorState(editorState);
    if (clientProblem) {
      setSaveError(clientProblem);
      setSaveSuccess('');
      return;
    }

    setSaving(true);
    setSaveError('');
    setSaveSuccess('');
    try {
      const payload = editorStateToCorrectionPayload(
        activeQuestion.blockType,
        activeQuestion.answerEntry,
        editorState
      );
      const res = await libraryApi.saveQuestionCorrection(
        paper.id,
        activeModule,
        activeQuestion.q,
        { updatedAnswer: payload }
      );
      if (res?.correction) {
        setCorrections((prev) => {
          const filtered = prev.filter(
            (item) =>
              !(
                item.module === activeModule &&
                String(item.question_id) === String(activeQuestion.q)
              )
          );
          return [res.correction, ...filtered];
        });
      }
      setSaveSuccess('Correction saved. Applies to future attempts only.');
    } catch (err) {
      setSaveError(err?.message || 'Failed to save correction.');
    } finally {
      setSaving(false);
    }
  };

  const draftEntry = useMemo(() => {
    if (!activeQuestion || !editorState || activeQuestion.isWriting) return undefined;
    if (editorState.mode === 'wordSearch') return effectiveEntry;
    return editorStateToCorrectionPayload(
      activeQuestion.blockType,
      activeQuestion.answerEntry,
      editorState
    );
  }, [activeQuestion, editorState, effectiveEntry]);

  const previewAnswers = useMemo(
    () => buildPreviewAnswersMap(currentQuestions, activeQuestion?.q, draftEntry),
    [currentQuestions, activeQuestion?.q, draftEntry]
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!activeQuestion || !editorState || activeQuestion.isWriting || editorState.mode === 'wordSearch') {
      return false;
    }
    return JSON.stringify(draftEntry) !== JSON.stringify(effectiveEntry);
  }, [activeQuestion, editorState, draftEntry, effectiveEntry]);

  const hasPassageContext = useMemo(() => {
    const sec = currentPart?.section;
    if (!sec || currentPart?.isWriting) return false;
    return Boolean(
      (Array.isArray(sec.documents) && sec.documents.length) ||
        sec.passage ||
        sec.passageTitle ||
        sec.notice ||
        sec.noticeTitle
    );
  }, [currentPart]);

  const canGoPrev = safePartIndex > 0 || activeQuestionIndex > 0;
  const canGoNext =
    (activeQuestionIndex >= 0 && activeQuestionIndex < currentQuestions.length - 1) ||
    safePartIndex < parts.length - 1;

  const handleStep = (direction) => {
    if (direction === -1) {
      if (activeQuestionIndex > 0) {
        setActiveQuestionId(currentQuestions[activeQuestionIndex - 1].q);
      } else if (safePartIndex > 0) {
        const prevPartIdx = safePartIndex - 1;
        const prevQuestions = partQuestionsList[prevPartIdx] || [];
        setActivePartIndex(prevPartIdx);
        setActiveQuestionId(prevQuestions[prevQuestions.length - 1]?.q ?? null);
      }
    } else if (direction === 1) {
      if (activeQuestionIndex >= 0 && activeQuestionIndex < currentQuestions.length - 1) {
        setActiveQuestionId(currentQuestions[activeQuestionIndex + 1].q);
      } else if (safePartIndex < parts.length - 1) {
        const nextPartIdx = safePartIndex + 1;
        const nextQuestions = partQuestionsList[nextPartIdx] || [];
        setActivePartIndex(nextPartIdx);
        setActiveQuestionId(nextQuestions[0]?.q ?? null);
      }
    }
  };

  if (!open || !paper) return null;

  return (
    <SharedModal open={open} onClose={onClose} portal className="cqm-modal" maxWidth={1080}>
      <div className="cqm-header">
        <div className="cqm-header-left">
          <h3 className="cqm-title">Correct a Question</h3>
          <span className="cqm-paper-badge" title={`${paper.name} · ${paper.level}`}>
            {paper.name} · {paper.level}
          </span>
          {paper.status && <span className="cqm-status-pill">{paper.status}</span>}
        </div>
        <button
          type="button"
          className="cqm-close-btn"
          onClick={onClose}
          aria-label="Close correction popup"
        >
          <X size={18} />
        </button>
      </div>

      <div className="cqm-nav-shell">
        <div className="cqm-nav-row">
          <div className="cqm-module-tabs" role="tablist" aria-label="Test modules">
            {modules.map((mod) => {
              const count = moduleCorrectionCounts[mod] || 0;
              return (
                <button
                  key={mod}
                  type="button"
                  role="tab"
                  aria-selected={activeModule === mod}
                  className={`cqm-module-tab${activeModule === mod ? ' is-active' : ''}`}
                  onClick={() => handleModuleChange(mod)}
                >
                  <span>{moduleLabel(mod)}</span>
                  {count > 0 && <span className="cqm-tab-badge">{count}</span>}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className={`cqm-history-btn${showHistory ? ' is-active' : ''}`}
            onClick={() => setShowHistory((prev) => !prev)}
            disabled={corrections.length === 0}
          >
            <History size={14} />
            <span>
              History ({corrections.length})
            </span>
          </button>
        </div>

        {!loading && !error && parts.length > 0 && (
          <div className="cqm-nav-row">
            <div className="cqm-part-tabs" role="tablist" aria-label="Parts">
              {parts.map((part, idx) => {
                const partHasCorrection = (partQuestionsList[idx] || []).some((q) =>
                  correctionMap.has(q.q)
                );
                return (
                  <button
                    key={part.id}
                    type="button"
                    role="tab"
                    aria-selected={safePartIndex === idx}
                    title={part.title}
                    className={`cqm-part-tab${safePartIndex === idx ? ' is-active' : ''}`}
                    onClick={() => {
                      setActivePartIndex(idx);
                      setActiveQuestionId(partQuestionsList[idx]?.[0]?.q ?? null);
                    }}
                  >
                    <span>{part.label}</span>
                    {partHasCorrection && (
                      <span className="cqm-corrected-dot" aria-label="Has corrections" />
                    )}
                  </button>
                );
              })}
            </div>

            {currentQuestions.length > 1 && (
              <div className="cqm-step-btns">
                <button
                  type="button"
                  className="cqm-step-btn"
                  disabled={!canGoPrev}
                  onClick={() => handleStep(-1)}
                  aria-label="Previous question"
                >
                  <ChevronLeft size={15} />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  className="cqm-step-btn"
                  disabled={!canGoNext}
                  onClick={() => handleStep(1)}
                  aria-label="Next question"
                >
                  <span>Next</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>
        )}

        {!loading && !error && activeModule !== 'writing' && currentQuestions.length > 0 && (
          <div className="cqm-qnum-bar" aria-label="Question numbers">
            {currentQuestions.map((slot) => {
              const isSelected = activeQuestion?.q === slot.q;
              const isCorrected = correctionMap.has(slot.q);
              return (
                <button
                  key={slot.q}
                  type="button"
                  className={`cqm-qnum-btn${isSelected ? ' is-active' : ''}${isCorrected ? ' is-corrected' : ''}`}
                  onClick={() => setActiveQuestionId(slot.q)}
                  aria-current={isSelected ? 'true' : undefined}
                  title={`Question ${slot.q}${isCorrected ? ' (Corrected)' : ''}`}
                >
                  <span>{slot.q}</span>
                  {isCorrected && <span className="cqm-qnum-dot" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="cqm-body">
        {showHistory && corrections.length > 0 && (
          <div className="cqm-history-drawer" aria-label="Correction history">
            <div className="cqm-history-head">
              <strong>Correction History ({corrections.length})</strong>
              <button
                type="button"
                className="cqm-passage-toggle"
                onClick={() => setShowHistory(false)}
              >
                Close
              </button>
            </div>
            <ul className="cqm-history-list">
              {corrections.map((item) => {
                const val =
                  item.correction_json?.updatedAnswer ??
                  item.correction_json?.answer ??
                  item.correction_json?.correctAnswer ??
                  item.correction_json;
                return (
                  <li
                    key={item.id || `${item.module}-${item.question_id}`}
                    className="cqm-history-item"
                  >
                    <div className="cqm-history-info">
                      <span className="cqm-kind-badge">{moduleLabel(item.module)}</span>
                      <strong>Question {item.question_id}</strong>
                      <code className="cqm-answer-code">{formatAnswerSummary(val)}</code>
                      <span className="cqm-history-meta">
                        {item.updated_by_name ? `${item.updated_by_name} · ` : ''}
                        {item.updated_at ? dateLabel(item.updated_at, true) : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="cqm-passage-toggle"
                      onClick={() => handleJumpToCorrection(item)}
                    >
                      Open
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {loading ? (
          <StatusState
            type="loading"
            title="Loading module"
            message={`Fetching ${moduleLabel(activeModule)} questions...`}
          />
        ) : error ? (
          <StatusState
            type="error"
            title="Could not load module"
            message={error}
            onRetry={() => loadModule(paper, activeModule, { loadDetails: true })}
          />
        ) : (
          <>
            {activeModule === 'writing' && (
              <div className="cqm-notice" role="note">
                <Info size={16} />
                <span>
                  Writing tasks are manually evaluated and do not use objective answer keys.
                </span>
              </div>
            )}

            {!activeQuestion ? (
              <StatusState
                type="empty"
                title="No questions found"
                message="This part has no gradable questions to display."
              />
            ) : (
              <div className="cqm-question-shell">
                <div className="cqm-question-meta">
                  <div>
                    <h4 className="cqm-question-heading">
                      {activeQuestion.isWriting
                        ? currentPart?.title || 'Writing Task'
                        : `Question ${activeQuestion.q}`}
                    </h4>
                    {currentPart?.title && !activeQuestion.isWriting && (
                      <p className="cqm-part-subtitle">{currentPart.title}</p>
                    )}
                  </div>
                  <div className="cqm-question-badges">
                    {hasPassageContext && (
                      <button
                        type="button"
                        className="cqm-passage-toggle"
                        onClick={() => setShowPassage((prev) => !prev)}
                      >
                        <BookOpen size={14} />
                        <span>{showPassage ? 'Hide passage' : 'View passage'}</span>
                      </button>
                    )}
                    <span className="cqm-kind-badge">{activeQuestion.kindLabel}</span>
                    {activeCorrectionRecord && (
                      <span className="cqm-corrected-badge">Corrected</span>
                    )}
                  </div>
                </div>

                {showPassage && hasPassageContext && (
                  <div className="cqm-passage-drawer">
                    <PassagePanel section={currentPart.section} test={displayData} />
                  </div>
                )}

                {activeQuestion.isWriting ? (
                  <div className="cqm-question-preview-box">
                    <p className="cqm-question-prompt">
                      {activeQuestion.prompt || 'Manual writing prompt.'}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="cqm-cbt-preview" aria-label="Original question preview">
                      <QuestionBlock
                        block={activeQuestion.block}
                        answers={previewAnswers}
                        setAnswer={() => {}}
                      />
                    </div>

                    {saveError && (
                      <div className="cqm-feedback is-error" role="alert">
                        {saveError}
                      </div>
                    )}
                    {saveSuccess && (
                      <div className="cqm-feedback is-success" role="status">
                        {saveSuccess}
                      </div>
                    )}

                    <AnswerCorrectionEditor
                      question={activeQuestion}
                      originalEntry={activeQuestion.answerEntry}
                      effectiveEntry={effectiveEntry}
                      correctionRecord={activeCorrectionRecord}
                      editorState={editorState}
                      onChangeState={(next) => {
                        setEditorState(next);
                        if (saveError) setSaveError('');
                        if (saveSuccess) setSaveSuccess('');
                      }}
                    />
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {confirmRestore && activeCorrectionRecord && (
        <div className="cqm-restore-confirm" role="alert">
          <span>
            Restore <strong>Question {activeQuestion?.q}</strong> to its original answer? Future attempts will use the original key.
          </span>
          <div className="cqm-restore-confirm-actions">
            <button
              type="button"
              className="portal-btn-outline"
              disabled={restoring}
              onClick={() => setConfirmRestore(false)}
            >
              Keep Correction
            </button>
            <button
              type="button"
              className="portal-btn-primary cqm-danger-btn"
              disabled={restoring}
              onClick={handleRestoreOriginal}
            >
              {restoring ? 'Restoring...' : 'Confirm Restore'}
            </button>
          </div>
        </div>
      )}

      <div className="cqm-footer">
        <p className="cqm-footer-note">
          {hasUnsavedChanges
            ? 'Unsaved answer changes ready.'
            : 'Corrections apply to future attempts. Existing submissions remain unchanged.'}
        </p>
        <div className="cqm-footer-actions">
          <button
            type="button"
            className="portal-btn-outline"
            disabled={!activeCorrectionRecord || saving || restoring}
            onClick={() => setConfirmRestore(true)}
          >
            <RotateCcw size={14} style={{ marginRight: 6 }} />
            Restore Original
          </button>
          <button type="button" className="portal-btn-outline" onClick={onClose} disabled={saving || restoring}>
            Cancel
          </button>
          <button
            type="button"
            className="portal-btn-primary"
            disabled={!hasUnsavedChanges || saving || restoring}
            onClick={handleSaveCorrection}
          >
            {saving ? 'Saving...' : 'Save Correction'}
          </button>
        </div>
      </div>
    </SharedModal>
  );
}

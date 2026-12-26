import React, { useEffect, useState } from 'react';
import { gradeAttemptSpeaking, gradeAttemptWriting } from '../../../shared/api/attempts.api.js';

export function WritingMark({ attempt, onSaved }) {
  const [score, setScore] = useState(
    attempt?.writing_score !== null && attempt?.writing_score !== undefined
      ? String(attempt.writing_score)
      : ''
  );
  const [maxScore, setMaxScore] = useState(
    attempt?.writing_max ? String(attempt.writing_max) : '25'
  );
  const [feedback, setFeedback] = useState(attempt?.writing_feedback || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setScore(
      attempt?.writing_score !== null && attempt?.writing_score !== undefined
        ? String(attempt.writing_score)
        : ''
    );
    setMaxScore(attempt?.writing_max ? String(attempt.writing_max) : '25');
    setFeedback(attempt?.writing_feedback || '');
  }, [attempt?.id, attempt?.writing_score, attempt?.writing_max, attempt?.writing_feedback]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await gradeAttemptWriting(attempt.id, {
        writingScore: Number(score),
        writingMax: Number(maxScore) || 25,
        writingFeedback: feedback,
      });
      setNotice('Writing score saved.');
      onSaved?.(res?.attempt);
    } catch (err) {
      setError(err.message || 'Could not save writing grade.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="perf-staff no-print" onSubmit={handleSubmit}>
      <h4>Writing score</h4>
      <p>
        {attempt?.writing_score !== null && attempt?.writing_score !== undefined
          ? 'This score was recorded by a teacher. Saving again updates it.'
          : 'Enter the writing score and optional examiner feedback.'}
      </p>
      {error && (
        <p role="alert" style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
          {error}
        </p>
      )}
      {notice && (
        <p role="status" style={{ color: 'var(--dark-success, #15803d)', fontWeight: 600 }}>
          {notice}
        </p>
      )}
      <div className="perf-mark">
        <label className="perf-field" style={{ flex: '0 0 130px' }}>
          <span>Writing score</span>
          <input
            type="number"
            min="0"
            step="0.5"
            required
            value={score}
            onChange={(e) => setScore(e.target.value)}
          />
        </label>
        <label className="perf-field" style={{ flex: '0 0 130px' }}>
          <span>Max score</span>
          <input
            type="number"
            min="1"
            step="1"
            required
            value={maxScore}
            onChange={(e) => setMaxScore(e.target.value)}
          />
        </label>
        <label className="perf-field">
          <span>
            Feedback <small>(optional)</small>
          </span>
          <textarea
            maxLength={10000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </label>
      </div>
      <button
        type="submit"
        className="perf-btn perf-btn-primary"
        disabled={saving}
        style={{ marginTop: 12 }}
      >
        {saving ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}

export function SpeakingMark({ attempt, onSaved }) {
  const spk = attempt?.responses_json?.speaking;
  const [score, setScore] = useState(
    spk?.score !== undefined && spk?.score !== null ? String(spk.score) : ''
  );
  const [maxScore, setMaxScore] = useState(spk?.maxScore ? String(spk.maxScore) : '25');
  const [feedback, setFeedback] = useState(spk?.feedback || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const next = attempt?.responses_json?.speaking;
    setScore(next?.score !== undefined && next?.score !== null ? String(next.score) : '');
    setMaxScore(next?.maxScore ? String(next.maxScore) : '25');
    setFeedback(next?.feedback || '');
  }, [attempt?.id, spk?.score, spk?.maxScore, spk?.feedback]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!attempt?.id) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await gradeAttemptSpeaking(attempt.id, {
        speakingScore: Number(score),
        speakingMax: Number(maxScore) || 25,
        speakingFeedback: feedback,
      });
      setNotice('Speaking score saved.');
      onSaved?.(res?.attempt);
    } catch (err) {
      setError(err.message || 'Could not save speaking mark.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="perf-staff no-print" onSubmit={handleSubmit} style={{ marginBottom: 20 }}>
      <h4>Speaking evaluation</h4>
      <p>Award official speaking marks and optional examiner feedback.</p>
      {error && (
        <p role="alert" style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
          {error}
        </p>
      )}
      {notice && (
        <p role="status" style={{ color: 'var(--dark-success, #15803d)', fontWeight: 600 }}>
          {notice}
        </p>
      )}
      <div className="perf-mark">
        <label className="perf-field" style={{ flex: '0 0 140px' }}>
          <span>Speaking score</span>
          <input
            type="number"
            min="0"
            step="0.5"
            required
            placeholder="e.g. 18"
            value={score}
            onChange={(e) => setScore(e.target.value)}
          />
        </label>
        <label className="perf-field" style={{ flex: '0 0 140px' }}>
          <span>Max score</span>
          <input
            type="number"
            min="1"
            step="1"
            required
            value={maxScore}
            onChange={(e) => setMaxScore(e.target.value)}
          />
        </label>
        <label className="perf-field">
          <span>
            Examiner Feedback <small>(optional)</small>
          </span>
          <textarea
            maxLength={10000}
            placeholder="Fluency, vocabulary, grammatical accuracy, and pronunciation feedback..."
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </label>
      </div>
      <button
        type="submit"
        className="perf-btn perf-btn-primary"
        disabled={saving}
        style={{ marginTop: 12 }}
      >
        {saving ? 'Saving…' : spk?.score !== undefined && spk?.score !== null ? 'Update speaking mark' : 'Save speaking mark'}
      </button>
    </form>
  );
}

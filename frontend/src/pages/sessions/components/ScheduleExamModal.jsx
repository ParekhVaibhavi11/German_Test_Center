import * as libraryApi from '../../library/api/libraryApi.js';
import React, { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import Modal from '../../../components/common/Modal.jsx';
import { createExamSession, fetchLibraryPapers, updateExamSession } from '../api/sessionsApi.js';
import ModuleDurationsEditor, {
  sumDurations,
} from '../../library/components/ModuleDurationsEditor.jsx';

const WORKSHEET_SLUGS = new Set(['worksheet', 'b1-worksheet', 'practice-test']);

function isSchedulablePaper(paper) {
  if (paper?.status !== 'published') return false;
  if (paper?.usage_mode) return paper.usage_mode === 'exam';
  return !WORKSHEET_SLUGS.has(paper?.category_slug);
}

function toLocalDateTimeInput(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ScheduleExamModal({
  batch,
  batches = [],
  initialSession = null,
  onClose,
  onScheduled,
}) {
  const isEdit = Boolean(initialSession);
  const [selectedBatchId, setSelectedBatchId] = useState(batch?.id ? String(batch.id) : String(batches[0]?.id || ''));
  const activeBatch = batch || batches.find((b) => String(b.id) === String(selectedBatchId)) || null;

  const [papers, setPapers] = useState([]);
  const [paperId, setPaperId] = useState(initialSession?.paper_id || '');
  const [title, setTitle] = useState(initialSession?.title || '');
  const [startTime, setStartTime] = useState(
    toLocalDateTimeInput(initialSession?.start_time ?? new Date())
  );
  const [durationMinutes, setDurationMinutes] = useState(initialSession?.duration_minutes || 60);

  const [moduleDurations, setModuleDurations] = useState({});
  const [detectedModules, setDetectedModules] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLibraryPapers()
      .then((res) => {
        const list = (res.papers || []).filter(isSchedulablePaper);
        setPapers(list);
        if (!initialSession?.paper_id && list.length > 0) setPaperId(list[0].id);
      })
      .catch(() => {
        setPapers([]);
      });
  }, [initialSession?.paper_id]);

  useEffect(() => {
    if (!paperId) return;
    let active = true;
    libraryApi.fetchPaperDetails(paperId)
      .then((res) => {
        if (!active) return;
        const durs = res.durations || {};
        const mods = Object.keys(res.paper?.validation?.modules || durs);
        setModuleDurations(durs);
        setDetectedModules(mods);
        const total = sumDurations(durs, mods);
        if (total > 0 && (!isEdit || paperId !== initialSession?.paper_id)) {
          setDurationMinutes(total);
        }
      })
      .catch(() => {
        if (!active) return;
        setModuleDurations({});
        setDetectedModules([]);
      });
    return () => {
      active = false;
    };
  }, [paperId]);

  const handleDurationsChange = (nextDurations) => {
    setModuleDurations(nextDurations);
    const total = sumDurations(nextDurations, detectedModules);
    if (total > 0) setDurationMinutes(total);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!startTime) {
      setError('Please select a start date and time.');
      return;
    }

    const startMs = new Date(startTime).getTime();
    const initialStartInput = toLocalDateTimeInput(initialSession?.start_time);
    const startChanged = !isEdit || startTime !== initialStartInput;
    if (Number.isNaN(startMs)) {
      setError('Please select a valid start date and time.');
      return;
    }
    if (startChanged && startMs < Date.now() - 60 * 1000) {
      setError('Start time cannot be in the past.');
      return;
    }

    setSubmitting(true);
    try {
      const targetPaperId = paperId;

      if (!targetPaperId) {
        throw new Error('Please select a test paper.');
      }

      if (!activeBatch?.id) {
        throw new Error('Please select a batch.');
      }

      if (isEdit) {
        await updateExamSession(initialSession.id, {
          paperId: targetPaperId,
          title: title.trim() || undefined,
          startTime: new Date(startTime).toISOString(),
          durationMinutes: Number(durationMinutes),
          ...(Object.keys(moduleDurations).length > 0 ? { moduleDurations } : {}),
        });
      } else {
        await createExamSession({
          batchId: activeBatch.id,
          paperId: targetPaperId,
          title: title.trim() || undefined,
          startTime: new Date(startTime).toISOString(),
          durationMinutes: Number(durationMinutes),
          ...(Object.keys(moduleDurations).length > 0 ? { moduleDurations } : {}),
        });
      }

      onScheduled?.(activeBatch);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to schedule exam.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle = isEdit
    ? activeBatch
      ? `Edit exam — ${activeBatch.name}`
      : 'Edit exam'
    : activeBatch
      ? `Schedule exam — ${activeBatch.name}`
      : 'Schedule exam';

  return (
    <Modal open onClose={onClose} title={modalTitle}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && <div className="auth-alert error">{error}</div>}

        {!batch && (
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600 }}>
            Select Batch
            <select
              className="portal-select"
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              required
            >
              <option value="">Choose a batch...</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.level ? `(${b.level})` : ''}
                </option>
              ))}
            </select>
          </label>
        )}

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600 }}>
          Test paper
          <select
            className="portal-select"
            value={paperId}
            onChange={(e) => setPaperId(e.target.value)}
            required
          >
            <option value="">
              {papers.length === 0 ? 'No published exam papers available' : 'Choose a test paper...'}
            </option>
            {papers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.level}){p.category_name ? ` — ${p.category_name}` : ''}
              </option>
            ))}
          </select>
        </label>

        <ModuleDurationsEditor
          durations={moduleDurations}
          modules={detectedModules}
          onChange={handleDurationsChange}
        />

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600, minWidth: 0 }}>
          Session title (optional)
          <input
            className="portal-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Defaults to test paper name"
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 150px', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600, minWidth: 0 }}>
            Starts at
            <input
              type="datetime-local"
              className="portal-input"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600, minWidth: 0 }}>
            Length (minutes)
            <input
              type="number"
              min={5}
              max={480}
              className="portal-input"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              required
            />
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
          <button type="button" className="portal-btn-outline" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="portal-btn-primary" disabled={submitting}>
            <CalendarClock size={15} />
            {submitting
              ? isEdit
                ? 'Saving...'
                : 'Scheduling...'
              : isEdit
                ? 'Save changes'
                : 'Schedule exam'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

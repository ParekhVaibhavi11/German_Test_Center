import React, { useEffect, useState } from 'react';
import { CalendarClock, Upload } from 'lucide-react';
import Modal from '../../components/common/Modal.jsx';
import { apiRequest } from '../../shared/api/client.js';
import { createExamSession, fetchLibraryPapers, updateExamSession } from '../../pages/sessions/api/sessionsApi.js';
import ModuleDurationsEditor, {
  extractDurationsFromFiles,
  sumDurations,
} from '../library/components/ModuleDurationsEditor.jsx';

const MIN_SCHEDULE_LEAD_MS = 15 * 60 * 1000;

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

  const [source, setSource] = useState('existing'); // 'existing' | 'upload'
  const [papers, setPapers] = useState([]);
  const [paperId, setPaperId] = useState(initialSession?.paper_id || '');
  const [title, setTitle] = useState(initialSession?.title || '');
  const [startTime, setStartTime] = useState(toLocalDateTimeInput(initialSession?.start_time));
  const [durationMinutes, setDurationMinutes] = useState(initialSession?.duration_minutes || 60);

  // Upload fields for new ZIP / folder
  const [uploadId, setUploadId] = useState('');
  const [uploadName, setUploadName] = useState('');
  const [uploadLevel, setUploadLevel] = useState(activeBatch?.level || 'A1');
  const [uploadFiles, setUploadFiles] = useState([]);

  const [moduleDurations, setModuleDurations] = useState({});
  const [detectedModules, setDetectedModules] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLibraryPapers()
      .then((res) => {
        const list = res.papers || [];
        setPapers(list);
        if (!initialSession?.paper_id && list.length > 0) setPaperId(list[0].id);
      })
      .catch(() => {
        setPapers([]);
      });
  }, [initialSession?.paper_id]);

  useEffect(() => {
    if (source !== 'existing' || !paperId) return;
    let active = true;
    apiRequest(`/library/${encodeURIComponent(paperId)}/details`)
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
  }, [source, paperId]);

  const handleFolderPick = async (e) => {
    const files = Array.from(e.target.files || []);
    setUploadFiles(files);
    if (files.length > 0 && files[0].webkitRelativePath) {
      const folderName = files[0].webkitRelativePath.split('/')[0];
      const cleanId = folderName.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
      setUploadId(cleanId);
      setUploadName((prev) => prev || folderName);
    }
    if (files.length > 0) {
      const extracted = await extractDurationsFromFiles(files);
      setModuleDurations(extracted.durations || {});
      setDetectedModules(extracted.modules || []);
      const total = sumDurations(extracted.durations, extracted.modules);
      if (total > 0) setDurationMinutes(total);
    } else {
      setModuleDurations({});
      setDetectedModules([]);
    }
  };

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
    if (startChanged && startMs < Date.now() + MIN_SCHEDULE_LEAD_MS) {
      setError('Start time must be at least 15 minutes from now (cannot schedule in the past).');
      return;
    }

    setSubmitting(true);
    try {
      let targetPaperId = paperId;

      if (source === 'upload') {
        if (uploadFiles.length === 0) {
          throw new Error('Please choose a test folder to upload.');
        }
        if (!uploadId.trim() || !uploadName.trim()) {
          throw new Error('Package ID and name are required for upload.');
        }
        const formData = new FormData();
        formData.append('id', uploadId.trim());
        formData.append('name', uploadName.trim());
        formData.append('level', uploadLevel);
        if (Object.keys(moduleDurations).length > 0) {
          formData.append('durations', JSON.stringify(moduleDurations));
        }
        for (const file of uploadFiles) {
          const rel = (file.webkitRelativePath || file.name).replace(/\//g, '___');
          formData.append('files', file, rel);
        }
        const uploaded = await apiRequest('/admin/upload-test', {
          method: 'POST',
          body: formData,
        });
        targetPaperId = uploaded?.paper?.id || uploadId.trim();
      }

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
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedBatchId(nextId);
                const found = batches.find((b) => String(b.id) === String(nextId));
                if (found?.level) setUploadLevel(found.level);
              }}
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

        <div className="portal-tabs" style={{ marginBottom: 4 }}>
          <button
            type="button"
            className={`portal-tab ${source === 'existing' ? 'active' : ''}`}
            onClick={() => setSource('existing')}
          >
            Select uploaded test
          </button>
          <button
            type="button"
            className={`portal-tab ${source === 'upload' ? 'active' : ''}`}
            onClick={() => setSource('upload')}
          >
            <Upload size={14} />
            Upload new package
          </button>
        </div>

        {source === 'existing' ? (
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600 }}>
            Test paper
            <select
              className="portal-select"
              value={paperId}
              onChange={(e) => setPaperId(e.target.value)}
              required
            >
              <option value="">Choose a test paper...</option>
              {papers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.level}) — {p.status}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', fontWeight: 600 }}>
              Test folder
              <input
                type="file"
                webkitdirectory="true"
                directory="true"
                multiple
                onChange={handleFolderPick}
              />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) 96px', gap: 10 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600, minWidth: 0 }}>
                Package ID
                <input
                  className="portal-input"
                  value={uploadId}
                  onChange={(e) => setUploadId(e.target.value)}
                  placeholder="a1-mock-01"
                  required
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600, minWidth: 0 }}>
                Paper name
                <input
                  className="portal-input"
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  placeholder="A1 Mock Test 1"
                  required
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600, minWidth: 0 }}>
                Level
                <select
                  className="portal-select"
                  style={{ width: '100%', boxSizing: 'border-box' }}
                  value={uploadLevel}
                  onChange={(e) => setUploadLevel(e.target.value)}
                >
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                </select>
              </label>
            </div>
          </div>
        )}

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
              min={toLocalDateTimeInput(Date.now() + MIN_SCHEDULE_LEAD_MS)}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted, #64748b)' }}>
              Must be at least 15 minutes from now.
            </span>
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

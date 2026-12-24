import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Headphones,
  Info,
  Languages,
  MoreVertical,
  PenLine,
  Pencil,
  RotateCcw,
  Upload,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../../shared/api/api.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import Modal from '../../components/common/Modal.jsx';
import BulkSelectHeader from '../../components/common/BulkSelectHeader.jsx';
import ModuleDurationsEditor, {
  extractDurationsFromFiles,
} from '../../features/library/components/ModuleDurationsEditor.jsx';
import { ObjectiveExam } from '../exam/ObjectiveExamPage.jsx';
import { WritingExam } from '../exam/WritingExamPage.jsx';
import { buildModulePreviewBundle } from '../../services/loadTest.js';

const PREVIEW_SECTIONS = [
  { id: 'reading', label: 'Reading', Icon: BookOpen },
  { id: 'listening', label: 'Listening', Icon: Headphones },
  { id: 'writing', label: 'Writing', Icon: PenLine },
  { id: 'grammar', label: 'Grammar', Icon: Languages },
];

export default function TestLibraryView() {
  const [papers, setPapers] = useState([]);
  const [counts, setCounts] = useState({ all: 0, draft: 0, published: 0, archived: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all'); // 'all' | 'draft' | 'published' | 'archived'
  const [levelFilter, setLevelFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [openMenuId, setOpenMenuId] = useState(null);
  useOutsideMenuClose(Boolean(openMenuId), () => setOpenMenuId(null));
  const [error, setError] = useState('');

  // Upload modal
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    id: '',
    name: '',
    level: 'A1',
    categoryId: '',
    replacesTestId: '',
  });
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploadDurations, setUploadDurations] = useState({});
  const [uploadModules, setUploadModules] = useState([]);
  const [uploading, setUploading] = useState(false);

  // Edit timings modal
  const [timingsPaper, setTimingsPaper] = useState(null);
  const [editDurations, setEditDurations] = useState({});
  const [editDurationModules, setEditDurationModules] = useState([]);
  const [timingsConfirmStep, setTimingsConfirmStep] = useState(false);
  const [savingTimings, setSavingTimings] = useState(false);

  // Bulk selection & actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkTimingsOpen, setBulkTimingsOpen] = useState(false);
  const [bulkTimingsConfirmStep, setBulkTimingsConfirmStep] = useState(false);
  const [bulkDurations, setBulkDurations] = useState({});
  const [bulkConfirmAction, setBulkConfirmAction] = useState(null); // 'publish' | 'unpublish' | 'archive'
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkNotice, setBulkNotice] = useState('');

  useEffect(() => {
    if (!bulkNotice) return undefined;
    const t = setTimeout(() => setBulkNotice(''), 4000);
    return () => clearTimeout(t);
  }, [bulkNotice]);

  // Details modal (no hash)
  const [detailsPaper, setDetailsPaper] = useState(null);

  // Preview modal
  const [previewPaper, setPreviewPaper] = useState(null);
  const [previewModule, setPreviewModule] = useState(null);
  const [previewBundle, setPreviewBundle] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  // Correct a question modal
  const [correctPaper, setCorrectPaper] = useState(null);
  const [correctModule, setCorrectModule] = useState('');
  const [moduleData, setModuleData] = useState(null);
  const [moduleAnswers, setModuleAnswers] = useState({});
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [savingCorrection, setSavingCorrection] = useState(false);

  const loadLibrary = async () => {
    setLoading(true);
    setError('');
    try {
      const [libData, catData] = await Promise.all([
        apiRequest('/library'),
        apiRequest('/library/categories'),
      ]);
      setPapers(libData.papers || []);
      setCounts(libData.counts || { all: 0, draft: 0, published: 0, archived: 0 });
      setCategories(catData.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLibrary();
  }, []);

  const filteredPapers = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return papers.filter((p) => {
      if (tab !== 'all' && p.status !== tab) return false;
      if (levelFilter && p.level !== levelFilter) return false;
      if (categoryFilter && String(p.category_id) !== String(categoryFilter)) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [papers, tab, levelFilter, categoryFilter, debouncedSearch]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visibleIds = useMemo(() => filteredPapers.map((p) => p.id), [filteredPapers]);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedSet.has(id)) && !allVisibleSelected;

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const paperQuickSelectOptions = [
    { id: 'all', label: 'All', onSelect: () => setSelectedIds(visibleIds) },
    { id: 'none', label: 'None', onSelect: () => setSelectedIds([]) },
    {
      id: 'published',
      label: 'Published',
      onSelect: () =>
        setSelectedIds(filteredPapers.filter((p) => p.status === 'published').map((p) => p.id)),
    },
    {
      id: 'draft',
      label: 'Drafts',
      onSelect: () =>
        setSelectedIds(filteredPapers.filter((p) => p.status === 'draft').map((p) => p.id)),
    },
    {
      id: 'archived',
      label: 'Archived',
      onSelect: () =>
        setSelectedIds(filteredPapers.filter((p) => p.status === 'archived').map((p) => p.id)),
    },
  ];

  const runBulkAction = async (action, extra = {}) => {
    if (selectedIds.length === 0) return;
    setBulkSaving(true);
    setError('');
    setBulkNotice('');
    try {
      const res = await apiRequest('/library/bulk-action', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, action, ...extra }),
      });
      const okCount = res.summary?.succeeded ?? 0;
      const failCount = res.summary?.failed ?? 0;
      const failDetails =
        failCount > 0
          ? ` (${failCount} skipped: ${res.failed.map((f) => `${f.name || f.id}: ${f.error}`).slice(0, 2).join('; ')})`
          : '';
      let summaryText = `Updated ${okCount} paper(s)`;
      if (action === 'publish') {
        summaryText = `Published ${okCount} paper(s)`;
      } else if (action === 'unpublish') {
        summaryText = `Unpublished ${okCount} paper(s) (moved to draft)`;
      } else if (action === 'archive') {
        summaryText = `Archived ${okCount} paper(s)`;
      } else if (action === 'update_durations') {
        const parts = Object.entries(extra.durations || {})
          .map(([m, mins]) => `${m.charAt(0).toUpperCase() + m.slice(1)}: ${mins}m`)
          .join(', ');
        summaryText = `Updated timings (${parts}) for ${okCount} paper(s)`;
      }
      setBulkNotice(`${summaryText}${failDetails}`);
      setSelectedIds([]);
      setBulkTimingsOpen(false);
      setBulkTimingsConfirmStep(false);
      setBulkConfirmAction(null);
      await loadLibrary();
    } catch (err) {
      setError(err.message || 'Bulk action failed');
    } finally {
      setBulkSaving(false);
    }
  };

  const handlePublish = async (id) => {
    setOpenMenuId(null);
    setError('');
    try {
      const res = await apiRequest(`/library/${id}/publish`, { method: 'POST' });
      setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, ...res.paper } : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUnpublish = async (id) => {
    setOpenMenuId(null);
    setError('');
    try {
      const res = await apiRequest(`/library/${id}/unpublish`, { method: 'POST' });
      setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, ...res.paper } : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleArchive = async (id) => {
    setOpenMenuId(null);
    setError('');
    try {
      const res = await apiRequest(`/library/${id}/archive`, { method: 'POST' });
      setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, ...res.paper } : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleViewDetails = async (id) => {
    setOpenMenuId(null);
    try {
      const res = await apiRequest(`/library/${id}/details`);
      setDetailsPaper(res.paper);
    } catch (err) {
      setError(err.message);
    }
  };

  const openTimingsModal = async (paper) => {
    setOpenMenuId(null);
    setError('');
    setTimingsPaper(paper);
    setTimingsConfirmStep(false);
    const mods = Object.keys(paper.validation?.modules || {});
    setEditDurationModules(mods);
    setEditDurations({});
    try {
      const res = await apiRequest(`/library/${paper.id}/details`);
      setEditDurations(res.durations || {});
      const detailMods = Object.keys(res.paper?.validation?.modules || {});
      if (detailMods.length > 0) setEditDurationModules(detailMods);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveTimings = async (e) => {
    e.preventDefault();
    if (!timingsPaper) return;
    if (!timingsConfirmStep) {
      setTimingsConfirmStep(true);
      return;
    }
    setSavingTimings(true);
    setError('');
    try {
      await apiRequest(`/library/${timingsPaper.id}/durations`, {
        method: 'PATCH',
        body: JSON.stringify({ durations: editDurations }),
      });
      setTimingsPaper(null);
      setTimingsConfirmStep(false);
      const parts = Object.entries(editDurations || {})
        .map(([m, mins]) => `${m.charAt(0).toUpperCase() + m.slice(1)}: ${mins}m`)
        .join(', ');
      setBulkNotice(`Updated timings (${parts}) for ${timingsPaper.name}.`);
      loadLibrary();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingTimings(false);
    }
  };

  const openPreviewModal = (paper) => {
    setOpenMenuId(null);
    setPreviewPaper(paper);
    setPreviewModule(null);
    setPreviewBundle(null);
    setPreviewError('');
  };

  const loadPreviewModule = async (mod) => {
    if (!previewPaper) return;
    setPreviewModule(mod);
    setPreviewLoading(true);
    setPreviewError('');
    try {
      const res = await apiRequest(`/library/${previewPaper.id}/bundle/${mod}`);
      const bundle = await buildModulePreviewBundle({
        testId: previewPaper.id,
        level: previewPaper.level,
        name: previewPaper.name,
        moduleId: mod,
        config: res.config,
        data: res.data,
        answers: res.answers,
      });
      setPreviewBundle(bundle);
    } catch (err) {
      setPreviewBundle(null);
      setPreviewError(err?.message || `No ${mod} section available for this test.`);
    } finally {
      setPreviewLoading(false);
    }
  };

  const openCorrectModal = async (paper) => {
    setOpenMenuId(null);
    setCorrectPaper(paper);
    setSelectedQuestion(null);
    const mods = Object.keys(paper.validation?.modules || {});
    const firstMod = mods[0] || 'reading';
    setCorrectModule(firstMod);
    await loadModuleForCorrection(paper.id, firstMod);
  };

  const loadModuleForCorrection = async (paperId, mod) => {
    setCorrectModule(mod);
    setSelectedQuestion(null);
    try {
      const res = await apiRequest(`/library/${paperId}/bundle/${mod}`);
      setModuleData(res.data || null);
      setModuleAnswers(res.answers || {});
    } catch {
      setModuleData(null);
      setModuleAnswers({});
    }
  };

  const handleSelectQuestion = (q, idx) => {
    const qId = String(q.id ?? idx + 1);
    setSelectedQuestion({ ...q, _id: qId });
    setEditPrompt(q.prompt || q.question || q.text || q.title || '');
    const ans = moduleAnswers[qId];
    setEditAnswer(typeof ans === 'object' ? JSON.stringify(ans) : String(ans ?? ''));
  };

  const handleSectionAction = async (action, sectionIndex, sectionData = null) => {
    if (!correctPaper) return;
    await apiRequest(`/library/${correctPaper.id}/sections/${correctModule}`, {
      method: 'PUT',
      body: JSON.stringify({ action, sectionIndex, sectionData }),
    });
    await loadModuleForCorrection(correctPaper.id, correctModule);
  };

  const handleSaveCorrection = async (e) => {
    e.preventDefault();
    if (!correctPaper || !selectedQuestion) return;
    setSavingCorrection(true);
    setError('');
    try {
      const qId = selectedQuestion._id;
      const updatedQuestion = { ...selectedQuestion };
      delete updatedQuestion._id;
      if ('prompt' in updatedQuestion) updatedQuestion.prompt = editPrompt;
      else if ('question' in updatedQuestion) updatedQuestion.question = editPrompt;
      else if ('text' in updatedQuestion) updatedQuestion.text = editPrompt;
      else updatedQuestion.prompt = editPrompt;

      let parsedAnswer = editAnswer;
      try {
        if (editAnswer.startsWith('{') || editAnswer.startsWith('[')) {
          parsedAnswer = JSON.parse(editAnswer);
        }
      } catch {
        // keep as string
      }

      await apiRequest(`/library/${correctPaper.id}/questions/${correctModule}/${qId}`, {
        method: 'PUT',
        body: JSON.stringify({
          updatedQuestion,
          updatedAnswer: correctModule !== 'writing' ? parsedAnswer : undefined,
        }),
      });
      setSelectedQuestion(null);
      await loadModuleForCorrection(correctPaper.id, correctModule);
      loadLibrary();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingCorrection(false);
    }
  };

  const handleFolderSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    setUploadFiles(files);
    if (files.length > 0 && files[0].webkitRelativePath) {
      const folderName = files[0].webkitRelativePath.split('/')[0];
      const cleanId = folderName.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
      setUploadForm((prev) => ({
        ...prev,
        id: cleanId,
        name: prev.name || folderName,
      }));
    }
    if (files.length > 0) {
      const extracted = await extractDurationsFromFiles(files);
      setUploadDurations(extracted.durations || {});
      setUploadModules(extracted.modules || []);
    } else {
      setUploadDurations({});
      setUploadModules([]);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (uploadFiles.length === 0) {
      setError('Please select a test folder to upload.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('id', uploadForm.id);
      formData.append('name', uploadForm.name);
      formData.append('level', uploadForm.level);
      if (uploadForm.categoryId) formData.append('categoryId', uploadForm.categoryId);
      if (uploadForm.replacesTestId) formData.append('replacesTestId', uploadForm.replacesTestId);
      if (Object.keys(uploadDurations).length > 0) {
        formData.append('durations', JSON.stringify(uploadDurations));
      }

      for (const file of uploadFiles) {
        const rel = (file.webkitRelativePath || file.name).replace(/\//g, '___');
        formData.append('files', file, rel);
      }

      await apiRequest('/admin/upload-test', {
        method: 'POST',
        body: formData,
      });
      setShowUpload(false);
      setUploadForm({ id: '', name: '', level: 'A1', categoryId: '', replacesTestId: '' });
      setUploadFiles([]);
      setUploadDurations({});
      setUploadModules([]);
      loadLibrary();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div className="portal-page-title-wrap">
          <div className="portal-page-icon">
            <BookOpen size={20} />
          </div>
          <div>
            <h1 className="portal-page-title">Test Library</h1>
            <p className="portal-page-sub">
              {counts.all} papers &bull; {counts.published} published &bull; {counts.draft} drafts &bull; {counts.archived} archived
            </p>
          </div>
        </div>
        <button type="button" className="portal-btn-primary" onClick={() => setShowUpload(true)}>
          <Upload size={15} />
          Upload package
        </button>
      </div>

      <div className="portal-tabs">
        {[
          { id: 'all', label: 'All', count: counts.all },
          { id: 'draft', label: 'Drafts', count: counts.draft },
          { id: 'published', label: 'Published', count: counts.published },
          { id: 'archived', label: 'Archived', count: counts.archived },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`portal-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span>{t.label}</span>
            <span className="portal-tab-count">{t.count}</span>
          </button>
        ))}
      </div>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search name or package ID"
      >
        <select className="portal-select" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
          <option value="">All levels</option>
          <option value="A1">A1</option>
          <option value="A2">A2</option>
          <option value="B1">B1</option>
        </select>
        <select className="portal-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.level} — {c.name}
            </option>
          ))}
        </select>
      </SearchToolbar>

      {error && <div className="auth-alert error">{error}</div>}
      {bulkNotice && <div className="portal-alert portal-alert-success" style={{ marginBottom: 12 }}>{bulkNotice}</div>}

      {selectedIds.length > 0 && (
        <div className="portal-bulk-bar">
          <div className="portal-bulk-bar-left">
            <span>{selectedIds.length} selected</span>
            {!allVisibleSelected && visibleIds.length > 0 && (
              <button
                type="button"
                className="portal-btn-outline"
                style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                onClick={() => setSelectedIds(Array.from(new Set([...selectedIds, ...visibleIds])))}
              >
                Select all ({visibleIds.length})
              </button>
            )}
            <button
              type="button"
              className="portal-btn-outline"
              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
              onClick={() => setSelectedIds([])}
            >
              Clear
            </button>
          </div>
          <div className="portal-bulk-bar-actions">
            <button
              type="button"
              className="portal-btn-primary"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              disabled={bulkSaving}
              onClick={() => setBulkConfirmAction('publish')}
            >
              <CheckCircle2 size={14} /> Publish
            </button>
            <button
              type="button"
              className="portal-btn-outline"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              disabled={bulkSaving}
              onClick={() => setBulkConfirmAction('unpublish')}
            >
              <RotateCcw size={14} /> Unpublish
            </button>
            <button
              type="button"
              className="portal-btn-outline"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              disabled={bulkSaving}
              onClick={() => {
                setBulkDurations({});
                setBulkTimingsConfirmStep(false);
                setBulkTimingsOpen(true);
              }}
            >
              <Clock size={14} /> Edit timings
            </button>
            <button
              type="button"
              className="portal-btn-outline"
              style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#b91c1c', borderColor: '#fecaca' }}
              disabled={bulkSaving}
              onClick={() => setBulkConfirmAction('archive')}
            >
              <Archive size={14} /> Archive
            </button>
          </div>
        </div>
      )}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th style={{ width: 54 }}>
                <BulkSelectHeader
                  allSelected={allVisibleSelected}
                  someSelected={someVisibleSelected}
                  onToggleAll={toggleSelectAll}
                  options={paperQuickSelectOptions}
                />
              </th>
              <th>Paper</th>
              <th>Category</th>
              <th>Status</th>
              <th>Checks</th>
              <th>Updated</th>
              <th style={{ width: 52 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7}>Loading test library...</td></tr>
            ) : filteredPapers.length === 0 ? (
              <tr><td colSpan={7}>No test papers found.</td></tr>
            ) : (
              filteredPapers.map((p) => {
                const passed = p.validation?.passed !== false;
                const statusLabel = p.status ? p.status.charAt(0).toUpperCase() + p.status.slice(1) : 'Draft';
                const updatedLabel = p.updated_at
                  ? new Date(p.updated_at).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                  : '-';
                return (
                  <tr key={p.id} className={selectedSet.has(p.id) ? 'row-selected' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        className="portal-bulk-checkbox"
                        checked={selectedSet.has(p.id)}
                        onChange={() => toggleSelectOne(p.id)}
                        aria-label={`Select ${p.name}`}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span className="portal-paper-icon">
                          <BookOpen size={16} />
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {p.level} &bull; {p.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{p.category_name || <span style={{ color: 'var(--text-muted)' }}>Uncategorized</span>}</td>
                    <td>
                      <span
                        className={`portal-badge ${p.status === 'published' ? 'green' : p.status === 'draft' ? 'amber' : 'gray'
                          }`}
                      >
                        <span className="portal-status-dot" />
                        {statusLabel}
                      </span>
                    </td>
                    <td>
                      <span className={`portal-badge ${passed ? 'green' : 'red'}`}>
                        {passed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {passed ? 'Passed' : 'Issues'}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                      {updatedLabel}
                    </td>
                    <td>
                      <div className="portal-menu-wrap">
                        <button
                          type="button"
                          className="portal-icon-btn"
                          aria-label="Paper actions"
                          onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)}
                        >
                          <MoreVertical size={16} />
                        </button>
                        {openMenuId === p.id && (
                          <div className="portal-menu-dropdown" style={{ minWidth: 190 }}>
                            <button type="button" className="portal-menu-item" onClick={() => openPreviewModal(p)}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <Eye size={14} /> Preview
                              </span>
                            </button>
                            <button type="button" className="portal-menu-item" onClick={() => handleViewDetails(p.id)}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <Info size={14} /> Details
                              </span>
                            </button>
                            <button type="button" className="portal-menu-item" onClick={() => openCorrectModal(p)}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <Pencil size={14} /> Correct a question
                              </span>
                            </button>
                            <button type="button" className="portal-menu-item" onClick={() => openTimingsModal(p)}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <Clock size={14} /> Edit timings
                              </span>
                            </button>
                            {p.status === 'published' ? (
                              <button type="button" className="portal-menu-item" onClick={() => handleUnpublish(p.id)}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                  <RotateCcw size={14} /> Unpublish
                                </span>
                              </button>
                            ) : (
                              <button type="button" className="portal-menu-item" onClick={() => handlePublish(p.id)}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                  <CheckCircle2 size={14} /> Publish
                                </span>
                              </button>
                            )}
                            {p.status !== 'archived' && (
                              <button type="button" className="portal-menu-item danger" onClick={() => handleArchive(p.id)}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                  <Archive size={14} /> Archive
                                </span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Upload Test Package Modal */}
      <Modal open={showUpload} onClose={() => setShowUpload(false)} title="Upload test package" maxWidth={540}>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 0 }}>
          Choose one package folder containing <code>config.json</code> and module folders (<code>listening/</code>, <code>reading/</code>, <code>writing/</code>). The folder name becomes the paper&apos;s permanent ID.
        </p>
        <form onSubmit={handleUploadSubmit}>
          <div className="auth-field">
            <label>Package folder</label>
            <input type="file" webkitdirectory="" multiple onChange={handleFolderSelect} />
            {uploadFiles.length > 0 && (
              <div style={{ fontSize: '0.8rem', color: '#047857', marginTop: 6 }}>
                {uploadFiles.length} files selected (ID: <strong>{uploadForm.id}</strong>)
              </div>
            )}
          </div>

          <div className="auth-field">
            <label>Paper name</label>
            <input
              className="auth-input"
              placeholder="e.g. Unit 14"
              required
              value={uploadForm.name}
              onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })}
            />
          </div>

          <div className="auth-grid-2">
            <div className="auth-field">
              <label>Level</label>
              <select
                className="auth-input"
                value={uploadForm.level}
                onChange={(e) => setUploadForm({ ...uploadForm, level: e.target.value })}
              >
                <option value="A1">A1</option>
                <option value="A2">A2</option>
                <option value="B1">B1</option>
              </select>
            </div>
            <div className="auth-field">
              <label>Category</label>
              <select
                className="auth-input"
                value={uploadForm.categoryId}
                onChange={(e) => setUploadForm({ ...uploadForm, categoryId: e.target.value })}
              >
                <option value="">Select category...</option>
                {categories
                  .filter((c) => c.level === uploadForm.level)
                  .map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
              </select>
            </div>
          </div>

          <div className="auth-field">
            <label>Corrects an archived paper (optional)</label>
            <select
              className="auth-input"
              value={uploadForm.replacesTestId}
              onChange={(e) => setUploadForm({ ...uploadForm, replacesTestId: e.target.value })}
            >
              <option value="">Not a correction</option>
              {papers
                .filter((p) => p.status === 'archived')
                .map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.id})</option>
                ))}
            </select>
          </div>

          <div className="auth-field">
            <ModuleDurationsEditor
              durations={uploadDurations}
              modules={uploadModules}
              onChange={setUploadDurations}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
            <button type="button" className="portal-btn-outline" onClick={() => setShowUpload(false)}>Cancel</button>
            <button type="submit" className="portal-btn-primary" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload as Draft'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Module Timings Modal */}
      <Modal
        open={Boolean(timingsPaper)}
        onClose={() => {
          if (!savingTimings) {
            setTimingsPaper(null);
            setTimingsConfirmStep(false);
          }
        }}
        title={`Edit timings — ${timingsPaper?.name || ''}`}
        maxWidth={520}
      >
        <form onSubmit={handleSaveTimings} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {!timingsConfirmStep ? (
            <>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Update the time limit (in minutes) for each test part. Changes are saved directly to <code>config.json</code> and each module&apos;s JSON file.
              </p>
              <ModuleDurationsEditor
                durations={editDurations}
                modules={editDurationModules}
                onChange={setEditDurations}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="portal-btn-outline"
                  onClick={() => setTimingsPaper(null)}
                  disabled={savingTimings}
                >
                  Cancel
                </button>
                <button type="submit" className="portal-btn-primary" disabled={savingTimings}>
                  Continue
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                  <CheckCircle2 size={18} color="var(--accent-blue)" />
                  Are you sure you want to save these changes?
                </div>
                <p style={{ margin: '0 0 12px 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Review the updated timings below for <strong>{timingsPaper?.name}</strong>:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Object.entries(editDurations).map(([mod, mins]) => (
                    <div key={mod} className="manage-modal-diff-row">
                      <span style={{ fontWeight: 600, textTransform: 'capitalize', color: 'var(--text-primary)' }}>{mod}</span>
                      <strong style={{ color: 'var(--accent-blue)' }}>{mins} minutes</strong>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="portal-btn-outline"
                  onClick={() => setTimingsConfirmStep(false)}
                  disabled={savingTimings}
                >
                  Back
                </button>
                <button type="submit" className="portal-btn-primary" disabled={savingTimings}>
                  {savingTimings ? 'Saving...' : 'Yes, Save Timings'}
                </button>
              </div>
            </>
          )}
        </form>
      </Modal>

      {/* Bulk Edit Timings Modal */}
      <Modal
        open={bulkTimingsOpen}
        onClose={() => {
          if (!bulkSaving) {
            setBulkTimingsOpen(false);
            setBulkTimingsConfirmStep(false);
          }
        }}
        title={`Edit timings — ${selectedIds.length} paper(s)`}
        maxWidth={520}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!bulkTimingsConfirmStep) {
              setBulkTimingsConfirmStep(true);
              return;
            }
            runBulkAction('update_durations', { durations: bulkDurations });
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          {!bulkTimingsConfirmStep ? (
            <>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Enter minutes for any part you want to update across all {selectedIds.length} selected papers. Blank fields are left unchanged.
              </p>
              <ModuleDurationsEditor
                durations={bulkDurations}
                onChange={setBulkDurations}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="portal-btn-outline"
                  disabled={bulkSaving}
                  onClick={() => setBulkTimingsOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="portal-btn-primary"
                  disabled={bulkSaving || Object.keys(bulkDurations).length === 0}
                >
                  Continue
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                  <CheckCircle2 size={18} color="var(--accent-blue)" />
                  Are you sure you want to save these changes?
                </div>
                <p style={{ margin: '0 0 12px 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Apply these part timings to <strong>{selectedIds.length} selected paper(s)</strong>:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Object.entries(bulkDurations).map(([mod, mins]) => (
                    <div key={mod} className="manage-modal-diff-row">
                      <span style={{ fontWeight: 600, textTransform: 'capitalize', color: 'var(--text-primary)' }}>{mod}</span>
                      <strong style={{ color: 'var(--accent-blue)' }}>{mins} minutes</strong>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="portal-btn-outline"
                  disabled={bulkSaving}
                  onClick={() => setBulkTimingsConfirmStep(false)}
                >
                  Back
                </button>
                <button type="submit" className="portal-btn-primary" disabled={bulkSaving}>
                  {bulkSaving ? 'Updating...' : 'Yes, Apply Changes'}
                </button>
              </div>
            </>
          )}
        </form>
      </Modal>

      {/* Bulk Publish / Unpublish / Archive Confirmation Modal */}
      <Modal
        open={Boolean(bulkConfirmAction)}
        onClose={() => !bulkSaving && setBulkConfirmAction(null)}
        title="Confirm Test Library Update"
        maxWidth={480}
      >
        {bulkConfirmAction && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                <CheckCircle2 size={18} color={bulkConfirmAction === 'archive' ? '#b91c1c' : 'var(--accent-blue)'} />
                Are you sure you want to apply these changes?
              </div>
              <p style={{ margin: '0 0 12px 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Review the bulk update for <strong>{selectedIds.length} selected test paper(s)</strong>:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="manage-modal-diff-row">
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Action</span>
                  <strong style={{ color: bulkConfirmAction === 'archive' ? '#b91c1c' : 'var(--accent-blue)' }}>
                    {bulkConfirmAction === 'publish' && 'Publish Selected Papers'}
                    {bulkConfirmAction === 'unpublish' && 'Unpublish (Move to Draft)'}
                    {bulkConfirmAction === 'archive' && 'Archive Selected Papers'}
                  </strong>
                </div>
                <div className="manage-modal-diff-row">
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Selected Papers</span>
                  <span>{selectedIds.length} paper(s)</span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="portal-btn-outline"
                disabled={bulkSaving}
                onClick={() => setBulkConfirmAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="portal-btn-primary"
                style={bulkConfirmAction === 'archive' ? { background: '#b91c1c' } : undefined}
                disabled={bulkSaving}
                onClick={() => runBulkAction(bulkConfirmAction)}
              >
                {bulkSaving ? 'Applying...' : 'Yes, Apply Changes'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Details Modal (no hash shown) */}
      <Modal open={Boolean(detailsPaper)} onClose={() => setDetailsPaper(null)} title={detailsPaper?.name || 'Paper Details'} maxWidth={540}>
        {detailsPaper && (
          <div style={{ fontSize: '0.875rem', lineHeight: 1.8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '6px 12px' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>CATEGORY</span>
              <span>{detailsPaper.level} &bull; {detailsPaper.category_name || 'Uncategorized'} &bull; {detailsPaper.status}</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>PACKAGE ID</span>
              <span>{detailsPaper.id}</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>QUESTIONS</span>
              <span>
                {Object.entries(detailsPaper.validation?.modules || {})
                  .map(([m, info]) => `${m}: ${info.count}`)
                  .join(' · ') || 'None'}
              </span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>CHECKS</span>
              <span>
                <span className={`portal-badge ${detailsPaper.validation?.passed !== false ? 'green' : 'red'}`}>
                  {detailsPaper.validation?.passed !== false ? 'Passed every check' : 'Has validation issues'}
                </span>
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" className="portal-btn-outline" onClick={() => setDetailsPaper(null)}>Close</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Preview Module Picker Modal */}
      <Modal
        open={Boolean(previewPaper) && !previewBundle}
        onClose={() => {
          setPreviewPaper(null);
          setPreviewModule(null);
          setPreviewBundle(null);
          setPreviewError('');
        }}
        title={`Preview · ${previewPaper?.name || ''}`}
        maxWidth={640}
      >
        {previewPaper && (() => {
          const availableSections = PREVIEW_SECTIONS.filter(({ id }) =>
            Boolean(previewPaper.validation?.modules?.[id])
          );
          return (
            <div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 0 }}>
                Choose a section to preview in full-window student mode.
              </p>
              {previewError && (
                <div className="auth-error" style={{ marginBottom: 12 }}>{previewError}</div>
              )}
              {availableSections.length === 0 ? (
                <div style={{ padding: '18px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  No modules found in this test package.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 16 }}>
                  {availableSections.map(({ id, label, Icon }) => {
                    const modInfo = previewPaper.validation?.modules?.[id];
                    const isLoadingThis = previewLoading && previewModule === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={previewLoading}
                        onClick={() => loadPreviewModule(id)}
                        style={{
                          padding: '14px 12px',
                          borderRadius: 10,
                          border: previewModule === id && previewError ? '1px solid #991b1b' : '1px solid var(--border-color)',
                          background: 'var(--bg-surface)',
                          textAlign: 'left',
                          cursor: previewLoading ? 'wait' : 'pointer',
                          opacity: previewLoading && !isLoadingThis ? 0.65 : 1,
                        }}
                      >
                        <Icon size={16} color="var(--accent-blue)" style={{ marginBottom: 6 }} />
                        <div style={{ fontWeight: 600 }}>{label}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {isLoadingThis
                            ? 'Loading...'
                            : `${modInfo.count} items`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="portal-btn-outline" onClick={() => setPreviewPaper(null)}>Close</button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Full-Window Interactive Student-Style Preview (no fullscreen lock or warnings) */}
      {previewPaper && previewBundle && (
        <div
          data-modal-open="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'var(--bg-app, #f8fafc)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {previewModule === 'writing' ? (
            <WritingExam
              test={{
                ...previewBundle.writing,
                id: `preview::${previewBundle.writing.id}`,
              }}
              testBundle={previewBundle}
              profile={{ studentName: 'Admin Preview' }}
              isExamMode={false}
              isPreview={true}
              onComplete={() => {
                setPreviewBundle(null);
                setPreviewModule(null);
              }}
              onBack={() => {
                setPreviewBundle(null);
                setPreviewModule(null);
              }}
            />
          ) : (
            <ObjectiveExam
              test={{
                ...previewBundle[previewModule],
                id: `preview::${previewBundle[previewModule].id}`,
              }}
              testBundle={previewBundle}
              profile={{ studentName: 'Admin Preview' }}
              isExamMode={false}
              isPreview={true}
              onComplete={() => {
                setPreviewBundle(null);
                setPreviewModule(null);
              }}
              onBack={() => {
                setPreviewBundle(null);
                setPreviewModule(null);
              }}
            />
          )}
        </div>
      )}

      {/* Correct a Question / Section Editor Modal */}
      <Modal
        open={Boolean(correctPaper)}
        onClose={() => setCorrectPaper(null)}
        title={`Edit Sections & Questions · ${correctPaper?.name || ''}`}
        maxWidth={760}
      >
        {correctPaper && (
          <div>
            <div className="auth-field">
              <label>Module</label>
              <select
                className="auth-input"
                value={correctModule}
                onChange={(e) => loadModuleForCorrection(correctPaper.id, e.target.value)}
              >
                {Object.keys(correctPaper.validation?.modules || {}).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {selectedQuestion ? (
              <form onSubmit={handleSaveCorrection} style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <strong>Editing Question {selectedQuestion._id}</strong>
                  <button type="button" className="portal-btn-outline" onClick={() => setSelectedQuestion(null)}>
                    Back to List
                  </button>
                </div>
                <div className="auth-field">
                  <label>Question / Prompt Text</label>
                  <textarea className="auth-input" rows={3} value={editPrompt} onChange={(e) => setEditPrompt(e.target.value)} />
                </div>
                {Array.isArray(selectedQuestion.options) && (
                  <div className="auth-field">
                    <label>Options</label>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', background: 'var(--bg-subtle)', padding: 10, borderRadius: 8 }}>
                      {selectedQuestion.options.map((opt, i) => (
                        <div key={i}>• {typeof opt === 'object' ? JSON.stringify(opt) : opt}</div>
                      ))}
                    </div>
                  </div>
                )}
                {correctModule !== 'writing' && (
                  <div className="auth-field">
                    <label>Answer Key</label>
                    <input className="auth-input" value={editAnswer} onChange={(e) => setEditAnswer(e.target.value)} />
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button type="button" className="portal-btn-outline" onClick={() => setSelectedQuestion(null)}>Cancel</button>
                  <button type="submit" className="portal-btn-primary" disabled={savingCorrection}>
                    {savingCorrection ? 'Saving...' : 'Save to JSON'}
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ maxHeight: 380, overflowY: 'auto' }}>
                {(moduleData?.sections || [{ title: 'Questions', questions: Array.isArray(moduleData) ? moduleData : moduleData?.questions || moduleData?.tasks || [] }]).map(
                  (sec, sIdx) => (
                    <div key={sIdx} style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 14, marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong>{sec.title || `Section ${sIdx + 1}`}</strong>
                          {Array.isArray(moduleData?.sections) && (
                            <select
                              className="portal-select"
                              style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                              value={sec.type || 'mcq'}
                              onChange={(e) => handleSectionAction('update', sIdx, { type: e.target.value })}
                            >
                              <option value="mcq">Multiple Choice (MCQ)</option>
                              <option value="text_input">Text Input</option>
                              <option value="gap_fill">Gap Fill</option>
                              <option value="matching">Matching</option>
                              <option value="ordering">Ordering</option>
                              <option value="note_completion">Note Completion</option>
                              <option value="notice_choice">Notice Choice</option>
                              <option value="source_choice">Source Choice</option>
                              <option value="word_search">Word Search</option>
                            </select>
                          )}
                        </div>
                        {Array.isArray(moduleData?.sections) && (
                          <button
                            type="button"
                            className="portal-btn-outline"
                            style={{ color: '#dc2626', padding: '4px 10px', fontSize: '0.78rem' }}
                            onClick={() => handleSectionAction('remove', sIdx)}
                          >
                            Remove Section
                          </button>
                        )}
                      </div>
                      {(sec.questions || sec.items || []).map((q, qIdx) => (
                        <div
                          key={qIdx}
                          onClick={() => handleSelectQuestion(q, qIdx)}
                          style={{
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid var(--border-color)',
                            marginBottom: 6,
                            cursor: 'pointer',
                            background: 'var(--bg-subtle)',
                            fontSize: '0.84rem',
                          }}
                        >
                          <div>
                            <strong>Q{q.id ?? qIdx + 1}:</strong> {q.prompt || q.question || q.text || q.title || '(Item)'}
                          </div>
                          {Array.isArray(q.options) && (
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>
                              Options: {q.options.map((o) => (typeof o === 'object' ? o.label || o.text : o)).join(' | ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

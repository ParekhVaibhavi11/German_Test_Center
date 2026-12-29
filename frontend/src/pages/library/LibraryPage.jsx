import * as libraryApi from './api/libraryApi.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  Languages,
  PenLine,
  RotateCcw,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import SharedModal from '../../components/common/Modal.jsx';
import { DirectorySearch, DirectoryTabs, Pagination } from '../../components/DirectoryUI.jsx';
import LibraryPapersTable from './components/PapersTable.jsx';
import LibraryDetailsDialog from './components/PaperDetails.jsx';
import { useLibraryList } from './hooks/useLibraryList.js';
import './LibraryPage.css';
import ModuleDurationsEditor, {
  extractDurationsFromFiles,
} from './components/ModuleDurationsEditor.jsx';
import { ObjectiveExam } from '../exam/components/runner/ExamRunner.jsx';
import { WritingExam } from '../exam/components/writing/WritingExam.jsx';
import { buildModulePreviewBundle } from '../../services/loadTest.js';

const PREVIEW_SECTIONS = [
  { id: 'reading', label: 'Reading', Icon: BookOpen },
  { id: 'listening', label: 'Listening', Icon: Headphones },
  { id: 'writing', label: 'Writing', Icon: PenLine },
  { id: 'grammar', label: 'Grammar', Icon: Languages },
];

function Modal(props) {
  return <SharedModal {...props} portal />;
}

export default function TestLibraryView({ canDelete = false }) {
  const {
    papers,
    setPapers,
    counts,
    pagination,
    tab,
    setTab,
    search,
    setSearch,
    levelFilter,
    setLevelFilter,
    categoryFilter,
    setCategoryFilter,
    setPage,
    pageSize,
    setPageSize,
    loading,
    error: listError,
    clearAllFilters,
    reload,
  } = useLibraryList();
  const [actionBusy, setActionBusy] = useState(false);
  const actionPending = useRef(false);
  const libraryRef = useRef(null);
  const [categories, setCategories] = useState([]);
  const [actionError, setActionError] = useState('');
  const error = actionError || listError;
  const setError = setActionError;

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

  // Edit test (metadata + timings) modal
  const [timingsPaper, setTimingsPaper] = useState(null);
  const [editMeta, setEditMeta] = useState({ name: '', level: 'A1', categoryId: '' });
  const [editDurations, setEditDurations] = useState({});
  const [editDurationModules, setEditDurationModules] = useState([]);
  const [timingsConfirmStep, setTimingsConfirmStep] = useState(false);
  const [savingTimings, setSavingTimings] = useState(false);

  // Bulk selection & actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkTimingsOpen, setBulkTimingsOpen] = useState(false);
  const [bulkTimingsConfirmStep, setBulkTimingsConfirmStep] = useState(false);
  const [bulkDurations, setBulkDurations] = useState({});
  const [bulkConfirmAction, setBulkConfirmAction] = useState(null); // 'publish' | 'unpublish' | 'archive' | 'unarchive' | 'delete'
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingPaper, setDeletingPaper] = useState(false);
  const [deleteError, setDeleteError] = useState('');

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

  const visiblePapers = useMemo(
    () => papers.filter((p) => p.level !== 'B1'),
    [papers]
  );

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.level !== 'B1'),
    [categories]
  );

  const availableLevels = useMemo(() => {
    const set = new Set();
    for (const c of visibleCategories) if (c.level) set.add(c.level);
    for (const p of visiblePapers) if (p.level) set.add(p.level);
    return Array.from(set).sort();
  }, [visibleCategories, visiblePapers]);

  const loadCategories = async () => {
    try {
      const catData = await libraryApi.fetchLibraryCategories();
      setCategories(catData.categories || []);
    } catch {
      // handled by library list if offline
    }
  };

  const loadLibrary = async () => {
    reload();
    loadCategories();
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const paged = useMemo(() => {
    const total = Number(pagination.total || 0);
    const page = Number(pagination.page || 1);
    const limit = Number(pagination.limit || pageSize);
    const from = total ? (page - 1) * limit + 1 : 0;
    const to = total ? from + visiblePapers.length - 1 : 0;
    return {
      rows: visiblePapers,
      page,
      pages: Number(pagination.totalPages || 1),
      total,
      from,
      to,
    };
  }, [visiblePapers, pagination, pageSize]);

  useEffect(() => {
    libraryRef.current?.closest('.portal-main')?.scrollTo({ top: 0 });
  }, [paged.page, tab, levelFilter, categoryFilter, search]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visibleIds = useMemo(() => paged.rows.map((p) => p.id), [paged.rows]);
  const outsidePageCount = selectedIds.filter((id) => !visibleIds.includes(id)).length;
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));
  const someVisibleSelected = visibleIds.some((id) => selectedSet.has(id)) && !allVisibleSelected;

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
    {
      id: 'all',
      label: 'All on this page',
      onSelect: () => setSelectedIds((previous) => [...new Set([...previous, ...visibleIds])]),
    },
    {
      id: 'none',
      label: 'None on this page',
      onSelect: () =>
        setSelectedIds((previous) => previous.filter((id) => !visibleIds.includes(id))),
    },
    {
      id: 'published',
      label: 'Published',
      onSelect: () =>
        setSelectedIds((previous) => [
          ...new Set([
            ...previous,
            ...paged.rows.filter((p) => p.status === 'published').map((p) => p.id),
          ]),
        ]),
    },
    {
      id: 'draft',
      label: 'Drafts',
      onSelect: () =>
        setSelectedIds((previous) => [
          ...new Set([
            ...previous,
            ...paged.rows.filter((p) => p.status === 'draft').map((p) => p.id),
          ]),
        ]),
    },
    {
      id: 'archived',
      label: 'Archived',
      onSelect: () =>
        setSelectedIds((previous) => [
          ...new Set([
            ...previous,
            ...paged.rows.filter((p) => p.status === 'archived').map((p) => p.id),
          ]),
        ]),
    },
  ];

  const runBulkAction = async (action, extra = {}) => {
    if (selectedIds.length === 0) return;
    setBulkSaving(true);
    setError('');
    try {
      const res = await libraryApi.bulkLibraryAction({ ids: selectedIds, action, ...extra });
      const okCount = res.summary?.succeeded ?? 0;
      const failCount = res.summary?.failed ?? 0;
      let summaryText = `Updated ${okCount} paper(s)`;
      if (action === 'publish') {
        summaryText =
          okCount === 0
            ? 'No papers were published'
            : `Published ${okCount} paper(s)`;
      } else if (action === 'unpublish') {
        summaryText =
          okCount === 0
            ? 'No papers were unpublished'
            : `Unpublished ${okCount} paper(s) (moved to draft)`;
      } else if (action === 'unarchive') {
        summaryText =
          okCount === 0
            ? 'No papers were unarchived'
            : `Unarchived ${okCount} paper(s) (moved to draft)`;
      } else if (action === 'archive') {
        summaryText =
          okCount === 0
            ? 'No papers were archived'
            : `Archived ${okCount} paper(s)`;
      } else if (action === 'delete') {
        summaryText =
          okCount === 0
            ? 'No papers were deleted'
            : `Permanently deleted ${okCount} paper(s)`;
      } else if (action === 'update_durations') {
        const parts = Object.entries(extra.durations || {})
          .map(([m, mins]) => `${m.charAt(0).toUpperCase() + m.slice(1)}: ${mins}m`)
          .join(', ');
        summaryText =
          okCount === 0
            ? 'No timings were updated'
            : `Updated timings (${parts}) for ${okCount} paper(s)`;
      }
      setBulkResult({
        action,
        okCount,
        failCount,
        summaryText,
        failed: Array.isArray(res.failed) ? res.failed : [],
      });
      setSelectedIds([]);
      setBulkTimingsOpen(false);
      setBulkTimingsConfirmStep(false);
      setBulkConfirmAction(null);
      await loadLibrary();
    } catch (err) {
      setBulkResult({
        action,
        okCount: 0,
        failCount: selectedIds.length,
        summaryText: 'Bulk update failed',
        failed: [{ id: 'request', name: 'Request error', error: err.message || 'Bulk action failed' }],
      });
      setBulkTimingsOpen(false);
      setBulkTimingsConfirmStep(false);
      setBulkConfirmAction(null);
    } finally {
      setBulkSaving(false);
    }
  };

  const handlePublish = async (id) => {
    setError('');
    try {
      const res = await libraryApi.publishPaper(id);
      setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, ...res.paper } : p)));
      await loadLibrary();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUnpublish = async (id) => {
    setError('');
    try {
      const res = await libraryApi.unpublishPaper(id);
      setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, ...res.paper } : p)));
      await loadLibrary();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUnarchive = async (id) => {
    setError('');
    try {
      const res = await libraryApi.unarchivePaper(id);
      setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, ...res.paper } : p)));
      await loadLibrary();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleArchive = async (id) => {
    setError('');
    try {
      const res = await libraryApi.archivePaper(id);
      setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, ...res.paper } : p)));
      await loadLibrary();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingPaper(true);
    setDeleteError('');
    try {
      await libraryApi.deletePaper(deleteTarget.id);
      const deletedId = deleteTarget.id;
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((id) => id !== deletedId));
      await loadLibrary();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete test paper');
    } finally {
      setDeletingPaper(false);
    }
  };

  const handleViewDetails = (id) =>
    setDetailsPaper(papers.find((paper) => paper.id === id) || { id });

  const openTimingsModal = async (paper) => {
    setError('');
    setTimingsPaper(paper);
    setTimingsConfirmStep(false);
    setEditMeta({
      name: paper.name || '',
      level: paper.level || 'A1',
      categoryId: paper.category_id ? String(paper.category_id) : '',
    });
    const mods = Object.keys(paper.validation?.modules || {});
    setEditDurationModules(mods);
    setEditDurations({});
    try {
      const res = await libraryApi.fetchPaperDetails(paper.id);
      setEditDurations(res.durations || {});
      const detailMods = Object.keys(res.paper?.validation?.modules || {});
      if (detailMods.length > 0) setEditDurationModules(detailMods);
      if (res.paper) {
        setEditMeta({
          name: res.paper.name || paper.name || '',
          level: res.paper.level || paper.level || 'A1',
          categoryId: res.paper.category_id ? String(res.paper.category_id) : '',
        });
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveTimings = async (e) => {
    e.preventDefault();
    if (!timingsPaper) return;
    if (!editMeta.name.trim()) {
      setError('Test name is required.');
      return;
    }
    if (!timingsConfirmStep) {
      setTimingsConfirmStep(true);
      return;
    }
    setSavingTimings(true);
    setError('');
    try {
      await libraryApi.updatePaper(timingsPaper.id, {
        name: editMeta.name.trim(),
        level: editMeta.level,
        category_id: editMeta.categoryId ? Number(editMeta.categoryId) : null,
      });
      if (Object.keys(editDurations || {}).length > 0) {
        await libraryApi.updatePaperDurations(timingsPaper.id, editDurations);
      }
      setTimingsPaper(null);
      setTimingsConfirmStep(false);
      loadLibrary();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingTimings(false);
    }
  };

  const openPreviewModal = (paper) => {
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
      const res = await libraryApi.fetchPaperModuleBundle(previewPaper.id, mod);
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
      const res = await libraryApi.fetchPaperModuleBundle(paperId, mod);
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
    await libraryApi.updateSectionMeta(correctPaper.id, correctModule, { action, sectionIndex, sectionData });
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

      await libraryApi.updateQuestionCorrection(correctPaper.id, correctModule, qId, {
        updatedQuestion,
        updatedAnswer: correctModule !== 'writing' ? parsedAnswer : undefined,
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
      const cleanId = folderName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-');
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

      await libraryApi.uploadTestPackage(formData);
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

  const handleRowAction = async (action, paper) => {
    if (actionPending.current) return;
    actionPending.current = true;
    setActionBusy(true);
    try {
      const handlers = {
        preview: () => openPreviewModal(paper),
        details: () => handleViewDetails(paper.id),
        corrections: () => openCorrectModal(paper),
        timings: () => openTimingsModal(paper),
        publish: () => handlePublish(paper.id),
        unpublish: () => handleUnpublish(paper.id),
        unarchive: () => handleUnarchive(paper.id),
        archive: () => handleArchive(paper.id),
        delete: () => {
          setDeleteError('');
          setDeleteTarget(paper);
        },
      };
      await handlers[action]?.();
    } finally {
      actionPending.current = false;
      setActionBusy(false);
    }
  };

  return (
    <section className="ud library-page" ref={libraryRef}>
      <header className="ud-head">
        <div className="ud-head-text">
          <h2 className="ud-title">Test library</h2>
          <p className="ud-sub">
            {counts.all} papers · {counts.published} published · {counts.draft} drafts ·{' '}
            {counts.archived} archived
          </p>
        </div>
        <button type="button" className="ud-create" onClick={() => setShowUpload(true)}>
          <Upload size={16} />
          Upload package
        </button>
      </header>
      <DirectoryTabs
        tabs={[
          { key: 'all', label: 'All', count: counts.all },
          { key: 'draft', label: 'Drafts', count: counts.draft },
          { key: 'published', label: 'Published', count: counts.published },
          { key: 'archived', label: 'Archived', count: counts.archived },
        ]}
        current={tab}
        onPick={setTab}
      />
      <div className="ud-filters">
        <DirectorySearch
          value={search}
          onChange={setSearch}
          placeholder="Search name or package ID"
        />
        <label className="ud-filter-label">
          Level
          <select
            className="ud-select"
            value={levelFilter}
            onChange={(event) => setLevelFilter(event.target.value)}
          >
            <option value="">All levels</option>
            {availableLevels.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </label>
        <label className="ud-filter-label">
          Category
          <select
            className="ud-select"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="">All categories</option>
            {visibleCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.level} — {category.name}
              </option>
            ))}
          </select>
        </label>
        {(search || levelFilter || categoryFilter) && (
          <button type="button" className="ud-clear" onClick={clearAllFilters}>
            Clear all filters
          </button>
        )}
      </div>
      {error && (
        <div className="ud-error" role="alert">
          {error}{' '}
          <button
            type="button"
            className="secondary-button"
            onClick={loadLibrary}
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="portal-bulk-bar">
          <div className="portal-bulk-bar-left">
            <span>
              {selectedIds.length} selected
              {outsidePageCount > 0 ? ` · ${outsidePageCount} outside this page` : ''}
            </span>
            {!allVisibleSelected && visibleIds.length > 0 && (
              <button
                type="button"
                className="portal-btn-outline"
                style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                onClick={() => setSelectedIds(Array.from(new Set([...selectedIds, ...visibleIds])))}
              >
                Select page ({visibleIds.length})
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
              style={{
                padding: '6px 12px',
                fontSize: '0.8rem',
                color: '#b91c1c',
                borderColor: '#fecaca',
              }}
              disabled={bulkSaving}
              onClick={() => setBulkConfirmAction('archive')}
            >
              <Archive size={14} /> Archive
            </button>
            {canDelete && (
              <button
                type="button"
                className="portal-btn-outline"
                style={{
                  padding: '6px 12px',
                  fontSize: '0.8rem',
                  color: '#b91c1c',
                  borderColor: '#fecaca',
                }}
                disabled={bulkSaving}
                onClick={() => setBulkConfirmAction('delete')}
              >
                <Trash2 size={14} /> Delete permanently
              </button>
            )}
          </div>
        </div>
      )}

      <LibraryPapersTable
        rows={paged.rows}
        loading={loading}
        error={error}
        filtered={Boolean(search || tab !== 'all' || levelFilter || categoryFilter)}
        selectedSet={selectedSet}
        allSelected={allVisibleSelected}
        someSelected={someVisibleSelected}
        onToggleAll={toggleSelectAll}
        quickSelect={paperQuickSelectOptions}
        onSelect={toggleSelectOne}
        busy={actionBusy || bulkSaving}
        canDelete={canDelete}
        onAction={handleRowAction}
      />
      <Pagination
        {...paged}
        pageSize={pageSize}
        noun="papers"
        loading={loading}
        onPage={setPage}
        onPageSize={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      {/* Upload Test Package Modal */}
      <Modal
        open={showUpload}
        onClose={() => setShowUpload(false)}
        title="Upload test package"
        maxWidth={540}
      >
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 0 }}>
          Choose one package folder containing <code>config.json</code> and module folders (
          <code>listening/</code>, <code>reading/</code>, <code>writing/</code>). The folder name
          becomes the paper&apos;s permanent ID.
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
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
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
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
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
            <button
              type="button"
              className="portal-btn-outline"
              onClick={() => setShowUpload(false)}
            >
              Cancel
            </button>
            <button type="submit" className="portal-btn-primary" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload as Draft'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Test (Metadata + Timings) Modal */}
      <Modal
        open={Boolean(timingsPaper)}
        onClose={() => {
          if (!savingTimings) {
            setTimingsPaper(null);
            setTimingsConfirmStep(false);
          }
        }}
        title={`Edit test — ${timingsPaper?.name || ''}`}
        maxWidth={560}
      >
        <form
          onSubmit={handleSaveTimings}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          {!timingsConfirmStep ? (
            <>
              <div className="manage-modal-section">
                <div className="manage-modal-section-title">Paper Metadata</div>
                <div className="manage-modal-grid">
                  <div className="auth-field manage-modal-full">
                    <label>Test Name *</label>
                    <input
                      className="portal-input"
                      style={{ width: '100%' }}
                      required
                      value={editMeta.name}
                      onChange={(e) => setEditMeta((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. a1-full-test-1"
                    />
                  </div>
                  <div className="auth-field">
                    <label>Level *</label>
                    <select
                      className="portal-select"
                      style={{ width: '100%' }}
                      value={editMeta.level}
                      onChange={(e) => setEditMeta((p) => ({ ...p, level: e.target.value }))}
                    >
                      <option value="A1">A1</option>
                      <option value="A2">A2</option>
                      <option value="B1">B1</option>
                    </select>
                  </div>
                  <div className="auth-field">
                    <label>Category</label>
                    <select
                      className="portal-select"
                      style={{ width: '100%' }}
                      value={editMeta.categoryId}
                      onChange={(e) => setEditMeta((p) => ({ ...p, categoryId: e.target.value }))}
                    >
                      <option value="">Uncategorized</option>
                      {categories
                        .filter((c) => !editMeta.level || c.level === editMeta.level)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.level})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
                <div className="manage-modal-section-title">Module Timings (minutes)</div>
                <ModuleDurationsEditor
                  durations={editDurations}
                  modules={editDurationModules}
                  onChange={setEditDurations}
                />
              </div>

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
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: 'var(--text-primary)',
                    marginBottom: 6,
                  }}
                >
                  <CheckCircle2 size={18} color="var(--accent-blue)" />
                  Are you sure you want to save these changes?
                </div>
                <p
                  style={{
                    margin: '0 0 12px 0',
                    fontSize: '0.84rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Review the updated details below for <strong>{editMeta.name}</strong>:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="manage-modal-diff-row">
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Name</span>
                    <strong style={{ color: 'var(--accent-blue)' }}>{editMeta.name}</strong>
                  </div>
                  <div className="manage-modal-diff-row">
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Level</span>
                    <strong style={{ color: 'var(--accent-blue)' }}>{editMeta.level}</strong>
                  </div>
                  {Object.entries(editDurations).map(([mod, mins]) => (
                    <div key={mod} className="manage-modal-diff-row">
                      <span
                        style={{
                          fontWeight: 600,
                          textTransform: 'capitalize',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {mod}
                      </span>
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
                  {savingTimings ? 'Saving...' : 'Yes, Save Changes'}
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
                Enter minutes for any part you want to update across all {selectedIds.length}{' '}
                selected papers. Blank fields are left unchanged.
              </p>
              <ModuleDurationsEditor durations={bulkDurations} onChange={setBulkDurations} />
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
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: 'var(--text-primary)',
                    marginBottom: 6,
                  }}
                >
                  <CheckCircle2 size={18} color="var(--accent-blue)" />
                  Are you sure you want to save these changes?
                </div>
                <p
                  style={{
                    margin: '0 0 12px 0',
                    fontSize: '0.84rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Apply these part timings to{' '}
                  <strong>{selectedIds.length} selected paper(s)</strong>:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Object.entries(bulkDurations).map(([mod, mins]) => (
                    <div key={mod} className="manage-modal-diff-row">
                      <span
                        style={{
                          fontWeight: 600,
                          textTransform: 'capitalize',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {mod}
                      </span>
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

      {/* Bulk Publish / Unpublish / Archive / Delete Confirmation Modal */}
      <Modal
        open={Boolean(bulkConfirmAction)}
        onClose={() => !bulkSaving && setBulkConfirmAction(null)}
        title="Confirm Test Library Update"
        maxWidth={480}
      >
        {bulkConfirmAction && (() => {
          const isDanger = bulkConfirmAction === 'archive' || bulkConfirmAction === 'delete';
          const IconComponent = bulkConfirmAction === 'delete' ? Trash2 : CheckCircle2;
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: 'var(--text-primary)',
                    marginBottom: 6,
                  }}
                >
                  <IconComponent
                    size={18}
                    color={isDanger ? '#b91c1c' : 'var(--accent-blue)'}
                  />
                  {bulkConfirmAction === 'delete'
                    ? 'Permanently delete selected papers?'
                    : 'Are you sure you want to apply these changes?'}
                </div>
                <p
                  style={{
                    margin: '0 0 12px 0',
                    fontSize: '0.84rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {bulkConfirmAction === 'delete'
                    ? 'Only unpublished (draft) or archived papers without exam history will be deleted. Published papers and papers with exam sessions or attempts will be skipped.'
                    : `Review the bulk update for ${selectedIds.length} selected test paper(s):`}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="manage-modal-diff-row">
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Action</span>
                    <strong
                      style={{
                        color: isDanger ? '#b91c1c' : 'var(--accent-blue)',
                      }}
                    >
                      {bulkConfirmAction === 'publish' && 'Publish Selected Papers'}
                      {bulkConfirmAction === 'unpublish' && 'Unpublish (Move to Draft)'}
                      {bulkConfirmAction === 'unarchive' && 'Unarchive (Move to Draft)'}
                      {bulkConfirmAction === 'archive' && 'Archive Selected Papers'}
                      {bulkConfirmAction === 'delete' && 'Delete Permanently'}
                    </strong>
                  </div>
                  <div className="manage-modal-diff-row">
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      Selected Papers
                    </span>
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
                  style={isDanger ? { background: '#b91c1c' } : undefined}
                  disabled={bulkSaving}
                  onClick={() => runBulkAction(bulkConfirmAction)}
                >
                  {bulkSaving
                    ? 'Applying...'
                    : bulkConfirmAction === 'delete'
                      ? 'Yes, Delete Permanently'
                      : 'Yes, Apply Changes'}
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Single-Paper Permanent Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deletingPaper && setDeleteTarget(null)}
        title="Delete Test Permanently"
        maxWidth={460}
      >
        {deleteTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: '#b91c1c',
                  marginBottom: 6,
                }}
              >
                <Trash2 size={18} />
                Permanently delete &ldquo;{deleteTarget.name}&rdquo;?
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                This action cannot be undone. Only draft or archived tests without existing exam
                sessions or student attempts can be deleted permanently.
              </p>
            </div>
            {deleteError && (
              <div className="portal-alert-error" role="alert">
                {deleteError}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="portal-btn-outline"
                disabled={deletingPaper}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="portal-btn-primary"
                style={{ background: '#b91c1c' }}
                disabled={deletingPaper}
                onClick={handleConfirmDelete}
              >
                {deletingPaper ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Action Result Modal (replaces separate green banner) */}
      <Modal
        open={Boolean(bulkResult)}
        onClose={() => setBulkResult(null)}
        title="Test Library Update Result"
        maxWidth={500}
      >
        {bulkResult && (() => {
          const allFailed = bulkResult.okCount === 0 && bulkResult.failCount > 0;
          const partial = bulkResult.okCount > 0 && bulkResult.failCount > 0;
          const StatusIcon = allFailed ? XCircle : partial ? AlertTriangle : CheckCircle2;
          const iconColor = allFailed ? '#b91c1c' : partial ? '#d97706' : '#047857';
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: 'var(--text-primary)',
                    marginBottom: bulkResult.failCount > 0 ? 10 : 0,
                  }}
                >
                  <StatusIcon size={18} color={iconColor} />
                  <span>
                    {bulkResult.summaryText}
                    {bulkResult.failCount > 0 ? ` (${bulkResult.failCount} skipped)` : ''}
                  </span>
                </div>
                {bulkResult.failed.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {bulkResult.failed.map((item, idx) => (
                      <div
                        key={`${item.id}-${idx}`}
                        className="manage-modal-diff-row"
                        style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}
                      >
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.84rem' }}>
                          {item.name || item.id}
                        </strong>
                        <span style={{ color: '#b91c1c', fontSize: '0.8rem' }}>
                          {item.error}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="portal-btn-primary"
                  onClick={() => setBulkResult(null)}
                >
                  Done
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {detailsPaper && (
        <LibraryDetailsDialog
          key={detailsPaper.id}
          paper={detailsPaper}
          onClose={() => setDetailsPaper(null)}
        />
      )}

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
        {previewPaper &&
          (() => {
            const availableSections = PREVIEW_SECTIONS.filter(({ id }) =>
              Boolean(previewPaper.validation?.modules?.[id])
            );
            return (
              <div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 0 }}>
                  Choose a section to preview in full-window student mode.
                </p>
                {previewError && (
                  <div className="auth-error" style={{ marginBottom: 12 }}>
                    {previewError}
                  </div>
                )}
                {availableSections.length === 0 ? (
                  <div
                    style={{
                      padding: '18px 12px',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                      fontSize: '0.875rem',
                    }}
                  >
                    No modules found in this test package.
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                      gap: 12,
                      marginBottom: 16,
                    }}
                  >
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
                            border:
                              previewModule === id && previewError
                                ? '1px solid #991b1b'
                                : '1px solid var(--border-color)',
                            background: 'var(--bg-surface)',
                            textAlign: 'left',
                            cursor: previewLoading ? 'wait' : 'pointer',
                            opacity: previewLoading && !isLoadingThis ? 0.65 : 1,
                          }}
                        >
                          <Icon size={16} color="var(--accent-blue)" style={{ marginBottom: 6 }} />
                          <div style={{ fontWeight: 600 }}>{label}</div>
                          {(isLoadingThis || modInfo.count > 0) && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {isLoadingThis ? 'Loading...' : `${modInfo.count} items`}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="portal-btn-outline"
                    onClick={() => setPreviewPaper(null)}
                  >
                    Close
                  </button>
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
              onComplete={() => {}}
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
              onComplete={() => {}}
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
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {selectedQuestion ? (
              <form
                onSubmit={handleSaveCorrection}
                style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 16 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <strong>Editing Question {selectedQuestion._id}</strong>
                  <button
                    type="button"
                    className="portal-btn-outline"
                    onClick={() => setSelectedQuestion(null)}
                  >
                    Back to List
                  </button>
                </div>
                <div className="auth-field">
                  <label>Question / Prompt Text</label>
                  <textarea
                    className="auth-input"
                    rows={3}
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                  />
                </div>
                {Array.isArray(selectedQuestion.options) && (
                  <div className="auth-field">
                    <label>Options</label>
                    <div
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--text-secondary)',
                        background: 'var(--bg-subtle)',
                        padding: 10,
                        borderRadius: 8,
                      }}
                    >
                      {selectedQuestion.options.map((opt, i) => (
                        <div key={i}>• {typeof opt === 'object' ? JSON.stringify(opt) : opt}</div>
                      ))}
                    </div>
                  </div>
                )}
                {correctModule !== 'writing' && (
                  <div className="auth-field">
                    <label>Answer Key</label>
                    <input
                      className="auth-input"
                      value={editAnswer}
                      onChange={(e) => setEditAnswer(e.target.value)}
                    />
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    className="portal-btn-outline"
                    onClick={() => setSelectedQuestion(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="portal-btn-primary" disabled={savingCorrection}>
                    {savingCorrection ? 'Saving...' : 'Save to JSON'}
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ maxHeight: 380, overflowY: 'auto' }}>
                {(
                  moduleData?.sections || [
                    {
                      title: 'Questions',
                      questions: Array.isArray(moduleData)
                        ? moduleData
                        : moduleData?.questions || moduleData?.tasks || [],
                    },
                  ]
                ).map((sec, sIdx) => (
                  <div
                    key={sIdx}
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: 10,
                      padding: 14,
                      marginBottom: 12,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong>{sec.title || `Section ${sIdx + 1}`}</strong>
                        {Array.isArray(moduleData?.sections) && (
                          <select
                            className="portal-select"
                            style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                            value={sec.type || 'mcq'}
                            onChange={(e) =>
                              handleSectionAction('update', sIdx, { type: e.target.value })
                            }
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
                          <strong>Q{q.id ?? qIdx + 1}:</strong>{' '}
                          {q.prompt || q.question || q.text || q.title || '(Item)'}
                        </div>
                        {Array.isArray(q.options) && (
                          <div
                            style={{
                              fontSize: '0.76rem',
                              color: 'var(--text-muted)',
                              marginTop: 4,
                            }}
                          >
                            Options:{' '}
                            {q.options
                              .map((o) => (typeof o === 'object' ? o.label || o.text : o))
                              .join(' | ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}

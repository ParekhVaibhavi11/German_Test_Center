import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, MoreVertical, Upload, XCircle } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import Modal from '../../components/common/Modal.jsx';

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
  const [error, setError] = useState('');

  // Upload modal
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState({ id: '', name: '', level: 'A1', categoryId: '' });
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  // Details / Preview modal
  const [detailsPaper, setDetailsPaper] = useState(null);

  const loadLibrary = async () => {
    setLoading(true);
    setError('');
    try {
      const [libData, catData] = await Promise.all([
        apiRequest('/library'),
        apiRequest('/admin/categories'),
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

      for (const file of uploadFiles) {
        const rel = (file.webkitRelativePath || file.name).replace(/\//g, '___');
        formData.append('files', file, rel);
      }

      await apiRequest('/admin/upload-test', {
        method: 'POST',
        body: formData,
      });
      setShowUpload(false);
      setUploadForm({ id: '', name: '', level: 'A1', categoryId: '' });
      setUploadFiles([]);
      loadLibrary();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Test library</h1>
          <p className="portal-page-sub">
            {counts.all} papers &bull; {counts.published} published &bull; {counts.draft} drafts &bull; {counts.archived} archived
          </p>
        </div>
        <button type="button" className="portal-btn-primary" onClick={() => setShowUpload(true)}>
          <Upload size={15} />
          Upload package
        </button>
      </div>

      <div className="portal-tabs">
        {[
          { id: 'all', label: `All (${counts.all})` },
          { id: 'draft', label: `Drafts (${counts.draft})` },
          { id: 'published', label: `Published (${counts.published})` },
          { id: 'archived', label: `Archived (${counts.archived})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`portal-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search name or package ID..."
      >
        <select className="portal-select" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
          <option value="">All levels</option>
          <option value="A1">A1</option>
          <option value="A2">A2</option>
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

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Paper</th>
              <th>Category</th>
              <th>Status</th>
              <th>Checks</th>
              <th>Updated</th>
              <th style={{ width: 60 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6}>Loading test library...</td></tr>
            ) : filteredPapers.length === 0 ? (
              <tr><td colSpan={6}>No test papers found.</td></tr>
            ) : (
              filteredPapers.map((p) => {
                const passed = p.validation?.passed !== false;
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <BookOpen size={16} color="#4f46e5" />
                        <div>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                            {p.level} &bull; {p.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{p.category_name || <span style={{ color: '#9ca3af' }}>Uncategorized</span>}</td>
                    <td>
                      <span
                        className={`portal-badge ${
                          p.status === 'published' ? 'green' : p.status === 'draft' ? 'amber' : 'gray'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td>
                      <span className={`portal-badge ${passed ? 'green' : 'red'}`}>
                        {passed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {passed ? 'Passed' : 'Issues'}
                      </span>
                    </td>
                    <td style={{ color: '#6b7280', fontSize: '0.8rem' }}>
                      {new Date(p.updated_at).toLocaleDateString()}
                    </td>
                    <td>
                      <div className="portal-menu-wrap">
                        <button
                          type="button"
                          className="portal-btn-outline"
                          style={{ padding: '5px 8px' }}
                          onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)}
                        >
                          <MoreVertical size={15} />
                        </button>
                        {openMenuId === p.id && (
                          <div className="portal-menu-dropdown">
                            <button type="button" className="portal-menu-item" onClick={() => handleViewDetails(p.id)}>
                              Details &amp; Preview
                            </button>
                            {p.status !== 'published' && (
                              <button type="button" className="portal-menu-item" onClick={() => handlePublish(p.id)}>
                                Publish
                              </button>
                            )}
                            {p.status !== 'archived' && (
                              <button type="button" className="portal-menu-item danger" onClick={() => handleArchive(p.id)}>
                                Archive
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

      <Modal open={showUpload} onClose={() => setShowUpload(false)} title="Upload Test Package (Folder)" maxWidth={520}>
        <form onSubmit={handleUploadSubmit}>
          <div className="auth-grid-2">
            <div className="auth-field">
              <label>Package ID</label>
              <input
                className="auth-input"
                placeholder="e.g. unit-14"
                required
                value={uploadForm.id}
                onChange={(e) => setUploadForm({ ...uploadForm, id: e.target.value })}
              />
            </div>
            <div className="auth-field">
              <label>Test Name</label>
              <input
                className="auth-input"
                placeholder="e.g. Unit 14"
                required
                value={uploadForm.name}
                onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })}
              />
            </div>
            <div className="auth-field">
              <label>Level</label>
              <select
                className="auth-input"
                value={uploadForm.level}
                onChange={(e) => setUploadForm({ ...uploadForm, level: e.target.value })}
              >
                <option value="A1">A1</option>
                <option value="A2">A2</option>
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
            <label>Select Test Folder (config.json, listening/, reading/, writing/...)</label>
            <input
              type="file"
              webkitdirectory=""
              multiple
              onChange={(e) => setUploadFiles(Array.from(e.target.files || []))}
            />
            {uploadFiles.length > 0 && (
              <div style={{ fontSize: '0.8rem', color: '#047857', marginTop: 6 }}>
                {uploadFiles.length} files selected
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
            <button type="button" className="portal-btn-outline" onClick={() => setShowUpload(false)}>Cancel</button>
            <button type="submit" className="portal-btn-primary" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload as Draft'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detailsPaper)} onClose={() => setDetailsPaper(null)} title={detailsPaper?.name || 'Paper Details'} maxWidth={540}>
        {detailsPaper && (
          <div style={{ fontSize: '0.875rem', lineHeight: 1.7 }}>
            <div><strong>ID:</strong> {detailsPaper.id}</div>
            <div><strong>Level:</strong> {detailsPaper.level}</div>
            <div><strong>Category:</strong> {detailsPaper.category_name || 'Uncategorized'}</div>
            <div><strong>Status:</strong> {detailsPaper.status}</div>
            <div><strong>Package Hash:</strong> <code style={{ fontSize: '0.75rem' }}>{detailsPaper.package_hash || 'Not published yet'}</code></div>
            <div style={{ marginTop: 12 }}>
              <strong>Modules:</strong>
              <pre style={{ background: '#f8fafc', padding: 12, borderRadius: 8, fontSize: '0.78rem', overflowX: 'auto' }}>
                {JSON.stringify(detailsPaper.validation?.modules || {}, null, 2)}
              </pre>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
              <button type="button" className="portal-btn-outline" onClick={() => setDetailsPaper(null)}>Close</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

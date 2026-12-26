import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, FolderTree, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../../shared/api/api.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import Modal from '../../components/common/Modal.jsx';

const LEVELS = ['A1', 'A2', 'B1'];

export default function CategoriesView() {
  const [categories, setCategories] = useState([]);
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState('A1');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);
  const [catSearch, setCatSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [error, setError] = useState('');

  // Assign tests modal
  const [assignCat, setAssignCat] = useState(null);
  const [selectedTestIds, setSelectedTestIds] = useState([]);
  const [testSearch, setTestSearch] = useState('');
  const debouncedTestSearch = useDebounce(testSearch, 200);
  const [savingAssign, setSavingAssign] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const [catData, libData] = await Promise.all([
        apiRequest('/admin/categories'),
        apiRequest('/library'),
      ]);
      setCategories(catData.categories || []);
      setPapers(libData.papers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const activeLevels = useMemo(() => {
    const set = new Set(['A1', 'A2']);
    categories.forEach((c) => set.add(c.level));
    return Array.from(set);
  }, [categories]);

  const filteredModalPapers = useMemo(() => {
    const q = debouncedTestSearch.trim().toLowerCase();
    return papers.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.level.toLowerCase().includes(q)
    );
  }, [papers, debouncedTestSearch]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError('');
    try {
      await apiRequest('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ level, name }),
      });
      setName('');
      loadCategories();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRename = async (cat) => {
    if (!editing?.name?.trim()) return;
    await apiRequest(`/admin/categories/${cat.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name: editing.name }),
    });
    setEditing(null);
    loadCategories();
  };

  const handleDelete = async (id) => {
    await apiRequest(`/admin/categories/${id}`, { method: 'DELETE' });
    loadCategories();
  };

  const openAssignModal = (cat) => {
    setAssignCat(cat);
    setTestSearch('');
    setSelectedTestIds(papers.filter((p) => p.category_id === cat.id).map((p) => p.id));
  };

  const toggleTestId = (id) => {
    setSelectedTestIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveAssign = async () => {
    if (!assignCat) return;
    setSavingAssign(true);
    try {
      await apiRequest(`/admin/categories/${assignCat.id}/tests`, {
        method: 'PUT',
        body: JSON.stringify({ testIds: selectedTestIds }),
      });
      setAssignCat(null);
      loadCategories();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingAssign(false);
    }
  };

  return (
    <div className="portal-panel german-extension category-directory">
      <div className="portal-page-header">
        <div className="portal-page-title-wrap">
          <div className="portal-page-icon">
            <FolderTree size={20} />
          </div>
          <div>
            <h1 className="portal-page-title">Categories</h1>
            <p className="portal-page-sub">
              Manage A1, A2, B1, B2+ categories (Unit Test, Full Test, Practice Test, or custom) and
              assign tests
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="portal-select"
            style={{ height: 36 }}
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            aria-label="Filter by level"
          >
            <option value="">All levels</option>
            {activeLevels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <div className="portal-header-search">
            <Search size={14} className="portal-header-search-icon" />
            <input
              type="text"
              className="portal-header-search-input"
              placeholder="Search categories..."
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-color)',
          borderRadius: 12,
          padding: 12,
          marginBottom: 20,
        }}
      >
        <select
          className="portal-select"
          style={{ height: 38, minWidth: 84 }}
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          aria-label="Category level"
        >
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <input
          className="portal-input"
          style={{ flex: 1, minWidth: 220, height: 38 }}
          placeholder="New category name (e.g. Unit Test, Mock Exam)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="portal-btn-primary" style={{ height: 38 }}>
          <Plus size={15} />
          Add Category
        </button>
      </form>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="portal-card-grid-2">
        {activeLevels
          .filter((lvl) => !levelFilter || lvl === levelFilter)
          .map((lvl) => {
            const q = catSearch.trim().toLowerCase();
            const items = categories.filter(
              (c) => c.level === lvl && (!q || (c.name || '').toLowerCase().includes(q))
            );
            const totalTests = items.reduce((sum, c) => sum + Number(c.test_count || 0), 0);
            return (
              <div key={lvl} className="portal-card" style={{ padding: 20 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    marginBottom: 14,
                    paddingBottom: 12,
                    borderBottom: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: 'var(--accent-blue-soft)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <FolderTree size={16} color="var(--accent-blue)" />
                    </span>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '1.05rem',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {lvl} Categories
                    </h3>
                  </div>
                  <span
                    className="portal-pill"
                    style={{
                      background: 'var(--bg-subtle)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {items.length} {items.length === 1 ? 'category' : 'categories'} • {totalTests}{' '}
                    tests
                  </span>
                </div>
                {loading ? (
                  <div
                    style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '8px 0' }}
                  >
                    Loading...
                  </div>
                ) : items.length === 0 ? (
                  <div
                    style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '8px 0' }}
                  >
                    No categories match {q ? `"${catSearch.trim()}"` : `for ${lvl}`}.
                  </div>
                ) : (
                  items.map((c, idx) => (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '10px 8px',
                        borderBottom:
                          idx === items.length - 1 ? 'none' : '1px solid var(--border-color)',
                        borderRadius: 8,
                      }}
                    >
                      {editing?.id === c.id ? (
                        <div style={{ display: 'flex', gap: 8, flex: 1, marginRight: 8 }}>
                          <input
                            className="portal-input"
                            style={{ flex: 1, height: 34 }}
                            value={editing.name}
                            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                          />
                          <button
                            type="button"
                            className="portal-btn-primary"
                            style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                            onClick={() => handleRename(c)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="portal-btn-outline"
                            style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                            onClick={() => setEditing(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {c.name}
                          </span>
                          <span
                            className="portal-pill"
                            style={{
                              background: 'var(--accent-blue-soft)',
                              color: 'var(--accent-blue)',
                              fontSize: '0.74rem',
                            }}
                          >
                            {c.test_count} {Number(c.test_count) === 1 ? 'test' : 'tests'}
                          </span>
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          className="portal-btn-outline"
                          style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                          onClick={() => openAssignModal(c)}
                        >
                          <BookOpen size={13} />
                          Assign Tests
                        </button>
                        <button
                          type="button"
                          className="portal-btn-outline"
                          style={{ padding: '5px 8px' }}
                          onClick={() => setEditing({ id: c.id, name: c.name })}
                          title="Rename category"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="portal-btn-outline"
                          style={{ padding: '5px 8px', color: '#dc2626', borderColor: '#fecaca' }}
                          onClick={() => handleDelete(c.id)}
                          title="Delete category"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
      </div>

      <Modal
        open={Boolean(assignCat)}
        onClose={() => setAssignCat(null)}
        title={`Assign Tests · ${assignCat?.level || ''} ${assignCat?.name || ''}`}
        maxWidth={580}
      >
        {assignCat && (
          <div>
            <input
              className="portal-search"
              style={{ width: '100%', boxSizing: 'border-box', marginBottom: 12 }}
              placeholder="Search tests by name, ID, or level..."
              value={testSearch}
              onChange={(e) => setTestSearch(e.target.value)}
            />
            <div
              style={{
                maxHeight: 320,
                overflowY: 'auto',
                border: '1px solid var(--border-color)',
                borderRadius: 8,
              }}
            >
              {filteredModalPapers.map((p) => {
                const checked = selectedTestIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '9px 12px',
                      borderBottom: '1px solid var(--border-color)',
                      cursor: 'pointer',
                      background: checked ? 'var(--accent-blue-soft)' : 'var(--bg-surface)',
                      fontSize: '0.86rem',
                    }}
                  >
                    <input type="checkbox" checked={checked} onChange={() => toggleTestId(p.id)} />
                    <span style={{ fontWeight: 600 }}>{p.name}</span>
                    <span className="portal-badge indigo" style={{ marginLeft: 'auto' }}>
                      {p.level}
                    </span>
                  </label>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
              <button
                type="button"
                className="portal-btn-outline"
                onClick={() => setAssignCat(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="portal-btn-primary"
                disabled={savingAssign}
                onClick={handleSaveAssign}
              >
                {savingAssign ? 'Saving...' : `Save (${selectedTestIds.length} selected)`}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

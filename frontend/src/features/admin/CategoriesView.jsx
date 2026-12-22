import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, FolderTree, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import Modal from '../../components/common/Modal.jsx';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export default function CategoriesView() {
  const [categories, setCategories] = useState([]);
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState('A1');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);
  const [catSearch, setCatSearch] = useState('');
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
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Test Categories</h1>
          <p className="portal-page-sub">
            Manage A1, A2, B1, B2+ categories (Unit Test, Full Test, Practice Test, or custom) and assign tests
          </p>
        </div>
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

      <form onSubmit={handleAdd} className="portal-toolbar">
        <select className="portal-select" value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <input
          className="portal-search"
          placeholder="New category name (e.g. Unit Test, Mock Exam)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="portal-btn-primary">
          <Plus size={15} />
          Add Category
        </button>
      </form>

      {error && <div className="auth-alert error">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20 }}>
        {activeLevels.map((lvl) => {
          const q = catSearch.trim().toLowerCase();
          const items = categories.filter(
            (c) => c.level === lvl && (!q || (c.name || '').toLowerCase().includes(q))
          );
          return (
            <div key={lvl} className="portal-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <FolderTree size={18} color="#4f46e5" />
                <h3 style={{ margin: 0 }}>{lvl} Categories</h3>
              </div>
              {loading ? (
                <div style={{ color: '#6b7280' }}>Loading...</div>
              ) : items.length === 0 ? (
                <div style={{ color: '#6b7280', fontSize: '0.875rem' }}>No categories for {lvl}.</div>
              ) : (
                items.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 0',
                      borderBottom: '1px solid #f3f4f6',
                    }}
                  >
                    {editing?.id === c.id ? (
                      <div style={{ display: 'flex', gap: 8, flex: 1, marginRight: 8 }}>
                        <input
                          className="auth-input"
                          value={editing.name}
                          onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                        />
                        <button type="button" className="portal-btn-primary" onClick={() => handleRename(c)}>Save</button>
                        <button type="button" className="portal-btn-outline" onClick={() => setEditing(null)}>Cancel</button>
                      </div>
                    ) : (
                      <div>
                        <span style={{ fontWeight: 600 }}>{c.name}</span>
                        <span style={{ marginLeft: 8, fontSize: '0.78rem', color: '#6b7280' }}>
                          ({c.test_count} tests)
                        </span>
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 6 }}>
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
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="portal-btn-outline"
                        style={{ padding: '5px 8px', color: '#dc2626' }}
                        onClick={() => handleDelete(c.id)}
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
            <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 8 }}>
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
                      borderBottom: '1px solid #f3f4f6',
                      cursor: 'pointer',
                      background: checked ? '#eef2ff' : '#ffffff',
                      fontSize: '0.86rem',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTestId(p.id)}
                    />
                    <span style={{ fontWeight: 600 }}>{p.name}</span>
                    <span className="portal-badge indigo" style={{ marginLeft: 'auto' }}>{p.level}</span>
                  </label>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
              <button type="button" className="portal-btn-outline" onClick={() => setAssignCat(null)}>Cancel</button>
              <button type="button" className="portal-btn-primary" disabled={savingAssign} onClick={handleSaveAssign}>
                {savingAssign ? 'Saving...' : `Save (${selectedTestIds.length} selected)`}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

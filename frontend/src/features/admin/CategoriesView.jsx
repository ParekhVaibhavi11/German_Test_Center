import React, { useEffect, useState } from 'react';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api.js';

export default function CategoriesView() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState('A1');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/admin/categories');
      setCategories(data.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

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

  return (
    <div>
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Test Categories</h1>
          <p className="portal-page-sub">Manage A1 &amp; A2 categories (Unit Test, Full Test, Practice Test, or custom)</p>
        </div>
      </div>

      <form onSubmit={handleAdd} className="portal-toolbar">
        <select className="portal-select" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="A1">A1</option>
          <option value="A2">A2</option>
        </select>
        <input
          className="portal-search"
          placeholder="New category name (e.g. Mock Exam, Grammar Drill)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="portal-btn-primary">
          <Plus size={15} />
          Add Category
        </button>
      </form>

      {error && <div className="auth-alert error">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {['A1', 'A2'].map((lvl) => {
          const items = categories.filter((c) => c.level === lvl);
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
    </div>
  );
}

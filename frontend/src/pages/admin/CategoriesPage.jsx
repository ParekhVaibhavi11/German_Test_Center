import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../shared/api/client.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import Modal from '../../components/common/Modal.jsx';
import {
  DirectorySearch,
  DirectoryTabs,
  Pagination,
  RowMenu,
  countText,
} from '../../components/DirectoryUI.jsx';

const LEVELS = ['A1', 'A2', 'B1'];

export default function CategoriesView() {
  const [categories, setCategories] = useState([]);
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Directory filters & pagination
  const [levelFilter, setLevelFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newLevel, setNewLevel] = useState('A1');
  const [newName, setNewName] = useState('');
  const [savingCreate, setSavingCreate] = useState(false);

  // Rename modal
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [savingRename, setSavingRename] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Assign tests modal
  const [assignCat, setAssignCat] = useState(null);
  const [selectedTestIds, setSelectedTestIds] = useState([]);
  const [testSearch, setTestSearch] = useState('');
  const debouncedTestSearch = useDebounce(testSearch, 200);
  const [savingAssign, setSavingAssign] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catData, libData] = await Promise.all([
        apiRequest('/admin/categories'),
        apiRequest('/library'),
      ]);
      setCategories(catData.categories || []);
      setPapers(libData.papers || []);
    } catch (err) {
      setError(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const activeLevels = useMemo(() => {
    const set = new Set(LEVELS);
    categories.forEach((c) => {
      if (c.level) set.add(c.level);
    });
    return Array.from(set);
  }, [categories]);

  const tabs = useMemo(() => {
    const countsByLevel = {};
    for (const c of categories) {
      countsByLevel[c.level] = (countsByLevel[c.level] || 0) + 1;
    }
    return [
      { key: 'all', label: 'All', count: categories.length },
      ...activeLevels.map((lvl) => ({
        key: lvl,
        label: lvl,
        count: countsByLevel[lvl] || 0,
      })),
    ];
  }, [categories, activeLevels]);

  const filteredCategories = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return categories.filter((c) => {
      if (levelFilter !== 'all' && c.level !== levelFilter) return false;
      if (!q) return true;
      return (
        (c.name || '').toLowerCase().includes(q) || (c.level || '').toLowerCase().includes(q)
      );
    });
  }, [categories, levelFilter, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / pageSize));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const pagedCategories = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredCategories.slice(start, start + pageSize);
  }, [filteredCategories, safePage, pageSize]);

  const totalAssignedTests = useMemo(
    () => categories.reduce((sum, c) => sum + Number(c.test_count || 0), 0),
    [categories]
  );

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

  const openCreateModal = () => {
    setNewLevel(levelFilter !== 'all' && LEVELS.includes(levelFilter) ? levelFilter : 'A1');
    setNewName('');
    setError('');
    setCreateOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSavingCreate(true);
    setError('');
    try {
      await apiRequest('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ level: newLevel, name: newName.trim() }),
      });
      setCreateOpen(false);
      setNewName('');
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Failed to create category');
    } finally {
      setSavingCreate(false);
    }
  };

  const openRenameModal = (cat) => {
    setRenameTarget(cat);
    setRenameValue(cat.name || '');
    setError('');
  };

  const handleRename = async (e) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    setSavingRename(true);
    setError('');
    try {
      await apiRequest(`/admin/categories/${renameTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: renameValue.trim() }),
      });
      setRenameTarget(null);
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Failed to rename category');
    } finally {
      setSavingRename(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await apiRequest(`/admin/categories/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Failed to delete category');
    } finally {
      setDeleting(false);
    }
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
    setError('');
    try {
      await apiRequest(`/admin/categories/${assignCat.id}/tests`, {
        method: 'PUT',
        body: JSON.stringify({ testIds: selectedTestIds }),
      });
      setAssignCat(null);
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Failed to assign tests');
    } finally {
      setSavingAssign(false);
    }
  };

  const from = filteredCategories.length ? (safePage - 1) * pageSize + 1 : 0;
  const to = filteredCategories.length ? from + pagedCategories.length - 1 : 0;

  return (
    <section className="ud">
      <header className="ud-head">
        <div>
          <h2 className="ud-title">Categories</h2>
          <p className="ud-sub">
            {countText(categories.length, 'category', 'categories')} ·{' '}
            {countText(totalAssignedTests, 'assigned test')}
            {debouncedSearch.trim() && <> matching &ldquo;{debouncedSearch.trim()}&rdquo;</>}
          </p>
        </div>
        <button type="button" className="ud-create" onClick={openCreateModal}>
          <Plus size={16} /> Add category
        </button>
      </header>

      <DirectoryTabs
        tabs={tabs}
        current={levelFilter}
        counts={Object.fromEntries(tabs.map((t) => [t.key, t.count]))}
        onPick={(next) => {
          setLevelFilter(next);
          setPage(1);
        }}
        ariaLabel="Filter categories by level"
      />

      <div className="ud-filters">
        <DirectorySearch
          value={search}
          onChange={(next) => {
            setSearch(next);
            setPage(1);
          }}
          placeholder="Search categories"
        />
        {(search || levelFilter !== 'all') && (
          <button
            type="button"
            className="ud-clear"
            onClick={() => {
              setSearch('');
              setLevelFilter('all');
              setPage(1);
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {error && (
        <p className="ud-error" role="alert">
          {error}
        </p>
      )}

      <div className="ud-table-wrap">
        <table className="ud-table">
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">Level</th>
              <th scope="col">Assigned tests</th>
              <th scope="col">
                <span className="ud-sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4}>
                  <div className="ud-empty">
                    <strong>Loading categories...</strong>
                    <p>Fetching CEFR categories and test assignments.</p>
                  </div>
                </td>
              </tr>
            ) : pagedCategories.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  <div className="ud-empty">
                    <strong>No categories found</strong>
                    <p>
                      {debouncedSearch.trim() || levelFilter !== 'all'
                        ? 'Try clearing your search or level filter.'
                        : 'Create a category to organize tests by CEFR level.'}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              pagedCategories.map((c) => {
                const testCount = Number(c.test_count || 0);
                return (
                  <tr key={c.id} className="ud-row">
                    <td>
                      <div className="ud-cell-user">
                        <span className="ud-avatar" aria-hidden="true">
                          <FolderTree size={16} />
                        </span>
                        <div className="ud-identity">
                          <button
                            type="button"
                            className="ud-name"
                            onClick={() => openAssignModal(c)}
                          >
                            {c.name}
                          </button>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="portal-badge indigo">{c.level}</span>
                    </td>
                    <td className="ud-cell-batch">
                      {testCount > 0 ? (
                        countText(testCount, 'test')
                      ) : (
                        <span className="ud-muted">None assigned</span>
                      )}
                    </td>
                    <td className="ud-actions">
                      <RowMenu
                        label={`Actions for ${c.name}`}
                        items={[
                          {
                            key: 'assign',
                            label: 'Assign tests',
                            icon: <BookOpen size={15} />,
                            onPick: () => openAssignModal(c),
                          },
                          {
                            key: 'rename',
                            label: 'Rename',
                            icon: <Pencil size={15} />,
                            onPick: () => openRenameModal(c),
                          },
                          { key: 'div-1', divider: true },
                          {
                            key: 'delete',
                            label: 'Delete category',
                            icon: <Trash2 size={15} />,
                            danger: true,
                            onPick: () => setDeleteTarget(c),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!loading && filteredCategories.length > 0 && (
        <Pagination
          page={safePage}
          pages={totalPages}
          pageSize={pageSize}
          total={filteredCategories.length}
          from={from}
          to={to}
          onPage={setPage}
          onPageSize={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      )}

      <Modal
        open={createOpen}
        onClose={() => !savingCreate && setCreateOpen(false)}
        title="Add category"
        maxWidth={440}
        portal
      >
        <form onSubmit={handleCreate} style={{ display: 'grid', gap: 14 }}>
          <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
            <span>CEFR level</span>
            <select
              className="portal-select"
              value={newLevel}
              onChange={(e) => setNewLevel(e.target.value)}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
            <span>Category name</span>
            <input
              className="portal-input"
              placeholder="e.g. Unit Test, Mock Exam, Practice Test"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              required
            />
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button
              type="button"
              className="ud-secondary-btn"
              disabled={savingCreate}
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ud-create"
              disabled={savingCreate || !newName.trim()}
            >
              {savingCreate ? 'Adding...' : 'Add category'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(renameTarget)}
        onClose={() => !savingRename && setRenameTarget(null)}
        title={`Rename · ${renameTarget?.level || ''} ${renameTarget?.name || ''}`}
        maxWidth={440}
        portal
      >
        <form onSubmit={handleRename} style={{ display: 'grid', gap: 14 }}>
          <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
            <span>Category name</span>
            <input
              className="portal-input"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              autoFocus
              required
            />
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button
              type="button"
              className="ud-secondary-btn"
              disabled={savingRename}
              onClick={() => setRenameTarget(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ud-create"
              disabled={savingRename || !renameValue.trim()}
            >
              {savingRename ? 'Saving...' : 'Save name'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete category"
        maxWidth={440}
        portal
      >
        {deleteTarget && (
          <div style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--color-text-secondary)' }}>
              Delete <strong>{deleteTarget.level} · {deleteTarget.name}</strong>? Any tests
              currently assigned to this category will become uncategorized.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="ud-secondary-btn"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ud-create"
                style={{ background: 'var(--color-danger, #dc2626)' }}
                disabled={deleting}
                onClick={handleDelete}
              >
                {deleting ? 'Deleting...' : 'Delete category'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(assignCat)}
        onClose={() => !savingAssign && setAssignCat(null)}
        title={`Assign Tests · ${assignCat?.level || ''} ${assignCat?.name || ''}`}
        maxWidth={580}
        portal
      >
        {assignCat && (
          <div style={{ display: 'grid', gap: 12 }}>
            <DirectorySearch
              value={testSearch}
              onChange={setTestSearch}
              placeholder="Search tests by name, ID, or level"
            />
            <div
              style={{
                maxHeight: 320,
                overflowY: 'auto',
                border: '1px solid var(--color-border)',
                borderRadius: 12,
                background: 'var(--color-surface)',
              }}
            >
              {filteredModalPapers.length === 0 ? (
                <div className="ud-empty" style={{ padding: '24px 16px' }}>
                  <strong>No matching tests</strong>
                  <p>Try a different test name, ID, or CEFR level.</p>
                </div>
              ) : (
                filteredModalPapers.map((p, idx) => {
                  const checked = selectedTestIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 14px',
                        borderBottom:
                          idx === filteredModalPapers.length - 1
                            ? 'none'
                            : '1px solid var(--color-border)',
                        cursor: 'pointer',
                        background: checked ? 'var(--color-accent-soft)' : 'transparent',
                        fontSize: 13.5,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTestId(p.id)}
                      />
                      <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>{p.name}</span>
                      <span className="portal-badge indigo" style={{ marginLeft: 'auto' }}>
                        {p.level}
                      </span>
                    </label>
                  );
                })
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
              <button
                type="button"
                className="ud-secondary-btn"
                disabled={savingAssign}
                onClick={() => setAssignCat(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ud-create"
                disabled={savingAssign}
                onClick={handleSaveAssign}
              >
                {savingAssign ? 'Saving...' : `Save (${selectedTestIds.length} selected)`}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

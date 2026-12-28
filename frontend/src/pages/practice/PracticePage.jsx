import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, Clock } from 'lucide-react';
import { apiRequest } from '../../shared/api/client.js';
import { DirectorySearch } from '../../components/DirectoryUI.jsx';
import Modal from '../../components/common/Modal.jsx';
import { PaperCard } from './components/PaperCard.jsx';
import './practice-cards.css';
import './practice-layout.css';

export default function StudentTestLibraryView({
  initialLevel = 'A1',
  onSelectTest,
  loadingTestId,
}) {
  const [selection, setSelection] = useState(null);
  const [papers, setPapers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [allowedLevels, setAllowedLevels] = useState([]);
  const [level, setLevel] = useState(initialLevel);
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLevel(initialLevel);
    setCategoryId('');
  }, [initialLevel]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const [paperRes, catRes] = await Promise.all([
        apiRequest('/library'),
        apiRequest('/library/categories'),
      ]);
      const loadedPapers = paperRes.papers || [];
      setPapers(loadedPapers);
      setCategories(catRes.categories || []);
      const rawLevels = Array.isArray(paperRes.allowedLevels)
        ? paperRes.allowedLevels
        : Array.isArray(catRes.allowedLevels)
          ? catRes.allowedLevels
          : [...new Set(loadedPapers.map((p) => p.level).filter(Boolean))];
      const orderedLevels = ['A1', 'A2', 'B1'].filter((l) => rawLevels.includes(l));
      setAllowedLevels(orderedLevels);
      setLevel((prev) => {
        if (orderedLevels.length > 0 && !orderedLevels.includes(prev)) {
          setCategoryId('');
          return orderedLevels[0];
        }
        return prev;
      });
    } catch (err) {
      setError(err.message || 'Failed to load published tests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    window.addEventListener('focus', loadData);
    return () => window.removeEventListener('focus', loadData);
  }, [loadData]);

  const a1Count = papers.filter((p) => p.level === 'A1').length;
  const a2Count = papers.filter((p) => p.level === 'A2').length;
  const b1Count = papers.filter((p) => p.level === 'B1').length;
  const levelCategories = categories.filter((c) => c.level === level);

  const filtered = papers.filter((p) => {
    if (p.level !== level) return false;
    if (categoryId && String(p.category_id) !== String(categoryId)) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (p.name || '').toLowerCase().includes(q) ||
      (p.id || '').toLowerCase().includes(q) ||
      (p.category_name || '').toLowerCase().includes(q)
    );
  });

  // Group filtered papers by category (synced with Admin test_categories)
  const groupsMap = new Map();
  filtered.forEach((paper) => {
    const key = paper.category_id ? String(paper.category_id) : 'uncategorized';
    const catName =
      levelCategories.find((c) => String(c.id) === key)?.name ||
      paper.category_name ||
      'Uncategorized';
    if (!groupsMap.has(key)) {
      groupsMap.set(key, { key, name: catName, items: [] });
    }
    groupsMap.get(key).items.push(paper);
  });
  const groups = Array.from(groupsMap.values());

  return (
    <section className="practice-card">
      <header className="card-header">
        <h2>Practice Area</h2>
      </header>
      <div className="card-body">
        <p className="card-desc">Practise a section or complete all available modules.</p>

        {allowedLevels.length > 0 && (
          <div className="portal-tabs">
            {allowedLevels.map((lvl) => {
              const count = lvl === 'A1' ? a1Count : lvl === 'A2' ? a2Count : b1Count;
              return (
                <button
                  key={lvl}
                  type="button"
                  className={`portal-tab ${level === lvl ? 'active' : ''}`}
                  onClick={() => {
                    setLevel(lvl);
                    setCategoryId('');
                  }}
                >
                  {lvl} ({count})
                </button>
              );
            })}
          </div>
        )}

        <div className="practice-filter-bar">
          <div className="practice-search"><DirectorySearch value={search} onChange={setSearch} placeholder="Search by test name or category…" /></div>
          <div className="practice-category-select-wrapper">
          <select
            className="practice-category-select"
            aria-label="Filter by Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">All Categories</option>
            {levelCategories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="practice-category-dropdown-icon" aria-hidden="true" />
          </div>
        </div>

        {error && (
          <div
            className="portal-section-card"
            style={{ color: '#b91c1c', borderColor: '#fecaca', background: '#fef2f2' }}
          >
            {error}{' '}
            <button type="button" className="link-button" onClick={loadData}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
            Loading tests...
          </div>
        ) : allowedLevels.length === 0 ? (
          <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
            You are not enrolled in an active batch or course yet. Contact your administrator to
            access A1, A2, or B1 practice materials.
          </div>
        ) : groups.length === 0 ? (
          <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
            No published {level} tests found.
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.key} className="practice-category-group">
              <div className="practice-category-header">
                <h2 className="practice-category-heading">{group.name}</h2>
                <span className="practice-category-count">
                  {group.items.length} {group.items.length === 1 ? 'test' : 'tests'}
                </span>
              </div>

              <div className="practice-grid">
                {group.items.map((paper) => (
                  <PaperCard
                    key={paper.id}
                    paper={paper}
                    category={group}
                    busy={loadingTestId === paper.id}
                    onStart={(paperId, module) => setSelection({ paper, module })}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
      <Modal
        open={Boolean(selection)}
        onClose={() => setSelection(null)}
        title={
          selection ? 'Start ' + (selection.paper.name || selection.paper.id) : 'Start practice'
        }
      >
        {selection && (
          <div className="practice-return">
            <div className="practice-start-info">
              <span className="practice-return-icon">
                <Clock size={22} />
              </span>
              <div>
                <h3 className="practice-return-heading">Ready to begin?</h3>
                <p>
                  {selection.module
                    ? 'Start the ' + selection.module + ' section.'
                    : 'Complete the available modules in order.'}
                </p>
              </div>
            </div>
            <div className="practice-return-footer practice-start-footer">
              <button type="button" className="secondary-button" onClick={() => setSelection(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="primary-button practice-start-button"
                disabled={Boolean(loadingTestId)}
                onClick={() => {
                  const chosen = selection;
                  setSelection(null);
                  onSelectTest?.(chosen.paper.id, chosen.module);
                }}
              >
                Start practice <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

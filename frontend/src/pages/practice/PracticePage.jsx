import * as libraryApi from '../library/api/libraryApi.js';
import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import { matchesAnyGermanSearch } from '../../utils/searchNormalize.js';
import { DirectorySearch, DirectoryTabs, countText } from '../../components/DirectoryUI.jsx';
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
        libraryApi.fetchLibrary(),
        libraryApi.fetchLibraryCategories(),
      ]);
      const loadedPapers = paperRes.papers || [];
      setPapers(loadedPapers);
      setCategories(catRes.categories || []);
      const rawLevels = Array.isArray(paperRes.allowedLevels)
        ? paperRes.allowedLevels
        : Array.isArray(catRes.allowedLevels)
          ? catRes.allowedLevels
          : [...new Set(loadedPapers.map((p) => p.level).filter(Boolean))];
      const uniqueLevels = [...new Set(rawLevels.filter(Boolean))];
      const orderedLevels = [
        ...['A1', 'A2', 'B1'].filter((l) => uniqueLevels.includes(l)),
        ...uniqueLevels.filter((l) => !['A1', 'A2', 'B1'].includes(l)).sort(),
      ];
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
    return matchesAnyGermanSearch([p.name, p.id, p.category_name], search);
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
  const levelTabs = allowedLevels.map((lvl) => ({
    key: lvl,
    label: lvl,
    count: lvl === 'A1' ? a1Count : lvl === 'A2' ? a2Count : b1Count,
  }));
  const hasFilters = Boolean(search.trim() || categoryId);

  return (
    <section className="ud">
      <header className="ud-head">
        <div>
          <h2 className="ud-title">Practice Area</h2>
          <p className="ud-sub">
            Practise a section or complete all available modules · {countText(filtered.length, 'test')}
            {hasFilters && <> matching the current filters</>}
          </p>
        </div>
      </header>

      {levelTabs.length > 0 && (
        <DirectoryTabs
          tabs={levelTabs}
          current={level}
          onPick={(lvl) => {
            setLevel(lvl);
            setCategoryId('');
          }}
          ariaLabel="Filter practice tests by level"
        />
      )}

      <div className="ud-filters">
        <DirectorySearch
          value={search}
          onChange={setSearch}
          placeholder="Search by test name or category…"
        />
        <label className="ud-filter-label">
          <span>Category</span>
          <select
            className="ud-select"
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
        </label>
        {hasFilters && (
          <button
            type="button"
            className="ud-clear"
            onClick={() => {
              setSearch('');
              setCategoryId('');
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {error && (
        <div className="ud-error" role="alert">
          {error}{' '}
          <button type="button" className="link-button" onClick={loadData}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="ud-empty">
          <strong>Loading tests…</strong>
          <p>One moment.</p>
        </div>
      ) : allowedLevels.length === 0 ? (
        <div className="ud-empty">
          <strong>No active course access</strong>
          <p>
            You are not enrolled in an active batch or course yet. Contact your administrator to
            access A1, A2, or B1 practice materials.
          </p>
        </div>
      ) : groups.length === 0 ? (
        <div className="ud-empty">
          <strong>
            {hasFilters ? `No ${level} tests match those filters` : `No published ${level} tests`}
          </strong>
          <p>
            {hasFilters
              ? 'Try clearing or adjusting your search and category filter.'
              : 'Published practice tests for this level will appear here.'}
          </p>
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

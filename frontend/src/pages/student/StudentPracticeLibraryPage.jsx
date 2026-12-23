import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Headphones, PenLine, SpellCheck } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';

const MODULE_META = {
  listening: { label: 'Listening', sub: 'Hören', icon: Headphones, cls: 'listening' },
  reading: { label: 'Reading', sub: 'Lesen', icon: BookOpen, cls: 'reading' },
  grammar: { label: 'Grammar', sub: 'Grammatik', icon: SpellCheck, cls: 'grammar' },
  writing: { label: 'Writing', sub: 'Schreiben', icon: PenLine, cls: 'writing' },
};

export default function StudentTestLibraryView({
  initialLevel = 'A1',
  onSelectTest,
  loadingTestId,
}) {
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
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Practice Area</h1>
          <p className="portal-page-sub">
            Practice a section or complete all modules. Categories stay synced with Admin.
          </p>
        </div>
        <button type="button" className="portal-btn-outline" onClick={loadData}>
          Refresh
        </button>
      </div>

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

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search by test name or category..."
      >
        <select
          className="portal-select"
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
      </SearchToolbar>

      {error && (
        <div
          className="portal-section-card"
          style={{ color: '#b91c1c', borderColor: '#fecaca', background: '#fef2f2' }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
          Loading tests...
        </div>
      ) : allowedLevels.length === 0 ? (
        <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
          You are not enrolled in an active batch or course yet. Contact your administrator to access A1, A2, or B1 practice materials.
        </div>
      ) : groups.length === 0 ? (
        <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
          No published {level} tests found.
        </div>
      ) : (
        groups.map((group) => (
          <div key={group.key} className="practice-group">
            <div className="practice-group-header">
              <h2 className="practice-group-title">{group.name}</h2>
              <span className="practice-group-count">
                {group.items.length} {group.items.length === 1 ? 'test' : 'tests'}
              </span>
            </div>

            <div className="practice-cards-grid">
              {group.items.map((paper) => (
                <div key={paper.id} className="practice-test-card">
                  <div>
                    <div className="practice-card-kicker">
                      {paper.level} &middot; {group.name}
                    </div>
                    <h3 className="practice-card-title">{paper.name || paper.id}</h3>
                  </div>

                  <div className="practice-mini-modules">
                    {(() => {
                      const available = Array.isArray(paper.modules)
                        ? paper.modules
                        : Array.isArray(paper.validation?.modules)
                          ? paper.validation.modules
                          : [];
                      const slots = ['listening', 'reading', 'grammar', 'writing'];

                      return slots.map((modKey) => {
                        const meta = MODULE_META[modKey];
                        const Icon = meta.icon;
                        const isIncluded = available.includes(modKey);

                        return (
                          <button
                            key={modKey}
                            type="button"
                            className={`practice-mini-mod ${isIncluded ? '' : 'unavailable'}`}
                            style={{
                              textAlign: 'left',
                              cursor: isIncluded ? 'pointer' : 'not-allowed',
                              fontFamily: 'inherit',
                            }}
                            disabled={!isIncluded || loadingTestId === paper.id}
                            title={isIncluded ? `Start ${meta.label}` : `${meta.label} not included in this test`}
                            onClick={() => isIncluded && onSelectTest?.(paper.id, modKey)}
                          >
                            <span className={`practice-mini-icon ${meta.cls}`}>
                              <Icon size={14} />
                            </span>
                            <span className="practice-mini-name">{meta.label}</span>
                            <span className="practice-mini-meta">
                              {isIncluded ? meta.sub : 'Not included'}
                            </span>
                          </button>
                        );
                      });
                    })()}
                  </div>

                  <button
                    type="button"
                    className="portal-btn-primary"
                    style={{ width: '100%', justifyContent: 'space-between', padding: '10px 14px' }}
                    disabled={loadingTestId === paper.id}
                    onClick={() => onSelectTest?.(paper.id)}
                  >
                    <span>{loadingTestId === paper.id ? 'Loading...' : 'Start full practice'}</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

import React, { useState, useMemo } from 'react';
import { matchesAnyGermanSearch } from '../../utils/searchNormalize.js';
import { CheckCircle2, GraduationCap, Search } from 'lucide-react';
import { BrandMark } from '../../components/common/BrandMark.jsx';

export function TestSelectionPage({ tests, categories = [], initialTestId, onStart, loadingTestId }) {
  const [selectedTestId, setSelectedTestId] = useState(() => initialTestId || tests[0]?.id || '');
  const [category, setCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categoryOptions = useMemo(() => {
    const map = new Map();
    for (const c of categories) {
      if (c?.id != null) map.set(String(c.id), c.name || `Category ${c.id}`);
    }
    let hasUncategorized = false;
    for (const test of tests) {
      if (test.category_id != null) {
        const key = String(test.category_id);
        if (!map.has(key)) map.set(key, test.category_name || `Category ${key}`);
      } else {
        hasUncategorized = true;
      }
    }
    const items = [{ id: 'all', name: 'All' }];
    for (const [id, name] of map.entries()) items.push({ id, name });
    if (hasUncategorized) items.push({ id: 'uncategorized', name: 'Uncategorized' });
    return items;
  }, [tests, categories]);

  const filteredTests = useMemo(() => {
    return tests.filter((test) => {
      const matchesCategory =
        category === 'all'
          ? true
          : category === 'uncategorized'
            ? !test.category_id
            : String(test.category_id) === category;

      const matchesSearch = matchesAnyGermanSearch([test.name, test.id, test.category_name], searchQuery);

      return matchesCategory && matchesSearch;
    });
  }, [tests, category, searchQuery]);

  const submit = (event) => {
    event?.preventDefault();
    if (!selectedTestId) return;
    onStart(selectedTestId);
  };

  const handleTestClick = (testId) => {
    setSelectedTestId(testId);
  };

  const handleTestDoubleClick = (testId) => {
    setSelectedTestId(testId);
    onStart(testId);
  };

  const selectedTestObj = tests.find((t) => t.id === selectedTestId);

  return (
    <div className="test-portal-layout">
      <header className="test-portal-topbar">
        <div className="test-portal-topbar-inner">
          <BrandMark />
          <div className="test-portal-badge-group">
            <span className="portal-badge primary">
              <GraduationCap size={15} /> Examination Portal
            </span>
            <span className="portal-badge secondary">German CBT</span>
          </div>
        </div>
      </header>

      <main className="test-portal-main">
        <div className="test-portal-container">
          <section className="test-portal-welcome">
            <div>
              <p className="portal-eyebrow">ASSESSMENT REPOSITORY</p>
              <h1>Select Examination Paper</h1>
              <p className="portal-subtitle">
                Select an assessment to begin practice testing. Click once to select, or
                double-click to launch immediately.
              </p>
            </div>
            <div className="portal-stat-pill">
              <span className="portal-stat-number">{tests.length}</span>
              <span className="portal-stat-label">Available Papers</span>
            </div>
          </section>

          <div className="test-portal-controls">
            <div className="portal-categories">
              {categoryOptions.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  className={category === cat.id ? 'portal-chip active' : 'portal-chip'}
                  onClick={() => setCategory(cat.id)}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="portal-search-box">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search assessment name or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="test-portal-table-wrap">
            <div className="test-portal-table-header">
              <span className="col-name">ASSESSMENT PAPER</span>
              <span className="col-cat">TYPE / CATEGORY</span>
              <span className="col-ref">IDENTIFIER CODE</span>
              <span className="col-action">ACTION</span>
            </div>

            <div className="test-portal-table-body">
              {filteredTests.map((test) => {
                const isSelected = selectedTestId === test.id;
                const typeLabel = test.category_name || 'Uncategorized';
                const tagClass = test.level === 'A2' ? 'tag-a2' : 'tag-regular';

                return (
                  <div
                    key={test.id}
                    className={`test-portal-row ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleTestClick(test.id)}
                    onDoubleClick={() => handleTestDoubleClick(test.id)}
                  >
                    <div className="col-name">
                      <div className="test-row-title-wrap">
                        <span className={`test-row-radio ${isSelected ? 'checked' : ''}`}>
                          {isSelected && <CheckCircle2 size={16} />}
                        </span>
                        <div>
                          <strong className="test-row-name">{test.name}</strong>
                          <span className="test-row-desc">
                            Complete computer-based evaluation module
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="col-cat">
                      <span className={`portal-tag ${tagClass}`}>{typeLabel}</span>
                    </div>

                    <div className="col-ref">
                      <code className="portal-code">{test.id}</code>
                    </div>

                    <div className="col-action">
                      <button
                        type="button"
                        className={isSelected ? 'portal-row-btn selected' : 'portal-row-btn'}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTestClick(test.id);
                          onStart(test.id);
                        }}
                      >
                        {isSelected ? 'Start Exam →' : 'Select'}
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredTests.length === 0 && (
                <div className="test-portal-empty">
                  <p>No assessment papers match your search or filter.</p>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      setCategory('all');
                      setSearchQuery('');
                    }}
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="test-portal-launchbar">
        <div className="launchbar-inner">
          <div className="launchbar-info">
            <span className="launchbar-status-dot" />
            <div className="launchbar-text">
              <span className="launchbar-sub">Ready to launch:</span>
              <strong className="launchbar-title">
                {selectedTestObj?.name || 'No paper selected'}
              </strong>
            </div>
          </div>

          <div className="launchbar-action">
            <button
              className="primary-button launchbar-btn"
              type="button"
              disabled={!selectedTestId || loadingTestId === selectedTestId}
              onClick={submit}
            >
              {loadingTestId === selectedTestId ? 'Loading Paper...' : 'Start Examination Now'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

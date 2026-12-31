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
  const [allowedLevels, setAllowedLevels] = useState([]);
  const [level, setLevel] = useState(initialLevel);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLevel(initialLevel);
  }, [initialLevel]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const paperRes = await libraryApi.fetchLibrary();
      const loadedPapers = paperRes.papers || [];
      setPapers(loadedPapers);
      const rawLevels = Array.isArray(paperRes.allowedLevels)
        ? paperRes.allowedLevels
        : [...new Set(loadedPapers.map((p) => p.level).filter(Boolean))];
      const uniqueLevels = [...new Set(rawLevels.filter(Boolean))];
      const orderedLevels = [
        ...['A1', 'A2', 'B1'].filter((l) => uniqueLevels.includes(l)),
        ...uniqueLevels.filter((l) => !['A1', 'A2', 'B1'].includes(l)).sort(),
      ];
      setAllowedLevels(orderedLevels);
      setLevel((prev) => {
        if (orderedLevels.length > 0 && !orderedLevels.includes(prev)) {
          return orderedLevels[0];
        }
        return prev;
      });
    } catch (err) {
      setError(err.message || 'Failed to load published worksheets');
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

  const filtered = papers.filter((p) => {
    if (p.level !== level) return false;
    return matchesAnyGermanSearch([p.name, p.id], search);
  });

  const levelTabs = allowedLevels.map((lvl) => ({
    key: lvl,
    label: lvl,
    count: lvl === 'A1' ? a1Count : lvl === 'A2' ? a2Count : b1Count,
  }));
  const hasFilters = Boolean(search.trim());

  return (
    <section className="ud">
      <header className="ud-head">
        <div>
          <h2 className="ud-title">Practice Area</h2>
          <p className="ud-sub">
            Practise a section or complete all available worksheets · {countText(filtered.length, 'worksheet')}
            {hasFilters && <> matching the current search</>}
          </p>
        </div>
      </header>

      {levelTabs.length > 0 && (
        <DirectoryTabs
          tabs={levelTabs}
          current={level}
          onPick={(lvl) => setLevel(lvl)}
          ariaLabel="Filter practice worksheets by level"
        />
      )}

      <div className="ud-filters">
        <DirectorySearch
          value={search}
          onChange={setSearch}
          placeholder="Search by worksheet name…"
        />
        {hasFilters && (
          <button
            type="button"
            className="ud-clear"
            onClick={() => setSearch('')}
          >
            Clear search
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
      ) : filtered.length === 0 ? (
        <div className="ud-empty">
          <strong>
            {hasFilters ? `No ${level} worksheets match that search` : `No published ${level} worksheets`}
          </strong>
          <p>
            {hasFilters
              ? 'Try clearing or adjusting your search.'
              : 'Published practice worksheets for this level will appear here.'}
          </p>
        </div>
      ) : (
        <div className="practice-grid">
          {filtered.map((paper) => (
            <PaperCard
              key={paper.id}
              paper={paper}
              busy={loadingTestId === paper.id}
              onStart={(paperId, module) => setSelection({ paper, module })}
            />
          ))}
        </div>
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

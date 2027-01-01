import React from 'react';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  CircleSlash,
  Clock,
  Eye,
  Info,
  Pencil,
  RotateCcw,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import { RowMenu } from '../../../components/DirectoryUI.jsx';
import BulkSelectHeader from '../../../components/common/BulkSelectHeader.jsx';
import { audioLabel, checksOf, dateLabel, hasListeningModule } from '../utils/libraryPresentation.js';

export function ChecksBadge({ validation, onClick }) {
  const checks = checksOf(validation);
  const Icon = {
    passed: CheckCircle2,
    warning: AlertTriangle,
    error: XCircle,
    unchecked: CircleSlash,
  }[checks.key];
  const content = (
    <>
      <Icon size={14} aria-hidden="true" />
      {checks.label}
    </>
  );
  return onClick ? (
    <button type="button" className={`lib-checks is-${checks.key}`} onClick={onClick}>
      {content}
    </button>
  ) : (
    <span className={`lib-checks is-${checks.key}`}>{content}</span>
  );
}

export default function LibraryPapersTable({
  rows,
  loading,
  error,
  filtered,
  selectedSet,
  allSelected,
  someSelected,
  onToggleAll,
  quickSelect,
  onSelect,
  onAction,
  busy,
  canDelete = false,
}) {
  const labels = {
    preview: ['Preview', Eye],
    details: ['Details', Info],
    corrections: ['Correct a question', Pencil],
    timings: ['Edit test', Pencil],
    publish: ['Publish', Send],
    unpublish: ['Unpublish', RotateCcw],
    unarchive: ['Unarchive', RotateCcw],
    archive: ['Archive', Archive],
    delete: ['Delete permanently', Trash2],
  };
  const actions = (paper) => {
    const isUnused = Number(paper.session_count || 0) === 0 && Number(paper.attempt_count || 0) === 0;
    return [
      'preview',
      'details',
      'divider',
      'corrections',
      'timings',
      ...(paper.status === 'draft' ? ['publish', 'archive'] : []),
      ...(paper.status === 'published' ? [...(isUnused ? ['unpublish'] : []), 'archive'] : []),
      ...(paper.status === 'archived' ? ['publish', 'unarchive'] : []),
      ...(canDelete && paper.status !== 'published' && isUnused ? ['delete'] : []),
    ].map((key) => {
      if (key === 'divider') return { key, divider: true };
      const [label, Icon] = labels[key];
      return {
        key,
        label,
        icon: <Icon size={15} />,
        danger: key === 'archive' || key === 'delete',
        onPick: () => onAction(key, paper),
      };
    });
  };
  return (
    <div className="ud-table-wrap lib-table-wrap">
      <table className="ud-table">
        <thead>
          <tr>
            <th scope="col" className="lib-select-cell">
              <BulkSelectHeader
                portalMenu
                allSelected={allSelected}
                someSelected={someSelected}
                onToggleAll={onToggleAll}
                options={quickSelect}
              />
            </th>
            <th scope="col">Paper</th>
            <th scope="col">Type</th>
            <th scope="col">Status</th>
            <th scope="col">Checks</th>
            <th scope="col">Audio</th>
            <th scope="col">Used in</th>
            <th scope="col">Updated</th>
            <th scope="col">
              <span className="ud-sr">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {!loading &&
            rows.map((paper) => (
              <tr
                key={paper.id}
                className={`ud-row${selectedSet.has(paper.id) ? ' is-selected' : ''}`}
                data-paper-id={paper.id}
              >
                <td>
                  <input
                    type="checkbox"
                    className="portal-bulk-checkbox"
                    checked={selectedSet.has(paper.id)}
                    onChange={() => onSelect(paper.id)}
                    aria-label={`Select ${paper.name}`}
                  />
                </td>
                <td>
                  <div className="ud-cell-user">
                    <span className="ud-avatar" aria-hidden="true">
                      <BookOpen size={16} />
                    </span>
                    <span className="ud-identity">
                      <span className="ud-name">{paper.name || paper.id}</span>
                      <span className="ud-email">
                        {paper.level || 'Level unavailable'} · {paper.id}
                        {paper.replaces_test_id ? ` · corrects ${paper.replaces_test_id}` : ''}
                        {paper.replaced_by_id ? ` · replaced by ${paper.replaced_by_id}` : ''}
                      </span>
                    </span>
                  </div>
                </td>
                <td className="ud-cell-batch">
                  <span>{paper.category_name || 'Unassigned'}</span>
                  {paper.usage_mode && (
                    <span className="ud-email" style={{ display: 'block' }}>
                      {paper.usage_mode === 'practice' ? 'Practice' : 'Exam'}
                    </span>
                  )}
                </td>
                <td className="ud-cell-status">
                  <span className={`ud-status lib-is-${paper.status}`}>
                    {paper.status
                      ? paper.status[0].toUpperCase() + paper.status.slice(1)
                      : 'Unavailable'}
                  </span>
                </td>
                <td className="ud-cell-status">
                  <ChecksBadge
                    validation={paper.validation}
                    onClick={() => onAction('details', paper)}
                  />
                </td>
                <td className="ud-cell-batch">
                  {audioLabel(paper.audio_seconds, hasListeningModule(paper))}
                </td>
                <td className="ud-cell-batch">
                  {Number(paper.session_count || 0) === 0 && Number(paper.attempt_count || 0) === 0 ? (
                    <span className="ud-muted">Unused</span>
                  ) : (
                    <span>
                      {Number(paper.session_count || 0)} session(s) · {Number(paper.attempt_count || 0)} attempt(s)
                    </span>
                  )}
                </td>
                <td className="ud-cell-batch">{dateLabel(paper.updated_at)}</td>
                <td className="ud-cell-actions">
                  <RowMenu label={paper.name || paper.id} disabled={busy} items={actions(paper)} />
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      {(loading || !rows.length) && (
        <div className="ud-empty" role={loading ? 'status' : undefined}>
          <strong>
            {loading
              ? 'Loading papers…'
              : error
                ? 'Test library could not be loaded'
                : filtered
                  ? 'No paper matches these filters'
                  : 'The library is empty'}
          </strong>
          <p>
            {loading
              ? 'One moment.'
              : error
                ? 'Use Retry to load the library again.'
                : filtered
                  ? 'Try another name, package ID, level or category.'
                  : 'Upload a package to get started.'}
          </p>
        </div>
      )}
    </div>
  );
}

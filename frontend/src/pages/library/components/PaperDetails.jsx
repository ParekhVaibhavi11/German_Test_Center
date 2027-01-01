import * as libraryApi from '../api/libraryApi.js';
import React, { useEffect, useState } from 'react';
import Modal from '../../../components/common/Modal.jsx';
import { ChecksBadge } from './PapersTable.jsx';
import { audioLabel, checksOf, dateLabel, hasListeningModule, moduleLabel } from '../utils/libraryPresentation.js';

export default function LibraryDetailsDialog({ paper, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    libraryApi.fetchPaperDetails(paper.id)
      .then((result) => {
        if (!result?.paper) throw new Error('Paper details are unavailable.');
        if (active) setData(result);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [paper.id, version]);
  const details = data?.paper;
  const checks = checksOf(details?.validation);
  const durations = data?.durations || {};
  const modules = [
    ...new Set([...Object.keys(details?.validation?.modules || {}), ...Object.keys(durations)]),
  ];
  const completeDurations =
    modules.length > 0 &&
    modules.every((key) => Number.isFinite(Number(durations[key])) && Number(durations[key]) > 0);
  const integrityLabels = {
    matches: 'Matches stored hash',
    changed: 'Changed on disk since publish',
    missing: 'Package folder missing',
    unhashed: 'Not hashed (draft)',
  };
  const replacementsList = Array.isArray(data?.replacements) ? data.replacements : [];
  const facts = details
    ? [
        ['Name', details.name],
        ['Package ID', details.id],
        ['Level', details.level || 'Unavailable'],
        ['Type', details.category_name || 'Unassigned'],
        ['Usage', details.usage_mode === 'practice' ? 'Practice' : 'Exam'],
        ['Status', details.status || 'Unavailable'],
        ['Version', `v${details.content_version || 1} (${details.paper_uid || details.id})`],
        ['Created', dateLabel(details.created_at, true)],
        ['Updated', dateLabel(details.updated_at, true)],
        ['Uploaded by', details.created_by_name || 'System / Seeder'],
        ['Listening audio', audioLabel(details.audio_seconds, hasListeningModule(details))],
        [
          'Configured test duration',
          completeDurations
            ? `${modules.reduce((sum, key) => sum + Number(durations[key]), 0)} minutes`
            : 'Unavailable',
        ],
        [
          'Corrects',
          details.replaces_test_id
            ? `${details.replaces_test_id}${details.replaces_test_name ? ` (${details.replaces_test_name})` : ''}`
            : 'No replacement recorded',
        ],
        [
          'Replaced by',
          replacementsList.length
            ? replacementsList.map((r) => `${r.id} (${r.status}, v${r.content_version || 1})`).join(', ')
            : 'None (latest)',
        ],
        [
          'Package hash',
          details.package_hash ? `${String(details.package_hash).slice(0, 12)}…` : 'Not hashed yet',
        ],
        [
          'Package integrity',
          integrityLabels[details.package_integrity] || 'Unavailable',
        ],
        [
          'Used in',
          `${Number(details.session_count || 0)} session(s), ${Number(details.attempt_count || 0)} attempt(s)`,
        ],
      ]
    : [];
  return (
    <Modal open portal title={paper.name || 'Paper details'} onClose={onClose} maxWidth={620}>
      <div className="lib-details">
        {error ? (
          <div role="alert">
            <p>Could not load paper details. {error}</p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setVersion((value) => value + 1)}
            >
              Retry
            </button>
          </div>
        ) : !details ? (
          <p role="status">Loading details…</p>
        ) : (
          <>
            <dl className="lib-facts">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <h4 className="lib-sub">Modules and questions</h4>
            {modules.length ? (
              <div className="lib-module-table">
                <table>
                  <thead>
                    <tr>
                      <th>Module</th>
                      <th>Questions / tasks</th>
                      <th>Configured duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modules.map((key) => (
                      <tr key={key}>
                        <td>{moduleLabel(key)}</td>
                        <td>{details.validation?.modules?.[key]?.count ?? 'Unavailable'}</td>
                        <td>
                          {Number(durations[key]) > 0 ? `${durations[key]} minutes` : 'Unavailable'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="lib-muted">Module information is unavailable.</p>
            )}
            <h4 className="lib-sub">Checks</h4>
            <ChecksBadge validation={details.validation} />
            {details.validation?.checked_at && (
              <p className="lib-muted">Checked {dateLabel(details.validation.checked_at, true)}</p>
            )}
            {!!checks.errors.length && (
              <ul className="lib-issues is-error">
                {checks.errors.map((issue, index) => (
                  <li key={index}>
                    {typeof issue === 'string'
                      ? issue
                      : issue?.message || issue?.code || 'Validation issue'}
                  </li>
                ))}
              </ul>
            )}
            {!!checks.warnings.length && (
              <ul className="lib-issues is-warning">
                {checks.warnings.map((issue, index) => (
                  <li key={index}>
                    {typeof issue === 'string'
                      ? issue
                      : issue?.message || issue?.code || 'Validation warning'}
                  </li>
                ))}
              </ul>
            )}
            <h4 className="lib-sub">Corrections</h4>
            {Array.isArray(data.corrections) && data.corrections.length ? (
              <ul className="lib-corrections">
                {data.corrections.map((correction) => (
                  <li key={correction.id || `${correction.module}-${correction.question_id}`}>
                    <span>
                      {moduleLabel(correction.module)} · Question {correction.question_id}
                    </span>
                    <small>{dateLabel(correction.updated_at, true)}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lib-muted">No corrections recorded.</p>
            )}
          </>
        )}
        <div className="lib-dialog-actions">
          <button type="button" className="secondary-button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}

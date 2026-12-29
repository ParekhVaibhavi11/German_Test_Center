import React from 'react';
import { CheckCircle2, MinusCircle, XCircle } from 'lucide-react';

function renderResultBadge(ok, hasAnswer) {
  if (typeof ok !== 'boolean') {
    return <span style={{ color: 'var(--dark-muted, #94a3b8)', fontSize: 12 }}>Recorded</span>;
  }
  if (ok) {
    return (
      <span className="perf-q-mark is-right">
        <CheckCircle2 size={14} />
        Correct
      </span>
    );
  }
  if (!hasAnswer) {
    return (
      <span className="perf-q-mark is-empty">
        <MinusCircle size={14} />
        Empty
      </span>
    );
  }
  return (
    <span className="perf-q-mark is-wrong">
      <XCircle size={14} />
      Wrong
    </span>
  );
}

export function ObjectiveQuestionReview({ rows = [], printMode = false }) {
  if (!rows.length) {
    return (
      <div className="perf-section">
        <p className="perf-chart-note">No question detail for this module.</p>
      </div>
    );
  }

  return (
    <>
      <div className="perf-q-head">
        <div>Q</div>
        <div>Question</div>
        <div>Student answer</div>
        <div>Correct answer</div>
        <div>Result</div>
      </div>
      <div className={printMode ? '' : 'perf-q-scroll'}>
        {rows.map((row, index) => {
          const answer = row.student && String(row.student).trim() !== '' ? String(row.student) : '';
          return (
            <div className="perf-q" key={`${row.q ?? index}`}>
              <div className="perf-q-num">{row.q ?? index + 1}</div>
              <div className="perf-q-prompt">
                {row.questionText || <span style={{ color: 'var(--dark-muted, #94a3b8)' }}>—</span>}
              </div>
              <div className={`perf-q-answer${answer ? '' : ' is-blank'}`}>
                {answer || 'No answer'}
              </div>
              <div className="perf-q-correct">{row.correct || '—'}</div>
              <div>{renderResultBadge(row.ok, Boolean(answer))}</div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function WritingQuestionReview({
  writingDetails = { formRows: [], freeTextTasks: [] },
  writingQuestionMarks = [],
  feedback = '',
}) {
  const { formRows, freeTextTasks } = writingDetails;
  const hasContent =
    writingQuestionMarks.length > 0 || formRows.length > 0 || freeTextTasks.length > 0;

  return (
    <div className="perf-section">
      {writingQuestionMarks.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {writingQuestionMarks.map((qm, idx) => (
            <span key={qm.id || idx} className="portal-pill">
              {qm.label || `Q.${idx + 1}`}: {qm.score} / {qm.maxScore}
            </span>
          ))}
        </div>
      )}

      {formRows.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 800 }}>Form Answers (Teil 1)</h4>
          <div style={{ border: '1px solid var(--line-soft)', borderRadius: 12, overflow: 'hidden' }}>
            <div className="perf-q-head">
              <div>Q</div>
              <div>Field</div>
              <div>Student answer</div>
              <div>Correct answer</div>
              <div>Result</div>
            </div>
            {formRows.map((row) => (
              <div className="perf-q" key={`writing-form-${row.q}`}>
                <div className="perf-q-num">{row.q}</div>
                <div className="perf-q-prompt">{row.label}</div>
                <div className={`perf-q-answer${row.given ? '' : ' is-blank'}`}>
                  {row.given || 'No answer'}
                </div>
                <div className="perf-q-correct">{row.correct || '—'}</div>
                <div>{renderResultBadge(row.ok, Boolean(row.given && String(row.given).trim() !== ''))}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {freeTextTasks.map((task) => (
        <article className="perf-essay" key={task.id}>
          <h5>{task.title}</h5>
          <p className="perf-essay-body">
            {task.text ? task.text : 'No response submitted.'}
          </p>
        </article>
      ))}

      {!hasContent && (
        <p className="perf-chart-note">No writing responses recorded for this attempt.</p>
      )}

      <article className="perf-essay">
        <h5>Teacher feedback</h5>
        <p className="perf-essay-body">
          {feedback || 'Pending — writing evaluation will be updated after teacher review.'}
        </p>
      </article>
    </div>
  );
}

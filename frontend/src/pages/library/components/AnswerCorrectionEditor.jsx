import React from 'react';
import { ArrowDown, ArrowUp, Info, Plus, Trash2 } from 'lucide-react';
import { dateLabel } from '../utils/libraryPresentation.js';
import {
  extractChoiceOptions,
  extractMatchingOptions,
  extractOrderingOptions,
  extractWordBankOptions,
  formatAnswerSummary,
} from '../utils/correctionEditor.js';

function VariantListEditor({ variants, onChange, labelPrefix = 'Accepted answer' }) {
  const safeList = variants.length ? variants : [''];

  const handleItemChange = (idx, value) => {
    const next = [...safeList];
    next[idx] = value;
    onChange(next);
  };

  const handleAdd = () => {
    onChange([...safeList, '']);
  };

  const handleRemove = (idx) => {
    if (safeList.length <= 1) return;
    onChange(safeList.filter((_, i) => i !== idx));
  };

  return (
    <div className="cqm-variants-list">
      {safeList.map((val, idx) => (
        <div key={idx} className="cqm-variant-row">
          <input
            type="text"
            className="auth-input cqm-variant-input"
            value={val}
            placeholder={`${labelPrefix} ${idx + 1}`}
            aria-label={`${labelPrefix} ${idx + 1}`}
            onChange={(e) => handleItemChange(idx, e.target.value)}
          />
          {safeList.length > 1 && (
            <button
              type="button"
              className="cqm-icon-btn"
              onClick={() => handleRemove(idx)}
              aria-label={`Remove variant ${idx + 1}`}
              title="Remove variant"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      ))}
      <button type="button" className="cqm-add-variant-btn" onClick={handleAdd}>
        <Plus size={14} />
        <span>Add accepted answer</span>
      </button>
    </div>
  );
}

export default function AnswerCorrectionEditor({
  question,
  originalEntry,
  effectiveEntry,
  correctionRecord = null,
  editorState,
  onChangeState,
}) {
  if (!question || !editorState) return null;

  if (editorState.mode === 'wordSearch') {
    return (
      <div className="cqm-notice" role="note">
        <Info size={16} />
        <span>
          Word Search answers are configured at the package level and cannot be overridden per question.
        </span>
      </div>
    );
  }

  if (editorState.mode === 'writing') {
    return null;
  }

  const renderEditorControls = () => {
    if (editorState.mode === 'choice') {
      const options = extractChoiceOptions(question.block);
      const selectedSet = new Set(editorState.selectedKeys || []);

      const toggleKey = (key) => {
        if (editorState.multi) {
          const next = selectedSet.has(key)
            ? (editorState.selectedKeys || []).filter((k) => k !== key)
            : [...(editorState.selectedKeys || []), key];
          onChangeState({ ...editorState, selectedKeys: next });
        } else {
          onChangeState({ ...editorState, selectedKeys: [key] });
        }
      };

      return (
        <div className="cqm-editor-group">
          <div className="cqm-editor-head-row">
            <span className="cqm-editor-label">Select accepted option</span>
            <label className="cqm-multi-toggle">
              <input
                type="checkbox"
                checked={Boolean(editorState.multi)}
                onChange={(e) => {
                  const multi = e.target.checked;
                  const keys = editorState.selectedKeys || [];
                  onChangeState({
                    ...editorState,
                    multi,
                    selectedKeys: multi ? keys : keys.slice(0, 1),
                  });
                }}
              />
              <span>Allow multiple accepted options</span>
            </label>
          </div>
          <div className="cqm-choice-editor-grid">
            {options.map((opt) => {
              const checked = selectedSet.has(opt.key);
              return (
                <label
                  key={opt.key}
                  className={`cqm-choice-option${checked ? ' is-selected' : ''}`}
                >
                  <input
                    type={editorState.multi ? 'checkbox' : 'radio'}
                    name={`cqm-choice-${question.q}`}
                    checked={checked}
                    onChange={() => toggleKey(opt.key)}
                  />
                  <span className="cqm-choice-key">{opt.key}</span>
                  {opt.image && (
                    <img src={opt.image} alt={opt.label} className="cqm-choice-thumb" />
                  )}
                  <span className="cqm-choice-text">{opt.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      );
    }

    if (
      editorState.mode === 'ordering' ||
      editorState.mode === 'matching' ||
      editorState.mode === 'wordBank'
    ) {
      const options =
        editorState.mode === 'ordering'
          ? extractOrderingOptions(question.block)
          : editorState.mode === 'matching'
            ? extractMatchingOptions(question.block)
            : extractWordBankOptions(question.block);

      return (
        <div className="cqm-editor-group">
          <label className="cqm-editor-label" htmlFor={`cqm-select-${question.q}`}>
            Corrected answer
          </label>
          <select
            id={`cqm-select-${question.q}`}
            className="auth-input"
            value={editorState.selectedKey || ''}
            onChange={(e) => onChangeState({ ...editorState, selectedKey: e.target.value })}
          >
            <option value="">Select an answer...</option>
            {options.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.key === opt.label ? opt.label : `${opt.key} — ${opt.label}`}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (editorState.mode === 'sequence') {
      const order = editorState.order || [];
      const itemMap = new Map(
        (question.block?.items || []).map((item) => [String(item?.id), item?.text || item?.id])
      );

      const moveItem = (idx, dir) => {
        const target = idx + dir;
        if (target < 0 || target >= order.length) return;
        const next = [...order];
        [next[idx], next[target]] = [next[target], next[idx]];
        onChangeState({ ...editorState, order: next });
      };

      return (
        <div className="cqm-editor-group">
          <span className="cqm-editor-label">Correct dialogue order</span>
          <div className="cqm-sequence-list">
            {order.map((itemId, idx) => (
              <div key={itemId} className="cqm-sequence-row">
                <span className="cqm-sequence-pos">{idx + 1}.</span>
                <span className="cqm-sequence-id">{itemId}</span>
                <span className="cqm-sequence-text">{itemMap.get(String(itemId)) || ''}</span>
                <div className="cqm-sequence-actions">
                  <button
                    type="button"
                    className="cqm-icon-btn"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label={`Move ${itemId} up`}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="cqm-icon-btn"
                    disabled={idx === order.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label={`Move ${itemId} down`}
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (editorState.mode === 'parts') {
      const parts = editorState.parts || [];
      return (
        <div className="cqm-editor-group">
          <span className="cqm-editor-label">Accepted answers per part</span>
          <div className="cqm-parts-editor-list">
            {parts.map((partVariants, pIdx) => (
              <div key={pIdx} className="cqm-part-editor-card">
                <strong className="cqm-part-editor-title">Blank {pIdx + 1}</strong>
                <VariantListEditor
                  variants={partVariants}
                  labelPrefix={`Blank ${pIdx + 1} answer`}
                  onChange={(nextList) => {
                    const nextParts = [...parts];
                    nextParts[pIdx] = nextList;
                    onChangeState({ ...editorState, parts: nextParts });
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="cqm-editor-group">
        <span className="cqm-editor-label">Accepted answers</span>
        <VariantListEditor
          variants={editorState.variants || ['']}
          onChange={(nextVariants) => onChangeState({ ...editorState, variants: nextVariants })}
        />
      </div>
    );
  };

  const marks =
    originalEntry && typeof originalEntry === 'object' && !Array.isArray(originalEntry) && originalEntry.marks != null
      ? originalEntry.marks
      : 1;

  return (
    <div className="cqm-editor-card">
      <div className="cqm-comparison-grid">
        <div className="cqm-comparison-item">
          <span className="cqm-answer-label">Original answer</span>
          <code className="cqm-answer-code">{formatAnswerSummary(originalEntry)}</code>
        </div>
        <div className="cqm-comparison-item">
          <span className="cqm-answer-label">
            {correctionRecord ? 'Corrected answer' : 'Current answer'}
          </span>
          <code className={`cqm-answer-code${correctionRecord ? ' is-corrected' : ''}`}>
            {formatAnswerSummary(effectiveEntry)}
          </code>
          {correctionRecord && (
            <span className="cqm-correction-meta">
              {correctionRecord.updated_by_name ? `By ${correctionRecord.updated_by_name}` : 'Saved'}
              {correctionRecord.updated_at ? ` · ${dateLabel(correctionRecord.updated_at, true)}` : ''}
            </span>
          )}
        </div>
        <div className="cqm-comparison-item">
          <span className="cqm-answer-label">Marks</span>
          <span className="cqm-marks-pill">{marks} {Number(marks) === 1 ? 'mark' : 'marks'}</span>
        </div>
      </div>

      {renderEditorControls()}
    </div>
  );
}

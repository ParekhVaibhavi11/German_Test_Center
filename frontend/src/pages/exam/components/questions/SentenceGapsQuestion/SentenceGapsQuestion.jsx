import React from 'react';
import { FlagButton } from '../shared/FlagButton.jsx';

export function SentenceGapsQuestion({ block, answers = {}, setAnswer = () => {} }) {
  const sentences = block.sentences || [];
  return (
    <div className="sentence-gaps-container">
      {block.instructionBanner && (
        <div className="sentence-gaps-banner">{block.instructionBanner}</div>
      )}
      <div className="sentence-gaps-card">
        {block.cardTitle && <h3 className="sentence-gaps-card-title">{block.cardTitle}</h3>}
        <div className="sentence-gaps-body">
          {sentences.map((sent, sIdx) => {
            if (sent.isSpacer) {
              return <div className="sentence-gap-spacer" key={sIdx} />;
            }
            return (
              <div className="sentence-gap-line" key={sIdx}>
                {(sent.segments || []).map((seg, segIdx) => {
                  if (seg.text !== undefined && seg.q === undefined) {
                    return (
                      <span key={segIdx} className="sentence-gap-plain-text">
                        {seg.text}
                      </span>
                    );
                  }
                  const isReadonly = Boolean(seg.disabled || seg.readonly);
                  const val = isReadonly ? seg.value || '' : answers[seg.q] || '';
                  return (
                    <span
                      key={segIdx}
                      className={`sentence-gap-inline-wrapper ${isReadonly ? 'is-example-gap' : ''}`}
                      id={seg.q ? `q-${seg.q}` : undefined}
                    >
                      {seg.q !== undefined && <span className="sentence-gap-badge">{seg.q}</span>}
                      {seg.q !== undefined && !isReadonly && <FlagButton q={seg.q} />}
                      {seg.prefix && <span className="sentence-gap-prefix">{seg.prefix}</span>}
                      <input
                        type="text"
                        className={`text-input-answer sentence-gap-underline-input ${isReadonly ? 'disabled-gap' : ''}`}
                        value={val}
                        onChange={(e) => !isReadonly && setAnswer(seg.q, e.target.value)}
                        placeholder={seg.placeholder || ''}
                        autoComplete="off"
                        disabled={isReadonly}
                      />
                      {seg.suffix && <span className="sentence-gap-suffix">{seg.suffix}</span>}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

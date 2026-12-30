import React, { useMemo } from 'react';

export function WordSearchQuestion({ block, answers = {}, setAnswer = () => {}, example = false }) {
  const currentAnswers = useMemo(() => {
    const raw = example ? block.acceptedAnswers : answers[block.q] || [];
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object') return Object.values(raw);
    if (typeof raw === 'string') return raw.split(/[,;\n]+/);
    return [];
  }, [answers, block.q, block.acceptedAnswers, example]);

  const slotsCount = block.answerSlots || 12;
  const rows = block.gridRows?.length ? block.gridRows : block.grid || [];
  const columns = Math.max(0, ...rows.map((row) => row.length));

  const handleSlotChange = (index, value) => {
    const next = [...currentAnswers];
    while (next.length < slotsCount) next.push('');
    next[index] = value;
    setAnswer(block.q, next);
  };

  const filledCount = currentAnswers.filter((w) => String(w).trim().length > 0).length;

  return (
    <div
      className={`question-card word-search-question-card ${example ? 'example-card' : ''}`}
      id={example ? undefined : `q-${block.q}`}
    >
      <div className="word-search-header">
        <p>
          <strong>{example ? 'Beispiel 0' : `${block.q}.`}</strong> {block.prompt}
        </p>
        <span className="word-search-counter">
          {filledCount} / {slotsCount} Wörter
        </span>
      </div>

      {columns > 0 && (
        <div className="word-search-grid-container">
          <div className="word-search-grid-title">Buchstabengitter</div>
          <div
            className="word-search-grid"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {rows.map((rowStr, rIdx) =>
              rowStr.split('').map((char, cIdx) => (
                <div
                  key={`${rIdx}-${cIdx}`}
                  className="word-search-cell"
                  style={{ gridRow: rIdx + 1, gridColumn: cIdx + 1 }}
                >
                  {char}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <div className="word-search-slots-section">
        <label className="word-search-slots-label">
          Tragen Sie hier die gefundenen Wörter ein:
        </label>
        <div className="word-search-slots-grid">
          {Array.from({ length: slotsCount }).map((_, index) => (
            <div key={index} className="word-search-slot-field">
              <span className="slot-number">{index + 1}.</span>
              <input
                type="text"
                className="word-search-slot-input"
                value={currentAnswers[index] || ''}
                onChange={(event) => handleSlotChange(index, event.target.value)}
                placeholder={`Wort ${index + 1}`}
                autoComplete="off"
                disabled={example}
              />
            </div>
          ))}
        </div>
      </div>
      {example && <span className="example-label">Beispiel</span>}
    </div>
  );
}

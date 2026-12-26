import React, { useMemo } from 'react';

export function CrosswordQuestion({ block, answers = {}, setAnswer = () => {} }) {
  const entries = block.entries || [];
  const cells = useMemo(() => {
    const next = new Map();
    entries.forEach((entry) => {
      for (let index = 0; index < entry.length; index += 1) {
        const row = entry.row + (entry.direction === 'down' ? index : 0);
        const column = entry.column + (entry.direction === 'across' ? index : 0);
        const key = `${row}-${column}`;
        const cell = next.get(key) || { row, column, entries: [], number: null };
        cell.entries.push({ entry, index });
        if (index === 0) cell.number = entry.q;
        next.set(key, cell);
      }
    });
    return next;
  }, [entries]);

  const cellValue = (cell) => {
    for (const { entry, index } of cell.entries) {
      const value = String(answers[entry.q] || '')[index];
      if (value && value !== ' ') return value.toUpperCase();
    }
    return '';
  };

  const updateCell = (cell, value) => {
    const letter = Array.from(value).slice(-1)[0]?.toUpperCase() || '';
    cell.entries.forEach(({ entry, index }) => {
      const characters = Array.from(
        { length: entry.length },
        (_, position) => String(answers[entry.q] || '')[position] || ' '
      );
      characters[index] = letter;
      setAnswer(entry.q, characters.join(''));
    });
  };

  const completed = entries.filter(
    (entry) => String(answers[entry.q] || '').replace(/\s/g, '').length === entry.length
  ).length;

  return (
    <div className="question-card crossword-question-card">
      <div className="crossword-header">
        <p>
          <strong>{block.prompt}</strong>
        </p>
        <span className="word-search-counter">
          {completed} / {entries.length} Wörter
        </span>
      </div>
      <div className="crossword-grid-wrap">
        <div
          className="crossword-grid"
          style={{ gridTemplateColumns: `repeat(${block.columns}, minmax(0, 1fr))` }}
          aria-label="Interaktives Kreuzworträtsel"
        >
          {Array.from({ length: block.rows * block.columns }).map((_, position) => {
            const row = Math.floor(position / block.columns);
            const column = position % block.columns;
            const cell = cells.get(`${row}-${column}`);
            if (!cell)
              return (
                <div className="crossword-empty-cell" key={`${row}-${column}`} aria-hidden="true" />
              );
            return (
              <label className="crossword-cell" key={`${row}-${column}`}>
                {cell.number && <span className="crossword-number">{cell.number}</span>}
                <input
                  type="text"
                  inputMode="text"
                  maxLength="1"
                  value={cellValue(cell)}
                  onChange={(event) => updateCell(cell, event.target.value)}
                  aria-label={`Kreuzworträtsel Feld ${row + 1}, ${column + 1}`}
                  autoComplete="off"
                />
              </label>
            );
          })}
        </div>
      </div>
      <ol className="crossword-clues">
        {entries.map((entry) => (
          <li key={entry.q} id={`q-${entry.q}`}>
            <strong>{entry.q}.</strong> {entry.clue}
          </li>
        ))}
      </ol>
    </div>
  );
}

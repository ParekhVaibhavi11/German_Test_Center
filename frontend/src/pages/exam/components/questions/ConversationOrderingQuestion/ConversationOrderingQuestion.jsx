import React from 'react';

export function ConversationOrderingQuestion({
  block,
  answers = {},
  setAnswer = () => {},
  started = false,
  finished = false,
  onAudioEnded = () => {},
  AudioPlayerComponent = null,
}) {
  const items = block.items || [];
  const perItem = items.some((item) => item.q != null);
  const existing = Array.isArray(answers[block.q]) ? answers[block.q] : [];
  const positionFor = (id) => {
    if (perItem) {
      const item = items.find((entry) => entry.id === id);
      if (item?.example) return String(item.position);
      return typeof answers[item?.q] === 'string' ? answers[item.q] : '';
    }
    const index = existing.indexOf(id);
    return index === -1 ? '' : String(index + 1);
  };

  const setPosition = (id, position) => {
    if (perItem) {
      const item = items.find((entry) => entry.id === id);
      if (!item || item.example) return;
      if (position) {
        items.forEach((other) => {
          if (other.q != null && other.id !== id && answers[other.q] === position)
            setAnswer(other.q, '');
        });
      }
      setAnswer(item.q, position);
      return;
    }
    const ordered = Array(items.length).fill(null);
    items.forEach((item) => {
      const currentPos = item.id === id ? position : positionFor(item.id);
      const positionIndex = Number(currentPos) - 1;
      if (
        currentPos &&
        positionIndex >= 0 &&
        positionIndex < ordered.length &&
        ordered[positionIndex] == null
      ) {
        ordered[positionIndex] = item.id;
      }
    });
    setAnswer(block.q, ordered);
  };

  const columns = block.columns || 1;
  const examplePositions = new Set(
    items.filter((item) => item.example).map((item) => String(item.position))
  );
  const positionOptions = items
    .map((_, index) => String(index + 1))
    .filter((position) => !perItem || !examplePositions.has(position));

  const renderItem = (item) => (
    <div
      className={`conversation-ordering-item ${item.speaker ? `speaker-${item.speaker}` : ''} ${item.example ? 'example-item' : ''}`}
      key={item.id}
      id={item.q != null ? `q-${item.q}` : undefined}
    >
      {item.speaker && (
        <span
          className={`dialog-speech-bubble bubble-${item.speaker}`}
          title={item.speakerName || item.speaker}
          aria-hidden="true"
        />
      )}
      {perItem && <span className="ordering-item-qnum">{item.example ? '' : `${item.q}.`}</span>}
      <select
        value={positionFor(item.id)}
        onChange={(event) => setPosition(item.id, event.target.value)}
        disabled={Boolean(item.example)}
        aria-label={`Position für: ${item.text}`}
      >
        <option value="">__</option>
        {item.example && <option value={String(item.position)}>{item.position}</option>}
        {positionOptions.map((position) => (
          <option key={position} value={position}>
            {position}
          </option>
        ))}
      </select>
      <span className="ordering-item-text">{item.text}</span>
      {item.example && <span className="matching-tag">Beispiel</span>}
    </div>
  );

  return (
    <div
      className={`question-card conversation-ordering-card ${columns === 2 ? 'two-column-dialog' : ''}`}
      id={perItem ? undefined : `q-${block.q}`}
    >
      <p>
        {!perItem && <strong>{block.q}. </strong>}
        {block.title || 'Gespräch'}
      </p>
      {block.audio && AudioPlayerComponent && (
        <AudioPlayerComponent
          key={block.audio}
          src={block.audio}
          started={started}
          finished={finished}
          onEnded={onAudioEnded}
        />
      )}
      {columns === 2 ? (
        <div className="ordering-two-columns">
          <div className="ordering-column ordering-column-left">
            {items.filter((item) => item.column !== 'right').map(renderItem)}
          </div>
          <div className="ordering-column ordering-column-right">
            {items.filter((item) => item.column === 'right').map(renderItem)}
          </div>
        </div>
      ) : (
        <div className="conversation-ordering-list">{items.map(renderItem)}</div>
      )}
    </div>
  );
}

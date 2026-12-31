import React from 'react';

export function WritingPart2({ task, value, setValue, divider, readOnly = false }) {
  if (!task) return null;
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <section className="german-writing-task letter-writing-task">
      <div id="writing-prompt" className="writing-prompt german-writing-prompt">
        <h2>{task.title}</h2>
        {task.context && <p className="source-email-card">{task.context}</p>}
        {task.instruction && <p>{task.instruction}</p>}
        {task.sourceEmail && (
          <div className="source-email-card">
            <div className="source-email-header">Von: {task.sourceEmail.from}</div>
            <div className="source-email-body">{task.sourceEmail.text}</div>
          </div>
        )}
        {task.points && Array.isArray(task.points) && (
          <ul>
            {task.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        )}
        {task.writingHelp && Array.isArray(task.writingHelp) && task.writingHelp.length > 0 && (
          <div style={{ marginTop: '10px' }}>
            <strong>Schreibhilfe:</strong>
            <ul>
              {task.writingHelp.map((help) => (
                <li key={help}>{help}</li>
              ))}
            </ul>
          </div>
        )}
        {task.example && (
          <p className="instruction-example" style={{ marginTop: '8px', color: 'var(--text-secondary)' }}>
            <strong>Beispiel:</strong>{' '}
            {typeof task.example === 'object'
              ? [task.example.prompt, task.example.answer].filter(Boolean).join(' → ')
              : task.example}
          </p>
        )}
        {task.closingInstruction && <p>{task.closingInstruction}</p>}
      </div>
      {divider}
      <div className="letter-response" id="writing-response">
        <small className="writing-word-count">Word count: {wordCount}</small>
        <textarea
          readOnly={readOnly}
          aria-label={task.title}
          className="german-letter-textarea"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          spellCheck="false"
          placeholder="Type your answer here..."
        />
      </div>
    </section>
  );
}

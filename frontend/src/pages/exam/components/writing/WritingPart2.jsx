import React from 'react';

export function WritingPart2({ task, value, setValue }) {
  if (!task) return null;
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <section className="german-writing-task letter-writing-task">
      <div className="writing-prompt german-writing-prompt">
        <p className="panel-kicker">{task.title}</p>
        <h2>{task.title}</h2>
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
        {task.closingInstruction && <p>{task.closingInstruction}</p>}
        <small className="interaction-note">Word count: {wordCount}</small>
      </div>
      <textarea
        className="german-letter-textarea"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        spellCheck="false"
        placeholder="Type your answer here..."
      />
    </section>
  );
}

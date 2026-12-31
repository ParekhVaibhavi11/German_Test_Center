import React, { useState } from 'react';
import { PaperIntro, useActiveTab } from '../toolbar/ExamChrome.jsx';
import { WritingPart1 } from './WritingPart1.jsx';
import { StructuredWritingPart } from './StructuredWritingPart.jsx';
import { WritingPart2 } from './WritingPart2.jsx';
import { ReadingDivider } from '../runner/ReadingControls.jsx';
import './writing-layout.css';

function letterValue(responses, taskId, index) {
  if (typeof responses.letters?.[taskId] === 'string') return responses.letters[taskId];
  if (index !== 0 || Object.keys(responses.letters || {}).length) return '';
  return typeof responses.part2 === 'string'
    ? responses.part2
    : typeof responses.part1 === 'string'
      ? responses.part1
      : '';
}

export function WritingWorkspace({
  test,
  active,
  setActive,
  responses,
  updatePart1,
  updateLetter,
  readOnly = false,
  feedback,
}) {
  const activeTab = useActiveTab(active);
  const [width, setWidth] = useState(48);
  const divider = (
    <ReadingDivider
      width={width}
      onChange={setWidth}
      controls="writing-prompt"
      label="Prompt width"
    />
  );
  return (
    <>
      {test.tasks.length > 1 && (
        <nav className="writing-tabs cbt-parts" aria-label="Writing tasks">
          {test.tasks.map((task, index) => {
            const rawFields = task.rows || task.items || task.questions;
            const fields = rawFields?.filter((item) => (item.q ?? item.id) != null);
            const answered = fields
              ? fields.filter((item) => String(responses.part1?.[item.q ?? item.id] ?? '').trim()).length
              : Number(!!letterValue(responses, task.id || `task_${index}`, index).trim());
            return (
              <button
                type="button"
                key={task.id || index}
                title={task.title}
                aria-current={index === active ? 'step' : undefined}
                ref={active === index ? activeTab : null}
                onClick={() => setActive(index)}
              >
                <strong>
                  Task {index + 1}{' '}
                  <small>
                    {answered}/{fields?.length ?? 1}
                  </small>
                </strong>
              </button>
            );
          })}
        </nav>
      )}
      <main key={active} className="german-writing-grid" style={{ '--prompt-width': `${width}%` }}>
        <PaperIntro test={test} />
        {feedback && (
          <details className="writing-feedback">
            <summary>Teacher feedback</summary>
            <p>{feedback}</p>
          </details>
        )}
        {(test.tasks || []).map((task, index) => {
          if (index !== active) return null;
          if (task.type === 'form' || task.rows) {
            return (
              <WritingPart1
                divider={divider}
                readOnly={readOnly}
                key={task.id || index}
                task={task}
                answers={responses.part1 || {}}
                setAnswer={updatePart1}
              />
            );
          }
          if (task.type === 'structuredWriting' || task.items || task.questions) {
            return (
              <StructuredWritingPart
                divider={divider}
                readOnly={readOnly}
                key={task.id || index}
                task={task}
                answers={responses.part1 || {}}
                setAnswer={updatePart1}
              />
            );
          }
          if (
            task.type === 'letter' ||
            task.type === 'email' ||
            task.type === 'writingText' ||
            task.points ||
            task.sourceEmail
          ) {
            const taskId = task.id || `task_${index}`;
            const taskValue = letterValue(responses, taskId, index);
            return (
              <WritingPart2
                divider={divider}
                readOnly={readOnly}
                key={taskId}
                task={task}
                value={taskValue}
                setValue={(val) => updateLetter?.(taskId, val)}
              />
            );
          }
          return null;
        })}
      </main>
    </>
  );
}

export function WritingNavigation({ test, active, setActive }) {
  return (
    <span className="cbt-task-count">
      Task {active + 1} of {test.tasks.length}
      <button
        className="writing-jump"
        type="button"
        onClick={() =>
          document.getElementById('writing-prompt')?.scrollIntoView({ block: 'start' })
        }
      >
        Prompt
      </button>
      <button
        className="writing-jump"
        type="button"
        onClick={() =>
          document.getElementById('writing-response')?.scrollIntoView({ block: 'start' })
        }
      >
        Answer
      </button>
      {active > 0 && (
        <button type="button" onClick={() => setActive(active - 1)}>
          Previous task
        </button>
      )}
      {active + 1 < test.tasks.length && (
        <button type="button" onClick={() => setActive(active + 1)}>
          Next task
        </button>
      )}
    </span>
  );
}

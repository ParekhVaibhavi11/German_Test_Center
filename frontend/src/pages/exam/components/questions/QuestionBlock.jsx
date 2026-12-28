import React from 'react';
import { QUESTION_REGISTRY } from './questionRegistry.js';

export function QuestionBlock({
  block,
  answers,
  setAnswer,
  currentAudioSrc = null,
  playedAudioSrcs,
  onAudioEnded = () => {},
  AudioPlayerComponent = null,
  GuidanceBannerComponent = null,
}) {
  const entry = QUESTION_REGISTRY[block.type];
  if (!entry?.component) return <p role="alert">Unsupported question type: {block.type}</p>;

  const Component = entry.component;

  if (block.type === 'instructionBlock') {
    return <Component block={block} GuidanceBannerComponent={GuidanceBannerComponent} />;
  }

  if (block.type === 'sectionLabel') {
    return <Component block={block} />;
  }

  if (block.type === 'conversationOrdering') {
    return (
      <Component
        block={block}
        answers={answers}
        setAnswer={setAnswer}
        started={Boolean(block.audio) && block.audio === currentAudioSrc}
        finished={Boolean(block.audio) && Boolean(playedAudioSrcs?.has(block.audio))}
        onAudioEnded={() => onAudioEnded(block.audio)}
        AudioPlayerComponent={AudioPlayerComponent}
      />
    );
  }

  return (
    <Component block={block} answers={answers} setAnswer={setAnswer} example={entry.isExample} />
  );
}

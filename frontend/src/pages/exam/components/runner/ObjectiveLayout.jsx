import React, { useState } from 'react';
import { PaperIntro } from '../toolbar/ExamChrome.jsx';
import { GuidanceBanner } from '../banners/GuidanceBanner.jsx';
import { SectionMeta, hasInputBlanks } from '../toolbar/SectionMeta.jsx';
import { PassagePanel } from './PassagePanel.jsx';
import { ReadingDivider, ReadingLinks } from './ReadingControls.jsx';
import './grammar.css';

export function ObjectiveLayout({ test, active, children }) {
  const section = test.sections[active];
  const perTaskAudio = test.type === 'listening' && test.audioMode === 'perTask';
  const [passageWidth, setPassageWidth] = useState(48);
  const reading = test.type === 'reading';
  const grammar = test.type === 'grammar';
  const hasDocuments = Array.isArray(section?.documents) && section.documents.length > 0;
  const embeddedReading =
    reading &&
    !hasDocuments &&
    section.blocks.some((block) => block.type === 'noticeChoice' || block.type === 'sourceChoice');
  const singleColumn =
    test.type === 'listening' || embeddedReading || (test.type === 'grammar' && !hasDocuments);
  const split = !singleColumn && (reading || grammar);
  return (
    <main
      key={active}
      data-reading={reading || split || undefined}
      data-grammar={grammar || undefined}
      style={split ? { '--passage-width': `${passageWidth}%` } : undefined}
      className={`exam-content ${singleColumn ? 'single-column-layout' : ''} ${test.type === 'listening' ? 'listening-layout' : ''} ${perTaskAudio ? 'per-task-audio' : ''}`}
    >
      {singleColumn ? (
        <section className="question-panel">
          <div className="section-intro">
            <PaperIntro test={test} />
            <SectionMeta section={section} />
          </div>
          {children}
        </section>
      ) : (
        <>
          {split && <ReadingLinks moduleName={grammar ? 'Grammar' : 'Reading'} />}
          <PassagePanel section={section} test={test} />
          {split && <ReadingDivider width={passageWidth} onChange={setPassageWidth} />}
          <section
            className="question-panel"
            id={split ? 'reading-questions' : undefined}
            tabIndex={split ? -1 : undefined}
            aria-label={split ? 'Questions' : undefined}
          >
            {hasInputBlanks(section) &&
              !section.blocks?.some((b) => b.type === 'instructionBlock' && b.guidance) && (
                <GuidanceBanner section={section} />
              )}
            {children}
          </section>
        </>
      )}
    </main>
  );
}

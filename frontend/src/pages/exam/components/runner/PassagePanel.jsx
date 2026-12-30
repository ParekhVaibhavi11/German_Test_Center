import { PaperIntro } from '../toolbar/ExamChrome.jsx';
import React from 'react';
import { SectionMeta } from '../toolbar/SectionMeta.jsx';

export function PassagePanel({ section, test }) {
  return (
    <aside className="passage-panel german-passage-panel">
      {test && <PaperIntro test={test} />}
      <SectionMeta section={section} showGuidance={false} />
    </aside>
  );
}

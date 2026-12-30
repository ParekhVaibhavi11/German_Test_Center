import { PaperIntro } from '../toolbar/ExamChrome.jsx';
import React from 'react';
import { SectionMeta } from '../toolbar/SectionMeta.jsx';

export function PassagePanel({ section, test }) {
  return (
    <aside className="passage-panel german-passage-panel" id="reading-passage" tabIndex={-1}>
      {test && <PaperIntro test={test} />}
      <SectionMeta section={section} showGuidance={false} reading={test?.type === 'reading'} />
    </aside>
  );
}

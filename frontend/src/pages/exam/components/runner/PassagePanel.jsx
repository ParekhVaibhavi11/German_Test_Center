import React from 'react';
import { SectionMeta } from '../toolbar/SectionMeta.jsx';

export function PassagePanel({ section }) {
  return (
    <aside className="passage-panel german-passage-panel">
      <SectionMeta section={section} showGuidance={false} />
    </aside>
  );
}

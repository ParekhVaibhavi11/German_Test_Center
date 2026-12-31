import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PRACTICE_SECTIONS } from '../constants.js';
import { usePracticeSummary } from '../hooks/usePracticeSummary.js';
import { PracticeDetail } from './PracticeDetail.jsx';
import { PracticeModulePage, PracticeModules } from './PracticeModulePages.jsx';

export function PracticeHistoryView({
  role = 'student',
  student = null,
  onBack = null,
  onResume = null,
  onRetake = null,
  busy = false,
  initialSection = null,
}) {
  const staff = role !== 'student';
  const summary = usePracticeSummary(student?.id || null);
  const [sectionKey, setSectionKey] = useState(initialSection);
  const [openKey, setOpenKey] = useState(null);
  const [openReview, setOpenReview] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const root = useRef(null);
  const moved = useRef(false);

  const groups = summary.groups;
  const latestScores = useMemo(
    () => new Map(groups.map((g) => [g.key, g.latestOverall])),
    [groups]
  );
  const bySection = useMemo(
    () =>
      Object.fromEntries(
        PRACTICE_SECTIONS.map(({ key }) => [key, groups.filter((group) => group.kind === key)])
      ),
    [groups]
  );

  useEffect(() => {
    if (!moved.current) {
      moved.current = true;
      return;
    }
    root.current?.scrollIntoView?.({ block: 'start' });
  }, [sectionKey, openKey]);

  if (summary.error) {
    return (
      <div className="perf perf-ph">
        <div className="perf-ph-empty">
          <strong>Practice history could not be loaded</strong>
          <p>{summary.error}</p>
        </div>
      </div>
    );
  }

  if (summary.loading) {
    return (
      <div className="perf perf-ph">
        <div className="perf-ph-empty">
          <strong>Loading practice history…</strong>
          <p>One moment.</p>
        </div>
      </div>
    );
  }

  const section = PRACTICE_SECTIONS.find(({ key }) => key === sectionKey);
  const open = section && groups.find((group) => group.key === openKey);
  const subject = student ? student.name || student.studentName || student.username : null;

  if (open) {
    return (
      <PracticeDetail
        key={open.key}
        group={open}
        section={section}
        staff={staff}
        onRefresh={summary.reload}
        onBack={() => setOpenKey(null)}
        rootRef={root}
        initialReview={openReview}
      />
    );
  }

  if (section) {
    return (
      <PracticeModulePage
        section={section}
        subject={subject}
        groups={bySection[section.key] || []}
        latestScores={latestScores}
        staff={staff}
        busy={busy}
        query={query}
        page={page}
        onQuery={(value) => {
          setQuery(value);
          setPage(1);
        }}
        onPage={setPage}
        onBack={() => {
          setSectionKey(null);
          setOpenKey(null);
        }}
        onOpen={(key, review = false) => {
          setOpenReview(review);
          setOpenKey(key);
        }}
        onResume={onResume}
        onRetake={onRetake}
        rootRef={root}
      />
    );
  }

  return (
    <PracticeModules
      staff={staff}
      subject={subject}
      bySection={bySection}
      onChoose={(key) => {
        setQuery('');
        setPage(1);
        setSectionKey(key);
      }}
      onBack={onBack}
      rootRef={root}
    />
  );
}

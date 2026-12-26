import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList, FileSpreadsheet, Users2 } from 'lucide-react';
import { MODULES, dateTimeText, percentage } from '../../../components/performanceModel.js';
import { ModuleCell } from '../../results/components/ModuleCell.jsx';
import { exportToCsv } from '../../../utils/exportCsv.js';
import { Pager, SearchBox } from './DirectoryControls.jsx';
import { matches } from '../utils/resultDisplay.js';
import { PRACTICE_PAGE_SIZE as PAGE_SIZE } from '../../../components/portalModel.js';

function extractStudentModules(student) {
  const responses = student.responses_json || {};
  return {
    listening: responses.listening || null,
    reading: responses.reading || null,
    grammar: responses.grammar || null,
    writing:
      student.writing_max !== null && student.writing_max !== undefined && Number(student.writing_max) > 0
        ? { score: student.writing_score, maxScore: student.writing_max }
        : responses.writing || null,
  };
}

function studentOverallPct(student) {
  if (!student.attempt_id) return null;
  const objScore = student.objective_score;
  const objMax = student.objective_max;
  const hasObj = objScore !== null && objScore !== undefined && Number(objMax) > 0;
  const hasWriting =
    student.writing_score !== null &&
    student.writing_score !== undefined &&
    Number(student.writing_max) > 0;

  if (!hasObj && !hasWriting) return null;
  const earned = (hasObj ? Number(objScore) : 0) + (hasWriting ? Number(student.writing_score) : 0);
  const maximum = (hasObj ? Number(objMax) : 0) + (hasWriting ? Number(student.writing_max) : 0);
  return percentage(earned, maximum);
}

export function RosterRow({ student, batchName, busy, onOpen }) {
  const modules = extractStudentModules(student);
  const overall = studentOverallPct(student);
  const attempted = Boolean(student.attempt_id);

  return (
    <div className={`perf-ex-row${attempted ? '' : ' is-absent'}`}>
      <div className="perf-ex-who">
        <div className="perf-student-name">{student.student_name}</div>
        <div className="perf-student-sub">{student.student_email}</div>
      </div>
      <div className="perf-ex-batch">{student.batch_name || batchName || '—'}</div>
      {MODULES.map(({ key }) => (
        <ModuleCell
          key={key}
          moduleKey={key}
          moduleData={modules[key]}
          attemptId={student.attempt_id}
          attemptStatus={student.attempt_status}
        />
      ))}
      <div className="perf-overall">
        {overall === null ? <span className="perf-cell-empty">—</span> : `${overall.toFixed(1)}%`}
      </div>
      <div className="perf-ex-action">
        {attempted ? (
          <button
            type="button"
            className="perf-btn perf-btn-ghost"
            disabled={busy}
            onClick={() => onOpen(student)}
          >
            View full result <ChevronRight size={15} />
          </button>
        ) : (
          <span className="perf-status is-absent">Not attempted</span>
        )}
      </div>
    </div>
  );
}

export function RosterScreen({ session, students, busy, onBack, onOpen }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const term = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      !term
        ? students
        : students.filter(
            (student) =>
              matches(student.student_name, term) || matches(student.student_email, term)
          ),
    [students, term]
  );

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [term]);

  const totalStudents = students.length;
  const completedCount = students.filter(
    (s) => s.attempt_id && ['graded', 'pending_review', 'submitted'].includes(s.attempt_status)
  ).length;
  const pendingCount = totalStudents - completedCount;

  const overallValues = students.map(studentOverallPct).filter((v) => v !== null);
  const averageOverall = overallValues.length
    ? `${(overallValues.reduce((sum, v) => sum + v, 0) / overallValues.length).toFixed(1)}%`
    : '—';

  const testTitle = session.title || session.paper_name || session.paper_id || 'Exam';
  const batchName = session.batch_name || '';

  const handleExportExcel = () => {
    const dateSlug = new Date(session.start_time || Date.now()).toISOString().slice(0, 10);
    const filename = `${testTitle}_${batchName || 'Results'}_${dateSlug}`;
    const formatMod = (mod) =>
      mod && mod.maxScore ? `${mod.score ?? '—'}/${mod.maxScore}` : '—';
    const headers = [
      { label: 'Student Name', value: (s) => s.student_name || '' },
      { label: 'Email', value: (s) => s.student_email || '' },
      { label: 'Batch', value: (s) => s.batch_name || batchName || '' },
      {
        label: 'Status',
        value: (s) =>
          !s.attempt_id ? 'Not attempted' : (s.attempt_status || 'Completed').replaceAll('_', ' '),
      },
      { label: 'Listening', value: (s) => formatMod(extractStudentModules(s).listening) },
      { label: 'Reading', value: (s) => formatMod(extractStudentModules(s).reading) },
      { label: 'Grammar', value: (s) => formatMod(extractStudentModules(s).grammar) },
      { label: 'Writing', value: (s) => formatMod(extractStudentModules(s).writing) },
      {
        label: 'Overall %',
        value: (s) => {
          const pct = studentOverallPct(s);
          return pct === null ? '—' : `${pct.toFixed(1)}%`;
        },
      },
      { label: 'Warnings', value: (s) => s.warning_count ?? 0 },
    ];
    exportToCsv(filename, headers, filtered);
  };

  return (
    <div className="perf perf-ph perf-ex">
      <button type="button" className="perf-ph-back" onClick={onBack}>
        <ChevronLeft size={17} /> All exams
      </button>

      <div className="perf-ph-head">
        <div className="perf-ph-heading">
          <div className="perf-ph-title-row">
            <div className="perf-ph-head-icon" data-module="full" aria-hidden="true">
              <ClipboardList size={22} />
            </div>
            <h2 className="perf-ph-title">{testTitle}</h2>
          </div>
          <p className="perf-ph-sub">
            {batchName ? <span>{batchName}</span> : null}
            {batchName ? ' · ' : ''}
            <span>{dateTimeText(session.start_time)}</span>
            {' · Asia/Kolkata'}
          </p>
        </div>
        <button
          type="button"
          className="perf-btn perf-btn-ghost"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
          onClick={handleExportExcel}
          title="Download Results as Excel CSV"
        >
          <FileSpreadsheet size={16} /> Export to Excel
        </button>
      </div>

      <dl className="perf-ph-summary">
        <div className="perf-ph-summary-item">
          <dt>Students</dt>
          <dd>{totalStudents}</dd>
        </div>
        <div className="perf-ph-summary-item">
          <dt>Completed</dt>
          <dd>{completedCount}</dd>
        </div>
        <div className="perf-ph-summary-item" data-tone={pendingCount ? 'progress' : undefined}>
          <dt>Pending</dt>
          <dd>{pendingCount}</dd>
        </div>
        <div className="perf-ph-summary-item">
          <dt>Average overall</dt>
          <dd>{averageOverall}</dd>
        </div>
      </dl>

      <div className="perf-ph-toolbar">
        <p className="perf-ph-count">
          {total} student{total === 1 ? '' : 's'}
        </p>
        <div className="perf-ex-filters">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder="Search students"
            label="Search students"
          />
        </div>
      </div>

      <div className="perf-ex-table">
        <div className="perf-ex-head-row">
          <div>Student</div>
          <div>Batch</div>
          <div>Listening</div>
          <div>Reading</div>
          <div>Grammar</div>
          <div>Writing</div>
          <div>Overall</div>
          <div />
        </div>
        {shown.map((student) => (
          <RosterRow
            key={student.student_id}
            student={student}
            batchName={batchName}
            busy={busy}
            onOpen={onOpen}
          />
        ))}
        {!shown.length && (
          <div className="perf-empty">
            <Users2 size={24} />
            <strong>No student matches</strong>
            <p>Try a different student name or email.</p>
          </div>
        )}
      </div>

      <Pager
        page={current}
        pages={pages}
        total={total}
        noun="students"
        onPage={setPage}
      />
    </div>
  );
}

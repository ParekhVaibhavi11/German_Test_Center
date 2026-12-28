import React, { useState } from 'react';
import { apiRequest } from '../shared/api/client.js';
import { fetchAttemptsHistory } from '../pages/exam/api/attemptsApi.js';
import { fetchSessionBatches } from '../pages/sessions/api/sessionsApi.js';
import { batchesApi } from '../pages/batches/api/batchesApi.js';
import { groupPracticeAttempts } from '../pages/practice-history/utils/historyModel.js';
import { useAsyncResource } from '../hooks/useAsyncResource.js';
import { BatchPicker, StudentPicker } from './PortalBrowse.jsx';
import ResourceState from './ResourceState.jsx';
import '../shared/styles/performance.css';

function buildPracticeStatsMap(attempts = []) {
  const groups = groupPracticeAttempts(attempts);
  const byStudent = new Map();
  for (const group of groups) {
    const id = String(group.userId);
    if (!byStudent.has(id)) byStudent.set(id, []);
    byStudent.get(id).push(group);
  }
  return byStudent;
}

function withStudentPracticeStats(user, byStudent) {
  const groups = byStudent.get(String(user.id)) || [];
  const completed = groups.filter((g) => g.latest?.status !== 'in_progress').length;
  const inProgress = groups.filter((g) => g.latest?.status === 'in_progress').length;
  const scores = groups.map((g) => g.latestOverall).filter((v) => v !== null && v !== undefined);
  const average = scores.length ? scores.reduce((sum, v) => sum + v, 0) / scores.length : null;
  const lastAt = groups.reduce((latest, g) => {
    const ts = g.latest?.started_at;
    if (!ts) return latest;
    return !latest || Date.parse(ts) > Date.parse(latest) ? ts : latest;
  }, null);
  return {
    user,
    tests: groups.length,
    completed,
    inProgress,
    average,
    lastAt,
  };
}

export default function PerformanceBrowse({
  role,
  title,
  action,
  children,
  focus = null,
  includePracticeStats = false,
}) {
  const [batch, setBatch] = useState(() =>
    focus?.batchId ? { id: focus.batchId, name: focus.batchName || 'Batch' } : null
  );
  const [student, setStudent] = useState(null);
  const [term, setTerm] = useState('');
  const resource = useAsyncResource(
    async () => {
      if (!batch) {
        const data = await fetchSessionBatches();
        return (data.batches || []).map((item) => ({
          batch: { ...item, is_active: item.is_active !== false && item.status !== 'inactive' },
          students: item.student_count ?? '—',
        }));
      }
      const [studentsList, practiceRes] = await Promise.all([
        role === 'teacher'
          ? apiRequest(`/teacher/students?batchId=${encodeURIComponent(batch.id)}`).then(
              (data) => data.students || []
            )
          : batchesApi
              .getBatch(batch.id)
              .then((data) =>
                (data.batch?.members || [])
                  .filter((member) => member.member_role === 'student')
                  .map((user) => ({ ...user, id: user.user_id || user.id }))
              ),
        includePracticeStats
          ? fetchAttemptsHistory({ batchId: batch.id, mode: 'practice' }).catch(() => ({
              attempts: [],
            }))
          : Promise.resolve(null),
      ]);

      if (!includePracticeStats) {
        return studentsList.map((user) => ({ user }));
      }
      const byStudent = buildPracticeStatsMap(practiceRes?.attempts || []);
      return studentsList.map((user) => withStudentPracticeStats(user, byStudent));
    },
    [role, batch?.id, includePracticeStats],
    role !== 'student' && !student
  );
  if (role === 'student' || student)
    return children({
      batch,
      student,
      onBack: student
        ? () => {
            setStudent(null);
            setTerm('');
          }
        : null,
    });
  const choose = (apply) => {
    setTerm('');
    apply();
    document.querySelector('.portal-main')?.scrollTo({ top: 0 });
  };
  const rows = (resource.data || []).filter((row) =>
    `${row.batch?.name || ''} ${row.user?.name || ''} ${row.user?.email || ''} ${row.user?.username || ''}`
      .toLowerCase()
      .includes(term.trim().toLowerCase())
  );
  return (
    <>
      <ResourceState resource={resource} noun={batch ? 'students' : 'batches'} />
      {!resource.loading &&
        !resource.error &&
        (batch ? (
          <StudentPicker
            batch={batch}
            rows={rows}
            term={term}
            onTerm={setTerm}
            action={action}
            sub={`Choose a student to open ${title.toLowerCase()}.`}
            onBack={() => choose(() => setBatch(null))}
            onOpen={(user) => choose(() => setStudent(user))}
          />
        ) : (
          <BatchPicker
            rows={rows}
            term={term}
            onTerm={setTerm}
            title={title}
            sub={`Choose a batch, then the student whose ${title.toLowerCase()} you want to see.`}
            onOpen={(chosen) => choose(() => setBatch(chosen))}
          />
        ))}
    </>
  );
}

import React, { useEffect, useState } from 'react';
import { fetchTeacherStudents } from '../pages/users/api/usersApi.js';
import { isAbortError } from '../shared/api/errorHandler.js';
import { fetchAttemptsHistory } from '../pages/exam/api/attemptsApi.js';
import { fetchSessionBatches } from '../pages/sessions/api/sessionsApi.js';
import { batchesApi } from '../pages/batches/api/batchesApi.js';
import { groupPracticeAttempts } from '../pages/practice-history/utils/historyModel.js';
import { useDebouncedSearch } from '../hooks/useDebounce.js';
import { matchesAnyGermanSearch } from '../utils/searchNormalize.js';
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
  const {
    query: term,
    setQuery: setTerm,
    term: debouncedTerm,
    clear: clearTerm,
  } = useDebouncedSearch();
  const [dataState, setDataState] = useState({ scope: null, rows: [] });
  const [loading, setLoading] = useState(role !== 'student');
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);
  const currentScope = batch ? `students:${batch.id}` : 'batches';

  useEffect(() => {
    if (role === 'student' || student) return undefined;
    const controller = new AbortController();
    const effectScope = currentScope;
    setLoading(true);
    setError('');
    const run = async () => {
      if (!batch) {
        const res = await fetchSessionBatches(debouncedTerm, {
          signal: controller.signal,
          skipCache: true,
        });
        return (res.data || res.batches || []).map((item) => ({
          batch: { ...item, is_active: item.is_active !== false && item.status !== 'inactive' },
          students: item.student_count ?? '—',
        }));
      }
      const [studentsList, practiceRes] = await Promise.all([
        role === 'teacher'
          ? fetchTeacherStudents({
              params: {
                batchId: batch.id,
                ...(debouncedTerm ? { search: debouncedTerm } : {}),
              },
              signal: controller.signal,
              skipCache: true,
            }).then((res) => res.data || res.students || [])
          : batchesApi
              .getBatch(batch.id, { signal: controller.signal, skipCache: true })
              .then((res) =>
                (res.batch?.members || [])
                  .filter((member) => member.member_role === 'student')
                  .map((user) => ({ ...user, id: user.user_id || user.id }))
              ),
        includePracticeStats
          ? fetchAttemptsHistory(
              { batchId: batch.id, mode: 'practice' },
              { signal: controller.signal, skipCache: true }
            ).catch(() => ({ attempts: [] }))
          : Promise.resolve(null),
      ]);

      if (!includePracticeStats) {
        return studentsList.map((user) => ({ user }));
      }
      const byStudent = buildPracticeStatsMap(practiceRes?.attempts || []);
      return studentsList.map((user) => withStudentPracticeStats(user, byStudent));
    };

    run()
      .then((rows) => {
        if (!controller.signal.aborted) setDataState({ scope: effectScope, rows });
      })
      .catch((err) => {
        if (!isAbortError(err) && !controller.signal.aborted) {
          setError(err.message || 'Failed to load');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [role, student, batch?.id, currentScope, debouncedTerm, includePracticeStats, reloadToken]);

  const scopeMatches = dataState.scope === currentScope;
  const scopedData = scopeMatches ? dataState.rows : [];
  const resource = {
    data: scopedData,
    loading: loading || !scopeMatches,
    error,
    reload: () => setReloadToken((n) => n + 1),
  };

  if (role === 'student' || student)
    return children({
      batch,
      student,
      onBack: student
        ? () => {
            setStudent(null);
            clearTerm();
          }
        : null,
    });
  const choose = (apply) => {
    clearTerm();
    apply();
    document.querySelector('.portal-main')?.scrollTo({ top: 0 });
  };
  const rows =
    !batch || role === 'teacher'
      ? scopedData
      : scopedData.filter((row) =>
          matchesAnyGermanSearch(
            [row.batch?.name, row.user?.name, row.user?.email, row.user?.username],
            term
          )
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

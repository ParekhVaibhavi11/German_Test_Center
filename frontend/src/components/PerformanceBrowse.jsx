import React, { useState } from 'react';
import { apiRequest } from '../shared/api/api.js';
import { fetchSessionBatches } from '../shared/api/sessions.api.js';
import { batchesApi } from '../features/batches/api/batches.api.js';
import { useAsyncResource } from '../hooks/useAsyncResource.js';
import { BatchPicker, StudentPicker } from './PortalBrowse.jsx';
import ResourceState from './ResourceState.jsx';
import '../shared/styles/performance.css';

export default function PerformanceBrowse({ role, title, action, children, focus = null }) {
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
      if (role === 'teacher') {
        const data = await apiRequest(`/teacher/students?batchId=${encodeURIComponent(batch.id)}`);
        return (data.students || []).map((user) => ({ user }));
      }
      const data = await batchesApi.getBatch(batch.id);
      return (data.batch?.members || [])
        .filter((member) => member.member_role === 'student')
        .map((user) => ({ user: { ...user, id: user.user_id || user.id } }));
    },
    [role, batch?.id],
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

import { pool } from '../../../core/config/db.js';

export async function findBatchesByTeacherId(teacherId) {
  const { rows } = await pool.query(
    `SELECT b.id,
            b.name,
            b.level,
            b.description,
            b.timing,
            b.is_active,
            b.created_at,
            COUNT(DISTINCT sbm.user_id)::int AS student_count
     FROM batches b
     INNER JOIN batch_members tbm
       ON tbm.batch_id = b.id
      AND tbm.user_id = $1
     LEFT JOIN batch_members sbm
       ON sbm.batch_id = b.id
      AND sbm.member_role = 'student'
     GROUP BY b.id
     ORDER BY b.created_at DESC`,
    [teacherId]
  );
  return rows;
}

export async function findStudentsByTeacherId(teacherId, batchId = null) {
  const params = [teacherId];
  let batchFilter = '';
  if (batchId) {
    params.push(batchId);
    batchFilter = 'AND b.id = $2';
  }

  const { rows } = await pool.query(
    `SELECT u.id,
            u.name,
            u.email,
            u.status,
            COALESCE(
              json_agg(
                DISTINCT jsonb_build_object(
                  'id', b.id,
                  'name', b.name,
                  'level', b.level
                )
              ) FILTER (WHERE b.id IS NOT NULL),
              '[]'::json
            ) AS batches
     FROM users u
     INNER JOIN batch_members sbm
       ON sbm.user_id = u.id
      AND sbm.member_role = 'student'
     INNER JOIN batches b
       ON b.id = sbm.batch_id
     INNER JOIN batch_members tbm
       ON tbm.batch_id = b.id
      AND tbm.user_id = $1
     WHERE u.role = 'student'
     ${batchFilter}
     GROUP BY u.id
     ORDER BY u.name ASC`,
    params
  );
  return rows;
}

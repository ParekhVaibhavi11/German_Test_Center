import { pool } from '../../config/db.js';

export async function listStudentCourses(req, res) {
  try {
    const studentId = req.user.id;
    const { rows } = await pool.query(
      `SELECT b.id,
              b.name,
              b.level,
              b.description,
              b.timing,
              b.is_active,
              sbm.assigned_at,
              COALESCE(
                json_agg(
                  DISTINCT jsonb_build_object(
                    'id', tu.id,
                    'name', tu.name,
                    'email', tu.email
                  )
                ) FILTER (WHERE tu.id IS NOT NULL),
                '[]'::json
              ) AS teachers
       FROM batches b
       INNER JOIN batch_members sbm
         ON sbm.batch_id = b.id
        AND sbm.user_id = $1
        AND sbm.member_role = 'student'
       LEFT JOIN batch_members tbm
         ON tbm.batch_id = b.id
        AND tbm.member_role = 'teacher'
       LEFT JOIN users tu
         ON tu.id = tbm.user_id
       GROUP BY b.id, sbm.assigned_at
       ORDER BY sbm.assigned_at DESC`,
      [studentId]
    );
    return res.json({ courses: rows });
  } catch (err) {
    console.error('List student courses error:', err);
    return res.status(500).json({ error: 'Failed to load enrolled courses' });
  }
}

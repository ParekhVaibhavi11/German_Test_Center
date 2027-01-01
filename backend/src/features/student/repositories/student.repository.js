import { pool } from '../../../core/config/db.js';

export async function findCoursesByStudentId(studentId) {
  const { rows } = await pool.query(
    `SELECT b.id,
            b.name,
            b.level,
            b.level AS batch_level,
            su.course_level AS student_course_level,
            COALESCE(
              NULLIF(su.course_levels, ARRAY[]::TEXT[]),
              CASE WHEN su.course_level IS NOT NULL THEN ARRAY[su.course_level] ELSE ARRAY[]::TEXT[] END
            ) AS student_course_levels,
            COALESCE(su.course_level, b.level) AS effective_level,
            b.description,
            b.timing,
            b.is_active,
            sbm.assigned_at,
            (
              SELECT COUNT(*)::int
              FROM batch_members bm2
              WHERE bm2.batch_id = b.id AND bm2.member_role = 'student'
            ) AS student_count,
            (
              SELECT COUNT(*)::int
              FROM test_papers tp
              WHERE tp.status = 'published'
                AND (
                  CASE
                    WHEN cardinality(su.course_levels) > 0 THEN tp.level = ANY(su.course_levels)
                    WHEN su.course_level IS NOT NULL THEN tp.level = su.course_level
                    ELSE (
                      tp.level = b.level
                      OR EXISTS (
                        SELECT 1 FROM batch_courses bc
                        WHERE bc.batch_id = b.id AND bc.level = tp.level
                      )
                    )
                  END
                )
            ) AS published_test_count,
            (
              SELECT COUNT(*)::int
              FROM exam_sessions es
              WHERE es.batch_id = b.id
                AND es.status <> 'cancelled'
                AND es.is_active = TRUE
            ) AS upcoming_exam_count,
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
     INNER JOIN users su
       ON su.id = sbm.user_id
     LEFT JOIN batch_members tbm
       ON tbm.batch_id = b.id
      AND tbm.member_role = 'teacher'
     LEFT JOIN users tu
       ON tu.id = tbm.user_id
     GROUP BY b.id, sbm.assigned_at, su.course_level, su.course_levels
     ORDER BY sbm.assigned_at DESC`,
    [studentId]
  );
  return rows;
}

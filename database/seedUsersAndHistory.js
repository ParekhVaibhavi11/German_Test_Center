import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../backend/package.json', import.meta.url));
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const pg = require('pg');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const pool = new pg.Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: String(process.env.DB_PASSWORD || ''),
  port: Number(process.env.DB_PORT || 5432),
});

const SHARED_PASSWORD = String.fromCharCode(118, 112, 64, 49, 48, 57, 48, 53);

async function seedUsersAndHistory() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const branchRes = await client.query('SELECT id, code FROM branches ORDER BY id');
    const branchIds = branchRes.rows.map((r) => r.id);
    const defaultBranchId = branchIds[0] || 1;

    const passwordHash = await bcrypt.hash(SHARED_PASSWORD, 10);

    // 1. Ensure your 3 core accounts exist
    const coreSpecs = [
      {
        name: 'Vaibhavi Parekh',
        username: 'vaibhavi_admin',
        email: 'vaibhaviparekh2812@gmail.com',
        role: 'admin',
        course_level: null,
      },
      {
        name: 'Vaidehi',
        username: 'vaidehi_teacher',
        email: 'vaibhaviparekh45@gmail.com',
        role: 'teacher',
        course_level: null,
      },
      {
        name: 'Vidhi Parekh',
        username: 'vidhi_student',
        email: 'vaibhaviparekh1009@gmail.com',
        role: 'student',
        course_level: 'A2',
      },
    ];

    for (const u of coreSpecs) {
      await client.query(
        `INSERT INTO users (name, username, email, password_hash, role, status, is_verified, branch_id, course_level)
         VALUES ($1, $2, $3, $4, $5, 'approved', TRUE, $6, $7)
         ON CONFLICT (email) DO NOTHING`,
        [u.name, u.username, u.email, passwordHash, u.role, defaultBranchId, u.course_level]
      );
    }

    const adminRes = await client.query(`SELECT id FROM users WHERE email = 'vaibhaviparekh2812@gmail.com'`);
    const teacherRes = await client.query(`SELECT id FROM users WHERE email = 'vaibhaviparekh45@gmail.com'`);
    const studentRes = await client.query(`SELECT id FROM users WHERE email = 'vaibhaviparekh1009@gmail.com'`);
    const adminId = adminRes.rows[0].id;
    const primaryTeacherId = teacherRes.rows[0].id;
    const primaryStudentId = studentRes.rows[0].id;

    // 2. Top up teachers to 10
    const existingTeachers = (await client.query(`SELECT COUNT(*)::int AS c FROM users WHERE role = 'teacher'`)).rows[0].c;
    const teachersNeeded = Math.max(0, 10 - existingTeachers);
    for (let i = 1; i <= teachersNeeded; i++) {
      const idx = existingTeachers + i;
      const email = `german.teacher${idx}@bffcbt.local`;
      const username = `de_teacher_${idx}`;
      const branchId = branchIds[(idx - 1) % branchIds.length] || defaultBranchId;
      await client.query(
        `INSERT INTO users (name, username, email, password_hash, role, status, is_verified, branch_id, subject, qualification)
         VALUES ($1, $2, $3, $4, 'teacher', 'approved', TRUE, $5, 'German CEFR', 'Goethe-Zertifikat C1')
         ON CONFLICT (email) DO NOTHING`,
        [`German Teacher ${idx}`, username, email, passwordHash, branchId]
      );
    }

    // 3. Top up students to 50
    const existingStudents = (await client.query(`SELECT COUNT(*)::int AS c FROM users WHERE role = 'student'`)).rows[0].c;
    const studentsNeeded = Math.max(0, 50 - existingStudents);
    const levels = ['A1', 'A2', 'B1'];
    for (let i = 1; i <= studentsNeeded; i++) {
      const idx = existingStudents + i;
      const email = `german.student${idx}@bffcbt.local`;
      const username = `de_student_${idx}`;
      const branchId = branchIds[(idx - 1) % branchIds.length] || defaultBranchId;
      const level = levels[(idx - 1) % levels.length];
      await client.query(
        `INSERT INTO users (name, username, email, password_hash, role, status, is_verified, branch_id, course_level)
         VALUES ($1, $2, $3, $4, 'student', 'approved', TRUE, $5, $6)
         ON CONFLICT (email) DO NOTHING`,
        [`German Student ${idx}`, username, email, passwordHash, branchId, level]
      );
    }

    const allTeachers = (await client.query(`SELECT id FROM users WHERE role = 'teacher' ORDER BY id`)).rows.map((r) => r.id);
    const allStudents = (await client.query(`SELECT id, course_level FROM users WHERE role = 'student' ORDER BY id`)).rows;

    // 4. Ensure batches exist across A1, A2, B1 with primaryTeacherId leading majority
    const batchSpecs = [
      { name: 'Vaidehi A1 Flagship Batch', level: 'A1', timing: '09:00 - 11:00', lead: primaryTeacherId },
      { name: 'Vaidehi A2 Flagship Batch', level: 'A2', timing: '11:30 - 13:30', lead: primaryTeacherId },
      { name: 'Vaidehi B1 Intensive Batch', level: 'B1', timing: '16:00 - 18:00', lead: primaryTeacherId },
      { name: 'German A1 Evening Batch', level: 'A1', timing: '18:30 - 20:00', lead: allTeachers[1] || primaryTeacherId },
      { name: 'German A2 Weekend Batch', level: 'A2', timing: '10:00 - 12:30', lead: allTeachers[2] || primaryTeacherId },
    ];

    const batchIdsByLevel = { A1: [], A2: [], B1: [] };
    for (const spec of batchSpecs) {
      const existing = await client.query(`SELECT id FROM batches WHERE name = $1 LIMIT 1`, [spec.name]);
      let batchId;
      if (existing.rows.length > 0) {
        batchId = existing.rows[0].id;
      } else {
        const ins = await client.query(
          `INSERT INTO batches (name, level, description, is_active, timing, branch_id, capacity, status)
           VALUES ($1, $2, $3, TRUE, $4, $5, 60, 'active')
           RETURNING id`,
          [spec.name, spec.level, `${spec.level} German CBT preparation batch`, spec.timing, defaultBranchId]
        );
        batchId = ins.rows[0].id;
      }
      batchIdsByLevel[spec.level].push(batchId);

      // Assign lead teacher (and secondary teacher)
      await client.query(
        `INSERT INTO batch_members (batch_id, user_id, member_role)
         VALUES ($1, $2, 'teacher') ON CONFLICT (batch_id, user_id) DO NOTHING`,
        [batchId, spec.lead]
      );
      if (spec.lead !== primaryTeacherId) {
        await client.query(
          `INSERT INTO batch_members (batch_id, user_id, member_role)
           VALUES ($1, $2, 'teacher') ON CONFLICT (batch_id, user_id) DO NOTHING`,
          [batchId, primaryTeacherId]
        );
      }
    }

    // Enroll primary student in all flagship batches, and other students by level
    for (const lvl of ['A1', 'A2', 'B1']) {
      if (batchIdsByLevel[lvl][0]) {
        await client.query(
          `INSERT INTO batch_members (batch_id, user_id, member_role)
           VALUES ($1, $2, 'student') ON CONFLICT (batch_id, user_id) DO NOTHING`,
          [batchIdsByLevel[lvl][0], primaryStudentId]
        );
      }
    }
    for (const stu of allStudents) {
      const lvl = levels.includes(stu.course_level) ? stu.course_level : 'A1';
      const targetBatch = batchIdsByLevel[lvl][0] || batchIdsByLevel.A1[0];
      await client.query(
        `INSERT INTO batch_members (batch_id, user_id, member_role)
         VALUES ($1, $2, 'student') ON CONFLICT (batch_id, user_id) DO NOTHING`,
        [targetBatch, stu.id]
      );
    }

    // 5. Seed sessions and graded attempts against PUBLISHED non-worksheet papers (major feed on your IDs)
    const publishedPapers = (
      await client.query(
        `SELECT tp.id, tp.name, tp.level
         FROM test_papers tp
         JOIN test_categories tc ON tc.id = tp.category_id
         WHERE tp.status = 'published' AND tc.slug NOT IN ('worksheet', 'b1-worksheet')
         ORDER BY tp.level, tp.id
         LIMIT 20`
      )
    ).rows;

    const sessionIds = [];
    for (let i = 0; i < Math.min(10, publishedPapers.length); i++) {
      const paper = publishedPapers[i];
      const batchId = batchIdsByLevel[paper.level]?.[0] || batchIdsByLevel.A1[0];
      const title = `Scheduled ${paper.name} (${paper.level})`;
      const existingSess = await client.query(
        `SELECT id FROM exam_sessions WHERE title = $1 AND paper_id = $2 LIMIT 1`,
        [title, paper.id]
      );
      let sessId;
      if (existingSess.rows.length > 0) {
        sessId = existingSess.rows[0].id;
      } else {
        const ins = await client.query(
          `INSERT INTO exam_sessions (paper_id, batch_id, title, start_time, end_time, duration_minutes, is_active, status, created_by)
           VALUES ($1, $2, $3, NOW() - INTERVAL '7 days', NOW() + INTERVAL '30 days', 75, TRUE, 'scheduled', $4)
           RETURNING id`,
          [paper.id, batchId, title, i % 2 === 0 ? primaryTeacherId : adminId]
        );
        sessId = ins.rows[0].id;
      }
      sessionIds.push({ sessId, paper });
    }

    // Seed rich attempt history for primaryStudentId (8 attempts) + 1-2 attempts for each student
    for (let sIdx = 0; sIdx < sessionIds.length; sIdx++) {
      const { sessId, paper } = sessionIds[sIdx];
      const existingPrimaryAttempt = await client.query(
        `SELECT 1 FROM attempts WHERE user_id = $1 AND paper_id = $2 LIMIT 1`,
        [primaryStudentId, paper.id]
      );
      if (existingPrimaryAttempt.rowCount === 0) {
        const objScore = 24 + (sIdx % 12);
        const wrScore = 7 + (sIdx % 4);
        await client.query(
          `INSERT INTO attempts (
             user_id, paper_id, session_id, mode, status, responses_json,
             objective_score, objective_max, writing_score, writing_max,
             writing_feedback, graded_by, graded_at, started_at, submitted_at
           )
           VALUES ($1, $2, $3, 'exam', 'graded', $4, $5, 40, $6, 10, $7, $8, NOW() - INTERVAL '1 day', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '60 minutes')`,
          [
            primaryStudentId,
            paper.id,
            sessId,
            JSON.stringify({ listening: { 1: 'A' }, reading: { 1: 'B' } }),
            objScore,
            wrScore,
            'Good structure and clear German grammar.',
            primaryTeacherId,
          ]
        );
      }
    }

    for (let i = 0; i < allStudents.length; i++) {
      const stu = allStudents[i];
      if (stu.id === primaryStudentId) continue;
      const { sessId, paper } = sessionIds[i % sessionIds.length];
      const exists = await client.query(
        `SELECT 1 FROM attempts WHERE user_id = $1 AND paper_id = $2 LIMIT 1`,
        [stu.id, paper.id]
      );
      if (exists.rowCount === 0) {
        const objScore = 18 + (i % 18);
        const wrScore = 5 + (i % 5);
        await client.query(
          `INSERT INTO attempts (
             user_id, paper_id, session_id, mode, status, responses_json,
             objective_score, objective_max, writing_score, writing_max,
             writing_feedback, graded_by, graded_at, started_at, submitted_at
           )
           VALUES ($1, $2, $3, 'exam', 'graded', $4, $5, 40, $6, 10, $7, $8, NOW() - INTERVAL '1 day', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days' + INTERVAL '55 minutes')`,
          [
            stu.id,
            paper.id,
            sessId,
            JSON.stringify({ listening: { 1: 'A' }, reading: { 1: 'C' } }),
            objScore,
            wrScore,
            'Reviewed by teacher.',
            primaryTeacherId,
          ]
        );
      }
    }

    await client.query('COMMIT');
    const summary = await client.query(`SELECT role, COUNT(*)::int FROM users GROUP BY 1 ORDER BY 1`);
    console.log('German CBT seeded users:', summary.rows);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedUsersAndHistory().catch((err) => {
  console.error('German user/history seed failed:', err);
  process.exit(1);
});

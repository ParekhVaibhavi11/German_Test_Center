import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const dotenv = require('../backend/node_modules/dotenv');
const bcrypt = require('../backend/node_modules/bcryptjs');
const pg = require('../backend/node_modules/pg');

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

async function seedGerman() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Empty runtime tables while preserving schema_migrations, branches, test_categories, test_papers
    await client.query(`UPDATE test_papers SET created_by = NULL`);
    await client.query(`
      TRUNCATE TABLE
        attempt_revisions,
        attempts,
        exam_sessions,
        batch_audit_logs,
        batch_schedules,
        batch_member_courses,
        batch_members,
        batch_courses,
        batches,
        teacher_branches,
        notification_reads,
        notifications,
        otp_tokens,
        question_corrections,
        tests
      RESTART IDENTITY CASCADE
    `);
    await client.query(`DELETE FROM users`);
    await client.query(`ALTER SEQUENCE users_id_seq RESTART WITH 1`);

    // 2. Publish a representative set of test_papers across A1 & A2 categories
    const publishIds = [
      'a1-unit-1',
      'a1-unit-5',
      'a1-full-test-1',
      'a1-worksheet-1',
      'regular-1',
      'a2-unit-1',
      'a2-unit-2',
      'a2-full-test-1',
      'a2-worksheet-12',
      'a2-worksheet-16',
      'a2-paper-2---goethe',
    ];
    await client.query(`UPDATE test_papers SET status = 'draft'`);
    await client.query(
      `UPDATE test_papers SET status = 'published', updated_at = NOW() WHERE id = ANY($1::text[])`,
      [publishIds]
    );

    // Ensure branches exist
    const branchRes = await client.query(`SELECT id, code FROM branches ORDER BY id`);
    const branchMap = Object.fromEntries(branchRes.rows.map((r) => [r.code, r.id]));
    const nddId = branchMap.NDD || 1;
    const andId = branchMap.AND || nddId;
    const amdId = branchMap.AMD || nddId;

    // 3. Seed users (all real names, password vp@10905)
    const passwordHash = await bcrypt.hash(SHARED_PASSWORD, 10);

    const usersSpec = [
      // Core 3 accounts
      {
        name: 'Vaibhavi Parekh',
        username: 'vaibhavi_admin',
        email: 'vaibhaviparekh2812@gmail.com',
        role: 'admin',
        status: 'approved',
        is_verified: true,
        branch_id: nddId,
        mobile: '+91 98250 11223',
        qualification: 'Institute Director',
        subject: 'Administration',
        course_level: null,
      },
      {
        name: 'Vaidehi',
        username: 'vaidehi_teacher',
        email: 'vaibhaviparekh45@gmail.com',
        role: 'teacher',
        status: 'approved',
        is_verified: true,
        branch_id: nddId,
        mobile: '+91 98250 22334',
        qualification: 'Goethe-Zertifikat C2',
        subject: 'German A1–B1',
        course_level: null,
      },
      {
        name: 'Vidhi Parekh',
        username: 'vidhi_student',
        email: 'vaibhaviparekh1009@gmail.com',
        role: 'student',
        status: 'approved',
        is_verified: true,
        branch_id: nddId,
        mobile: '+91 98250 33445',
        qualification: null,
        subject: null,
        course_level: 'A1',
      },
      // Additional teachers
      {
        name: 'Aarav Mehta',
        username: 'aarav_mehta',
        email: 'aarav.mehta@example.com',
        role: 'teacher',
        status: 'approved',
        is_verified: true,
        branch_id: andId,
        mobile: '+91 98250 44556',
        qualification: 'MA German Studies',
        subject: 'German A2–B1',
        course_level: null,
      },
      {
        name: 'Meera Deshmukh',
        username: 'meera_deshmukh',
        email: 'meera.deshmukh@example.com',
        role: 'teacher',
        status: 'approved',
        is_verified: true,
        branch_id: amdId,
        mobile: '+91 98250 55667',
        qualification: 'TestDaF C1',
        subject: 'German A1',
        course_level: null,
      },
      // Additional students
      {
        name: 'Ananya Sharma',
        username: 'ananya_sharma',
        email: 'ananya.sharma@example.com',
        role: 'student',
        status: 'approved',
        is_verified: true,
        branch_id: nddId,
        mobile: '+91 98251 10001',
        course_level: 'A1',
      },
      {
        name: 'Kabir Patel',
        username: 'kabir_patel',
        email: 'kabir.patel@example.com',
        role: 'student',
        status: 'approved',
        is_verified: true,
        branch_id: nddId,
        mobile: '+91 98251 10002',
        course_level: 'A1',
      },
      {
        name: 'Diya Nair',
        username: 'diya_nair',
        email: 'diya.nair@example.com',
        role: 'student',
        status: 'approved',
        is_verified: true,
        branch_id: nddId,
        mobile: '+91 98251 10003',
        course_level: 'A2',
      },
      {
        name: 'Vivaan Joshi',
        username: 'vivaan_joshi',
        email: 'vivaan.joshi@example.com',
        role: 'student',
        status: 'approved',
        is_verified: true,
        branch_id: andId,
        mobile: '+91 98251 10004',
        course_level: 'A2',
      },
      {
        name: 'Ishita Verma',
        username: 'ishita_verma',
        email: 'ishita.verma@example.com',
        role: 'student',
        status: 'approved',
        is_verified: true,
        branch_id: andId,
        mobile: '+91 98251 10005',
        course_level: 'A1',
      },
      {
        name: 'Arjun Malhotra',
        username: 'arjun_malhotra',
        email: 'arjun.malhotra@example.com',
        role: 'student',
        status: 'approved',
        is_verified: true,
        branch_id: amdId,
        mobile: '+91 98251 10006',
        course_level: 'B1',
      },
      {
        name: 'Sanya Kapoor',
        username: 'sanya_kapoor',
        email: 'sanya.kapoor@example.com',
        role: 'student',
        status: 'approved',
        is_verified: true,
        branch_id: nddId,
        mobile: '+91 98251 10007',
        course_level: 'A2',
      },
      {
        name: 'Riya Chatterjee',
        username: 'riya_chatterjee',
        email: 'riya.chatterjee@example.com',
        role: 'student',
        status: 'pending',
        is_verified: true,
        branch_id: nddId,
        mobile: '+91 98251 10008',
        course_level: 'A1',
      },
    ];

    const userIds = {};
    for (const u of usersSpec) {
      const res = await client.query(
        `INSERT INTO users (
          name, username, email, password_hash, role, status, is_verified,
          branch_id, mobile, qualification, subject, course_level
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        RETURNING id`,
        [
          u.name,
          u.username,
          u.email,
          passwordHash,
          u.role,
          u.status,
          u.is_verified,
          u.branch_id,
          u.mobile || null,
          u.qualification || null,
          u.subject || null,
          u.course_level || null,
        ]
      );
      userIds[u.email] = res.rows[0].id;
    }

    const adminId = userIds['vaibhaviparekh2812@gmail.com'];
    const vaidehiId = userIds['vaibhaviparekh45@gmail.com'];
    const vidhiId = userIds['vaibhaviparekh1009@gmail.com'];
    const aaravId = userIds['aarav.mehta@example.com'];
    const meeraId = userIds['meera.deshmukh@example.com'];

    // Teacher branches
    for (const [tId, bIds] of [
      [vaidehiId, [nddId, andId]],
      [aaravId, [andId, amdId]],
      [meeraId, [amdId, nddId]],
    ]) {
      for (const bId of bIds) {
        await client.query(
          `INSERT INTO teacher_branches (user_id, branch_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [tId, bId]
        );
      }
    }

    // 4. Batches, courses, schedules, members
    const batchesSpec = [
      {
        name: 'Morning A1 Intensive',
        level: 'A1',
        description: 'Weekday morning Goethe A1 preparation batch.',
        timing: '08:30 - 10:30',
        branch_id: nddId,
        capacity: 25,
        status: 'active',
        courses: ['A1'],
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        start: '08:30',
        end: '10:30',
        teachers: [vaidehiId],
        students: [
          vidhiId,
          userIds['ananya.sharma@example.com'],
          userIds['kabir.patel@example.com'],
          userIds['ishita.verma@example.com'],
        ],
      },
      {
        name: 'Evening A2 Foundation',
        level: 'A2',
        description: 'Evening A2 grammar, listening and writing batch.',
        timing: '17:30 - 19:30',
        branch_id: nddId,
        capacity: 25,
        status: 'active',
        courses: ['A2'],
        days: ['Mon', 'Wed', 'Fri'],
        start: '17:30',
        end: '19:30',
        teachers: [vaidehiId, aaravId],
        students: [
          vidhiId,
          userIds['diya.nair@example.com'],
          userIds['vivaan.joshi@example.com'],
          userIds['sanya.kapoor@example.com'],
        ],
      },
      {
        name: 'Weekend B1 Bridge',
        level: 'B1',
        description: 'Weekend B1 transition and mock exam batch.',
        timing: '10:00 - 13:00',
        branch_id: amdId,
        capacity: 20,
        status: 'active',
        courses: ['B1'],
        days: ['Sat', 'Sun'],
        start: '10:00',
        end: '13:00',
        teachers: [aaravId],
        students: [userIds['arjun.malhotra@example.com'], userIds['diya.nair@example.com']],
      },
      {
        name: 'Fast-Track A1/A2',
        level: 'A1',
        description: 'Combined A1 to A2 accelerated cohort.',
        timing: '14:00 - 16:00',
        branch_id: andId,
        capacity: 20,
        status: 'active',
        courses: ['A1', 'A2'],
        days: ['Tue', 'Thu', 'Sat'],
        start: '14:00',
        end: '16:00',
        teachers: [meeraId],
        students: [userIds['kabir.patel@example.com'], userIds['vivaan.joshi@example.com']],
      },
    ];

    const batchIds = {};
    for (const b of batchesSpec) {
      const bRes = await client.query(
        `INSERT INTO batches (name, level, description, is_active, timing, branch_id, capacity, status)
         VALUES ($1,$2,$3,TRUE,$4,$5,$6,$7)
         RETURNING id`,
        [b.name, b.level, b.description, b.timing, b.branch_id, b.capacity, b.status]
      );
      const batchId = bRes.rows[0].id;
      batchIds[b.name] = batchId;

      for (const lvl of b.courses) {
        await client.query(
          `INSERT INTO batch_courses (batch_id, level) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [batchId, lvl]
        );
        await client.query(
          `INSERT INTO batch_schedules (batch_id, level, days_of_week, start_time, end_time)
           VALUES ($1, $2, $3, $4, $5)`,
          [batchId, lvl, b.days, b.start, b.end]
        );
      }

      for (const tId of b.teachers) {
        await client.query(
          `INSERT INTO batch_members (batch_id, user_id, member_role) VALUES ($1, $2, 'teacher')`,
          [batchId, tId]
        );
      }
      for (const sId of b.students) {
        await client.query(
          `INSERT INTO batch_members (batch_id, user_id, member_role) VALUES ($1, $2, 'student')`,
          [batchId, sId]
        );
        await client.query(
          `INSERT INTO batch_member_courses (batch_id, user_id, level) VALUES ($1, $2, $3)`,
          [batchId, sId, b.level]
        );
      }

      await client.query(
        `INSERT INTO batch_audit_logs (batch_id, actor_id, action, details, reason)
         VALUES ($1, $2, 'batch_created', $3, 'Initial cohort setup')`,
        [batchId, adminId, JSON.stringify({ name: b.name, level: b.level })]
      );
    }

    // 5. Exam Sessions (completed, live, scheduled, cancelled)
    const now = Date.now();
    const h = (hrs) => new Date(now + hrs * 3600 * 1000).toISOString();

    const sessionsSpec = [
      {
        batch_id: batchIds['Morning A1 Intensive'],
        paper_id: 'a1-full-test-1',
        title: 'A1 Full Mock Exam 1',
        start_time: h(-72),
        end_time: h(-70),
        duration_minutes: 60,
        status: 'scheduled',
        is_active: false,
      },
      {
        batch_id: batchIds['Morning A1 Intensive'],
        paper_id: 'a1-unit-1',
        title: 'A1 Unit 1 Assessment',
        start_time: h(-24),
        end_time: h(-22),
        duration_minutes: 45,
        status: 'scheduled',
        is_active: false,
      },
      {
        batch_id: batchIds['Morning A1 Intensive'],
        paper_id: 'a1-unit-5',
        title: 'A1 Unit 5 Live Exam',
        start_time: h(-1),
        end_time: h(3),
        duration_minutes: 60,
        status: 'scheduled',
        is_active: true,
      },
      {
        batch_id: batchIds['Evening A2 Foundation'],
        paper_id: 'a2-unit-1',
        title: 'A2 Unit 1 Grammar Check',
        start_time: h(-48),
        end_time: h(-46),
        duration_minutes: 45,
        status: 'scheduled',
        is_active: false,
      },
      {
        batch_id: batchIds['Morning A1 Intensive'],
        paper_id: 'a1-unit-2',
        title: 'A1 Unit 2 Listening & Reading',
        start_time: h(-144),
        end_time: h(-142),
        duration_minutes: 45,
        status: 'scheduled',
        is_active: false,
      },
      {
        batch_id: batchIds['Morning A1 Intensive'],
        paper_id: 'a1-unit-3',
        title: 'A1 Unit 3 Checkpoint',
        start_time: h(-168),
        end_time: h(-166),
        duration_minutes: 45,
        status: 'scheduled',
        is_active: false,
      },
      {
        batch_id: batchIds['Evening A2 Foundation'],
        paper_id: 'a2-full-test-1',
        title: 'A2 Full Mock Exam 1',
        start_time: h(-96),
        end_time: h(-94),
        duration_minutes: 90,
        status: 'scheduled',
        is_active: false,
      },
      {
        batch_id: batchIds['Evening A2 Foundation'],
        paper_id: 'a2-unit-2',
        title: 'A2 Unit 2 Checkpoint',
        start_time: h(-192),
        end_time: h(-190),
        duration_minutes: 45,
        status: 'scheduled',
        is_active: false,
      },
      {
        batch_id: batchIds['Evening A2 Foundation'],
        paper_id: 'a2-paper-2---goethe',
        title: 'A2 Goethe Mock Paper 2',
        start_time: h(24),
        end_time: h(26),
        duration_minutes: 90,
        status: 'scheduled',
        is_active: true,
      },
      {
        batch_id: batchIds['Fast-Track A1/A2'],
        paper_id: 'a1-full-test-1',
        title: 'A1 Full Test (Rescheduled)',
        start_time: h(48),
        end_time: h(50),
        duration_minutes: 75,
        status: 'cancelled',
        is_active: false,
      },
    ];

    const sessionIds = {};
    for (const s of sessionsSpec) {
      const sRes = await client.query(
        `INSERT INTO exam_sessions (
          batch_id, paper_id, title, start_time, end_time, duration_minutes, is_active, status, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
        RETURNING id`,
        [
          s.batch_id,
          s.paper_id,
          s.title,
          s.start_time,
          s.end_time,
          s.duration_minutes,
          s.is_active,
          s.status,
          vaidehiId,
        ]
      );
      sessionIds[s.title] = sRes.rows[0].id;
    }

    // 6. Attempts (exam + practice, graded + pending_review + in_progress)
    const makeResponses = (rScore, rMax, lScore, lMax, wScore, wMax, submittedAt) => ({
      reading: {
        score: rScore,
        maxScore: rMax,
        answers: {
          '1': 'richtig',
          '2': 'falsch',
          '3': 'richtig',
          '4': 'richtig',
          '5': 'falsch',
          '6': 'a',
          '7': 'b',
          '8': 'a',
          '9': 'c',
          '10': 'a',
        },
        submittedAt,
      },
      listening: {
        score: lScore,
        maxScore: lMax,
        answers: { '1': 'b', '2': 'a', '3': 'richtig', '4': 'falsch', '5': 'c' },
        submittedAt,
      },
      ...(wMax > 0
        ? {
            writing: {
              score: wScore,
              maxScore: wMax,
              answers: {
                part1: { vorname: 'Candidate', nachname: 'Test', stadt: 'Nadiad' },
                part2: 'Sehr geehrte Damen und Herren, ich moechte mich fuer den Deutschkurs anmelden.',
              },
              submittedAt,
            },
          }
        : {}),
    });

    const sampleResponsesGraded = makeResponses(12, 15, 10, 15, 12, 15, h(-71));

    const sampleResponsesPending = {
      reading: {
        score: 11,
        maxScore: 15,
        answers: { '1': 'richtig', '2': 'richtig', '3': 'falsch', '4': 'a', '5': 'b' },
        submittedAt: h(-23),
      },
      writing: {
        score: null,
        maxScore: 15,
        answers: {
          part1: { name: 'Vidhi Parekh', datum: '26.12.2026' },
          part2: 'Liebe Anna, danke fuer deine Einladung zur Geburtstagsfeier am Samstag!',
        },
        submittedAt: h(-23),
      },
    };

    const attemptsSpec = [
      // Vidhi Parekh (student) - Exam Graded
      {
        user_id: vidhiId,
        paper_id: 'a1-full-test-1',
        session_id: sessionIds['A1 Full Mock Exam 1'],
        mode: 'exam',
        status: 'graded',
        responses_json: sampleResponsesGraded,
        objective_score: 22,
        objective_max: 30,
        writing_score: 12,
        writing_max: 15,
        writing_feedback: 'Clear structure and polite salutation. Watch verb-second placement in subordinate clauses.',
        graded_by: vaidehiId,
        graded_at: h(-68),
        started_at: h(-72),
        submitted_at: h(-71),
        warning_count: 1,
        warning_events: [{ type: 'tab_blur', at: h(-71.5) }],
      },
      // Vidhi Parekh - Exam Pending Review
      {
        user_id: vidhiId,
        paper_id: 'a1-unit-1',
        session_id: sessionIds['A1 Unit 1 Assessment'],
        mode: 'exam',
        status: 'pending_review',
        responses_json: sampleResponsesPending,
        objective_score: 11,
        objective_max: 15,
        writing_score: null,
        writing_max: 15,
        writing_feedback: null,
        graded_by: null,
        graded_at: null,
        started_at: h(-24),
        submitted_at: h(-23),
        warning_count: 0,
        warning_events: [],
      },
      // Vidhi Parekh - Practice Graded (A1 Unit 5)
      {
        user_id: vidhiId,
        paper_id: 'a1-unit-5',
        session_id: null,
        mode: 'practice',
        status: 'graded',
        responses_json: {
          reading: { score: 9, maxScore: 10, answers: { '1': 'richtig', '2': 'falsch' }, submittedAt: h(-40) },
          listening: { score: 8, maxScore: 10, answers: { '1': 'a', '2': 'b' }, submittedAt: h(-40) },
        },
        objective_score: 17,
        objective_max: 20,
        writing_score: null,
        writing_max: 0,
        writing_feedback: null,
        graded_by: vaidehiId,
        graded_at: h(-39),
        started_at: h(-41),
        submitted_at: h(-40),
        warning_count: 0,
        warning_events: [],
      },
      // Vidhi Parekh - Practice In Progress (A2 Worksheet 12)
      {
        user_id: vidhiId,
        paper_id: 'a2-worksheet-12',
        session_id: null,
        mode: 'practice',
        status: 'in_progress',
        responses_json: {
          reading: { answers: { '1': 'a', '2': 'b' } },
        },
        objective_score: 0,
        objective_max: 15,
        writing_score: null,
        writing_max: 0,
        writing_feedback: null,
        graded_by: null,
        graded_at: null,
        started_at: h(-3),
        submitted_at: null,
        warning_count: 0,
        warning_events: [],
      },
      // Other named students for roster & analytics richness
      {
        user_id: userIds['ananya.sharma@example.com'],
        paper_id: 'a1-full-test-1',
        session_id: sessionIds['A1 Full Mock Exam 1'],
        mode: 'exam',
        status: 'graded',
        responses_json: sampleResponsesGraded,
        objective_score: 26,
        objective_max: 30,
        writing_score: 14,
        writing_max: 15,
        writing_feedback: 'Excellent vocabulary and accurate case endings.',
        graded_by: vaidehiId,
        graded_at: h(-67),
        started_at: h(-72),
        submitted_at: h(-71),
        warning_count: 0,
        warning_events: [],
      },
      {
        user_id: userIds['kabir.patel@example.com'],
        paper_id: 'a1-full-test-1',
        session_id: sessionIds['A1 Full Mock Exam 1'],
        mode: 'exam',
        status: 'graded',
        responses_json: sampleResponsesGraded,
        objective_score: 18,
        objective_max: 30,
        writing_score: 10,
        writing_max: 15,
        writing_feedback: 'Good effort; revise modal verbs and separable prefixes.',
        graded_by: vaidehiId,
        graded_at: h(-66),
        started_at: h(-72),
        submitted_at: h(-71),
        warning_count: 2,
        warning_events: [{ type: 'tab_blur', at: h(-71.8) }, { type: 'fullscreen_exit', at: h(-71.4) }],
      },
      {
        user_id: userIds['diya.nair@example.com'],
        paper_id: 'a2-unit-1',
        session_id: sessionIds['A2 Unit 1 Grammar Check'],
        mode: 'exam',
        status: 'graded',
        responses_json: {
          grammar: { score: 17, maxScore: 20, answers: { '1': 'weil', '2': 'obwohl' }, submittedAt: h(-47) },
        },
        objective_score: 17,
        objective_max: 20,
        writing_score: null,
        writing_max: 0,
        writing_feedback: null,
        graded_by: vaidehiId,
        graded_at: h(-45),
        started_at: h(-48),
        submitted_at: h(-47),
        warning_count: 0,
        warning_events: [],
      },
      {
        user_id: userIds['sanya.kapoor@example.com'],
        paper_id: 'a2-worksheet-16',
        session_id: null,
        mode: 'practice',
        status: 'pending_review',
        responses_json: sampleResponsesPending,
        objective_score: 9,
        objective_max: 15,
        writing_score: null,
        writing_max: 15,
        writing_feedback: null,
        graded_by: null,
        graded_at: null,
        started_at: h(-12),
        submitted_at: h(-11),
        warning_count: 0,
        warning_events: [],
      },
      // Additional A1 Full Mock Exam 1 student (Ishita Verma)
      {
        user_id: userIds['ishita.verma@example.com'],
        paper_id: 'a1-full-test-1',
        session_id: sessionIds['A1 Full Mock Exam 1'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(13, 15, 11, 15, 13, 15, h(-71)),
        objective_score: 24,
        objective_max: 30,
        writing_score: 13,
        writing_max: 15,
        writing_feedback: 'Very good sentence flow and accurate verb conjugation.',
        graded_by: vaidehiId,
        graded_at: h(-66),
        started_at: h(-72),
        submitted_at: h(-71),
        warning_count: 0,
        warning_events: [],
      },
      // Additional A1 Unit 1 Assessment students (Ananya, Kabir, Ishita)
      {
        user_id: userIds['ananya.sharma@example.com'],
        paper_id: 'a1-unit-1',
        session_id: sessionIds['A1 Unit 1 Assessment'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(14, 15, 13, 15, 14, 15, h(-23)),
        objective_score: 27,
        objective_max: 30,
        writing_score: 14,
        writing_max: 15,
        writing_feedback: 'Strong command of A1 vocabulary and articles.',
        graded_by: vaidehiId,
        graded_at: h(-20),
        started_at: h(-24),
        submitted_at: h(-23),
        warning_count: 0,
        warning_events: [],
      },
      {
        user_id: userIds['kabir.patel@example.com'],
        paper_id: 'a1-unit-1',
        session_id: sessionIds['A1 Unit 1 Assessment'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(10, 15, 9, 15, 10, 15, h(-23)),
        objective_score: 19,
        objective_max: 30,
        writing_score: 10,
        writing_max: 15,
        writing_feedback: 'Review question words and noun capitalization.',
        graded_by: vaidehiId,
        graded_at: h(-19),
        started_at: h(-24),
        submitted_at: h(-23),
        warning_count: 1,
        warning_events: [{ type: 'tab_blur', at: h(-23.5) }],
      },
      {
        user_id: userIds['ishita.verma@example.com'],
        paper_id: 'a1-unit-1',
        session_id: sessionIds['A1 Unit 1 Assessment'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(12, 15, 12, 15, 11, 15, h(-23)),
        objective_score: 24,
        objective_max: 30,
        writing_score: 11,
        writing_max: 15,
        writing_feedback: 'Well-structured message; minor preposition errors.',
        graded_by: vaidehiId,
        graded_at: h(-19),
        started_at: h(-24),
        submitted_at: h(-23),
        warning_count: 0,
        warning_events: [],
      },
      // A2 Unit 1 Grammar Check (Vidhi, Vivaan, Sanya)
      {
        user_id: vidhiId,
        paper_id: 'a2-unit-1',
        session_id: sessionIds['A2 Unit 1 Grammar Check'],
        mode: 'exam',
        status: 'graded',
        responses_json: {
          grammar: { score: 16, maxScore: 20, answers: { '1': 'weil', '2': 'obwohl' }, submittedAt: h(-47) },
        },
        objective_score: 16,
        objective_max: 20,
        writing_score: null,
        writing_max: 0,
        writing_feedback: null,
        graded_by: vaidehiId,
        graded_at: h(-45),
        started_at: h(-48),
        submitted_at: h(-47),
        warning_count: 0,
        warning_events: [],
      },
      {
        user_id: userIds['vivaan.joshi@example.com'],
        paper_id: 'a2-unit-1',
        session_id: sessionIds['A2 Unit 1 Grammar Check'],
        mode: 'exam',
        status: 'graded',
        responses_json: {
          grammar: { score: 14, maxScore: 20, answers: { '1': 'weil', '2': 'dass' }, submittedAt: h(-47) },
        },
        objective_score: 14,
        objective_max: 20,
        writing_score: null,
        writing_max: 0,
        writing_feedback: null,
        graded_by: vaidehiId,
        graded_at: h(-45),
        started_at: h(-48),
        submitted_at: h(-47),
        warning_count: 0,
        warning_events: [],
      },
      {
        user_id: userIds['sanya.kapoor@example.com'],
        paper_id: 'a2-unit-1',
        session_id: sessionIds['A2 Unit 1 Grammar Check'],
        mode: 'exam',
        status: 'graded',
        responses_json: {
          grammar: { score: 18, maxScore: 20, answers: { '1': 'weil', '2': 'obwohl' }, submittedAt: h(-47) },
        },
        objective_score: 18,
        objective_max: 20,
        writing_score: null,
        writing_max: 0,
        writing_feedback: null,
        graded_by: vaidehiId,
        graded_at: h(-45),
        started_at: h(-48),
        submitted_at: h(-47),
        warning_count: 0,
        warning_events: [],
      },
      // A2 Full Mock Exam 1 (Vidhi, Diya, Vivaan, Sanya)
      {
        user_id: vidhiId,
        paper_id: 'a2-full-test-1',
        session_id: sessionIds['A2 Full Mock Exam 1'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(13, 15, 12, 15, 13, 15, h(-95)),
        objective_score: 25,
        objective_max: 30,
        writing_score: 13,
        writing_max: 15,
        writing_feedback: 'Consistent A2 performance across reading, listening, and formal email writing.',
        graded_by: vaidehiId,
        graded_at: h(-92),
        started_at: h(-96),
        submitted_at: h(-95),
        warning_count: 0,
        warning_events: [],
      },
      {
        user_id: userIds['diya.nair@example.com'],
        paper_id: 'a2-full-test-1',
        session_id: sessionIds['A2 Full Mock Exam 1'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(14, 15, 13, 15, 14, 15, h(-95)),
        objective_score: 27,
        objective_max: 30,
        writing_score: 14,
        writing_max: 15,
        writing_feedback: 'Excellent control of past tense (Perfekt) and connectors.',
        graded_by: vaidehiId,
        graded_at: h(-92),
        started_at: h(-96),
        submitted_at: h(-95),
        warning_count: 0,
        warning_events: [],
      },
      {
        user_id: userIds['vivaan.joshi@example.com'],
        paper_id: 'a2-full-test-1',
        session_id: sessionIds['A2 Full Mock Exam 1'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(10, 15, 11, 15, 10, 15, h(-95)),
        objective_score: 21,
        objective_max: 30,
        writing_score: 10,
        writing_max: 15,
        writing_feedback: 'Focus on listening detail questions and dative prepositions.',
        graded_by: vaidehiId,
        graded_at: h(-92),
        started_at: h(-96),
        submitted_at: h(-95),
        warning_count: 1,
        warning_events: [{ type: 'tab_blur', at: h(-95.5) }],
      },
      {
        user_id: userIds['sanya.kapoor@example.com'],
        paper_id: 'a2-full-test-1',
        session_id: sessionIds['A2 Full Mock Exam 1'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(12, 15, 12, 15, 12, 15, h(-95)),
        objective_score: 24,
        objective_max: 30,
        writing_score: 12,
        writing_max: 15,
        writing_feedback: 'Solid overall score; expand reasoning in Teil 2.',
        graded_by: vaidehiId,
        graded_at: h(-92),
        started_at: h(-96),
        submitted_at: h(-95),
        warning_count: 0,
        warning_events: [],
      },
      // Additional graded practice attempts for Vidhi Parekh
      {
        user_id: vidhiId,
        paper_id: 'a1-worksheet-1',
        session_id: null,
        mode: 'practice',
        status: 'graded',
        responses_json: makeResponses(11, 15, 10, 15, 0, 0, h(-60)),
        objective_score: 21,
        objective_max: 30,
        writing_score: null,
        writing_max: 0,
        writing_feedback: null,
        graded_by: vaidehiId,
        graded_at: h(-59),
        started_at: h(-61),
        submitted_at: h(-60),
        warning_count: 0,
        warning_events: [],
      },
      {
        user_id: vidhiId,
        paper_id: 'a2-unit-2',
        session_id: null,
        mode: 'practice',
        status: 'graded',
        responses_json: makeResponses(13, 15, 12, 15, 0, 0, h(-30)),
        objective_score: 25,
        objective_max: 30,
        writing_score: null,
        writing_max: 0,
        writing_feedback: null,
        graded_by: vaidehiId,
        graded_at: h(-29),
        started_at: h(-31),
        submitted_at: h(-30),
        warning_count: 0,
        warning_events: [],
      },
    ];

    // Extra published papers for richer practice history
    // (a1-unit-2 and a1-unit-3 are also published)
    await client.query(
      `UPDATE test_papers SET status = 'published', updated_at = NOW()
       WHERE id = ANY($1::text[])`,
      [['a1-unit-2', 'a1-unit-3', 'a1-unit-4', 'a2-unit-3']]
    );

    const extraStudentsA1 = [
      vidhiId,
      userIds['ananya.sharma@example.com'],
      userIds['kabir.patel@example.com'],
      userIds['ishita.verma@example.com'],
    ];
    const extraStudentsA2 = [
      vidhiId,
      userIds['diya.nair@example.com'],
      userIds['vivaan.joshi@example.com'],
      userIds['sanya.kapoor@example.com'],
    ];

    // Add graded attempts for A1 Unit 2, A1 Unit 3, and A2 Unit 2
    for (const [idx, sId] of extraStudentsA1.entries()) {
      const r = 11 + (idx % 4);
      const l = 10 + ((idx + 1) % 5);
      const w = 11 + (idx % 4);
      attemptsSpec.push({
        user_id: sId,
        paper_id: 'a1-unit-2',
        session_id: sessionIds['A1 Unit 2 Listening & Reading'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(r, 15, l, 15, w, 15, h(-143)),
        objective_score: r + l,
        objective_max: 30,
        writing_score: w,
        writing_max: 15,
        writing_feedback: 'Solid comprehension and clear written responses.',
        graded_by: vaidehiId,
        graded_at: h(-140),
        started_at: h(-144),
        submitted_at: h(-143),
        warning_count: 0,
        warning_events: [],
      });
      attemptsSpec.push({
        user_id: sId,
        paper_id: 'a1-unit-3',
        session_id: sessionIds['A1 Unit 3 Checkpoint'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(r + 1, 15, l, 15, w, 15, h(-167)),
        objective_score: r + 1 + l,
        objective_max: 30,
        writing_score: w,
        writing_max: 15,
        writing_feedback: 'Good progress on sentence structure and vocabulary.',
        graded_by: vaidehiId,
        graded_at: h(-164),
        started_at: h(-168),
        submitted_at: h(-167),
        warning_count: 0,
        warning_events: [],
      });
    }

    for (const [idx, sId] of extraStudentsA2.entries()) {
      const r = 12 + (idx % 3);
      const l = 11 + ((idx + 2) % 4);
      const w = 12 + (idx % 3);
      attemptsSpec.push({
        user_id: sId,
        paper_id: 'a2-unit-2',
        session_id: sessionIds['A2 Unit 2 Checkpoint'],
        mode: 'exam',
        status: 'graded',
        responses_json: makeResponses(r, 15, l, 15, w, 15, h(-191)),
        objective_score: r + l,
        objective_max: 30,
        writing_score: w,
        writing_max: 15,
        writing_feedback: 'Good A2 command of subordinate clauses.',
        graded_by: vaidehiId,
        graded_at: h(-188),
        started_at: h(-192),
        submitted_at: h(-191),
        warning_count: 0,
        warning_events: [],
      });
    }

    // More practice history for Vidhi Parekh (student)
    for (const [idx, pId] of ['a1-unit-4', 'a2-unit-3', 'a2-paper-2---goethe', 'a2-worksheet-16'].entries()) {
      attemptsSpec.push({
        user_id: vidhiId,
        paper_id: pId,
        session_id: null,
        mode: 'practice',
        status: 'graded',
        responses_json: makeResponses(12 + (idx % 3), 15, 11 + (idx % 4), 15, 12 + (idx % 3), 15, h(-50 - idx * 8)),
        objective_score: 23 + (idx % 4),
        objective_max: 30,
        writing_score: 12 + (idx % 3),
        writing_max: 15,
        writing_feedback: 'Practice submission reviewed with strong accuracy.',
        graded_by: vaidehiId,
        graded_at: h(-49 - idx * 8),
        started_at: h(-51 - idx * 8),
        submitted_at: h(-50 - idx * 8),
        warning_count: 0,
        warning_events: [],
      });
    }

    // Submitted practice attempts & results for Vaidehi (teacher) so teacher login also has results, analysis & practice history
    for (const [idx, pId] of ['a1-unit-5', 'a1-full-test-1', 'a2-unit-1', 'a2-full-test-1', 'a2-paper-2---goethe'].entries()) {
      attemptsSpec.push({
        user_id: vaidehiId,
        paper_id: pId,
        session_id: null,
        mode: 'practice',
        status: 'graded',
        responses_json: makeResponses(14, 15, 14, 15, 14, 15, h(-35 - idx * 10)),
        objective_score: 28,
        objective_max: 30,
        writing_score: 14,
        writing_max: 15,
        writing_feedback: 'Reference benchmark run.',
        graded_by: adminId,
        graded_at: h(-34 - idx * 10),
        started_at: h(-36 - idx * 10),
        submitted_at: h(-35 - idx * 10),
        warning_count: 0,
        warning_events: [],
      });
    }

    let vidhiPracticeId = null;
    for (const a of attemptsSpec) {
      const aRes = await client.query(
        `INSERT INTO attempts (
          user_id, paper_id, session_id, mode, status, responses_json,
          objective_score, objective_max, writing_score, writing_max,
          writing_feedback, graded_by, graded_at, started_at, submitted_at,
          warning_count, warning_events
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
        RETURNING id`,
        [
          a.user_id,
          a.paper_id,
          a.session_id,
          a.mode,
          a.status,
          JSON.stringify(a.responses_json),
          a.objective_score,
          a.objective_max,
          a.writing_score,
          a.writing_max,
          a.writing_feedback,
          a.graded_by,
          a.graded_at,
          a.started_at,
          a.submitted_at,
          a.warning_count,
          JSON.stringify(a.warning_events),
        ]
      );
      if (a.user_id === vidhiId && a.mode === 'practice' && a.status === 'graded') {
        vidhiPracticeId = aRes.rows[0].id;
      }
    }

    // Practice revision for Vidhi Parekh
    if (vidhiPracticeId) {
      await client.query(
        `INSERT INTO attempt_revisions (
          attempt_id, user_id, revised_responses_json, revealed_questions_json, revised_score, revised_max
        ) VALUES ($1, $2, $3, $4, 19, 20)`,
        [
          vidhiPracticeId,
          vidhiId,
          JSON.stringify({ reading: { '1': 'richtig', '2': 'falsch' }, listening: { '1': 'a', '2': 'c' } }),
          JSON.stringify(['listening:2']),
        ]
      );
    }

    // 7. Notifications
    const notif1 = await client.query(
      `INSERT INTO notifications (title, message, target_role, created_by)
       VALUES ($1, $2, 'all', $3) RETURNING id`,
      [
        'Welcome to German CBT Portal',
        'A1 Unit 5 live exam is open today for Morning A1 Intensive. Good luck!',
        adminId,
      ]
    );
    await client.query(
      `INSERT INTO notifications (title, message, target_role, created_by, target_user_id)
       VALUES ($1, $2, 'student', $3, $4)`,
      [
        'Writing Feedback Available',
        'Vaidehi has graded your A1 Regular Mock Exam 1 writing section.',
        vaidehiId,
        vidhiId,
      ]
    );
    await client.query(
      `INSERT INTO notifications (title, message, target_role, created_by, target_user_id)
       VALUES ($1, $2, 'teacher', $3, $4)`,
      [
        'Pending Writing Review',
        'Vidhi Parekh submitted A1 Unit 1 Assessment and awaits writing evaluation.',
        adminId,
        vaidehiId,
      ]
    );
    await client.query(
      `INSERT INTO notification_reads (notification_id, user_id) VALUES ($1, $2)`,
      [notif1.rows[0].id, vidhiId]
    );

    await client.query('COMMIT');
    console.log('German DB reset and seeded successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('German seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seedGerman();

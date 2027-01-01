import bcrypt from 'bcryptjs';
import * as XLSX from 'xlsx';
import { BadRequestError, ConflictError, NotFoundError } from '../../../core/errors/AppError.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import { presence } from '../../notifications/services/presence.js';
import { publishNotificationEvent } from '../../notifications/services/notificationStream.js';
import * as usersRepo from '../repositories/users.repository.js';

const VALID_ROLES = ['student', 'teacher', 'admin'];
const VALID_LEVELS = ['A1', 'A2', 'B1'];
const VALID_STATUSES = ['pending', 'approved', 'rejected'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9._-]+$/;

function parseCourseLevelsInput({ courseLevels, courseLevel }) {
  if (courseLevels !== undefined) {
    if (!Array.isArray(courseLevels)) {
      throw new BadRequestError('Invalid course levels (must be an array of A1, A2, or B1)');
    }
    const cleaned = courseLevels
      .map((l) => String(l || '').trim().toUpperCase())
      .filter(Boolean);
    for (const lvl of cleaned) {
      if (!VALID_LEVELS.includes(lvl)) {
        throw new BadRequestError('Invalid course level (must be A1, A2, or B1)');
      }
    }
    return {
      provided: true,
      levels: VALID_LEVELS.filter((lvl) => cleaned.includes(lvl)),
    };
  }
  if (courseLevel !== undefined) {
    if (courseLevel === null || courseLevel === '') {
      return { provided: true, levels: [] };
    }
    const lvl = String(courseLevel).trim().toUpperCase();
    if (!VALID_LEVELS.includes(lvl)) {
      throw new BadRequestError('Invalid course level (must be A1, A2, or B1)');
    }
    return { provided: true, levels: [lvl] };
  }
  return { provided: false, levels: undefined };
}

function buildBatchChangeSummary(addedBatchIds, removedBatchIds, nameById) {
  const parts = [];
  if (addedBatchIds.length > 0) {
    parts.push(`Added: ${addedBatchIds.map((bId) => nameById.get(bId) || `#${bId}`).join(', ')}`);
  }
  if (removedBatchIds.length > 0) {
    parts.push(
      `Removed: ${removedBatchIds.map((bId) => nameById.get(bId) || `#${bId}`).join(', ')}`
    );
  }
  return parts.join(' | ');
}

export async function listUsers(query) {
  const { role, status, batchId, tab, courseLevel, sortBy = 'created_at', sortDir = 'desc' } = query;
  const { search, page, limit, isPaged } = parseListParams(query);
  const now = Date.now();
  const onlineIds = presence.onlineIds(now);

  const result = await usersRepo.findUsers({
    role,
    status,
    batchId,
    tab,
    courseLevel,
    sortBy,
    sortDir,
    search,
    page,
    limit,
    isPaged,
    onlineIds,
  });

  const users = result.rows.map((u) => ({ ...u, is_online: presence.isOnline(u.id, now) }));

  if (isPaged) {
    const counts = result.counts || {
      total: users.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      students: 0,
      teachers: 0,
      admins: 0,
    };
    return buildPaginatedResponse('users', users, {
      page: result.safePage,
      limit,
      total: result.total,
      extra: { counts, onlineCount: result.onlineCount },
    });
  }

  return { users, onlineCount: users.filter((u) => u.is_online).length };
}

export async function createUser(body) {
  const {
    username,
    name,
    email,
    mobile,
    qualification,
    password,
    role = 'student',
    status = 'approved',
    courseLevel,
    courseLevels,
    branchId,
  } = body;

  const trimmedName = String(name || '').trim();
  const trimmedEmail = String(email || '').trim().toLowerCase();
  const trimmedMobile = mobile ? String(mobile).trim() : '';
  const trimmedUsername = username
    ? String(username).trim().toLowerCase()
    : trimmedEmail.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '');

  if (trimmedName.length < 2) {
    throw new BadRequestError('Full name must be at least 2 characters');
  }
  if (!EMAIL_RE.test(trimmedEmail)) {
    throw new BadRequestError('Valid email address is required');
  }
  if (trimmedUsername.length < 2 || !USERNAME_RE.test(trimmedUsername)) {
    throw new BadRequestError(
      'Username must be at least 2 characters (letters, numbers, ., _, -)'
    );
  }
  if (trimmedMobile && !/^\d{10}$/.test(trimmedMobile)) {
    throw new BadRequestError('Mobile number must be exactly 10 digits');
  }
  if (!password || String(password).length < 8) {
    throw new BadRequestError('Password must be at least 8 characters');
  }
  if (!VALID_ROLES.includes(role)) {
    throw new BadRequestError('Invalid role');
  }
  const parsedLevels = parseCourseLevelsInput({ courseLevels, courseLevel });
  const normalizedCourseLevels = role === 'student' && parsedLevels.provided ? parsedLevels.levels : [];
  const normalizedCourseLevel = normalizedCourseLevels[0] || null;
  const passwordHash = await bcrypt.hash(password, 10);

  const { conflict, user } = await usersRepo.createUserWithBranch({
    username: trimmedUsername,
    name: trimmedName,
    email: trimmedEmail,
    mobile: trimmedMobile || null,
    qualification: qualification?.trim() || null,
    passwordHash,
    role,
    courseLevel: normalizedCourseLevel,
    courseLevels: normalizedCourseLevels,
    branchId: branchId ? Number(branchId) : null,
    status,
  });

  if (conflict) {
    throw new ConflictError('Email or username already exists');
  }
  return user;
}

export function parseUsersFile(fileBuffer) {
  if (!fileBuffer) {
    throw new BadRequestError('Please upload a CSV or Excel file');
  }
  let wb;
  try {
    wb = XLSX.read(fileBuffer, { type: 'buffer' });
  } catch {
    throw new BadRequestError('Could not parse CSV/Excel file');
  }
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) {
    throw new BadRequestError('The uploaded file has no sheets');
  }
  const rawJson = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' });
  const users = rawJson
    .map((raw, idx) => {
      const map = {};
      for (const [k, v] of Object.entries(raw || {})) {
        map[String(k).trim().toLowerCase().replace(/[\s-]+/g, '_')] = v;
      }
      return {
        row: idx + 2,
        name: String(map.name || map.full_name || '').trim(),
        username: String(map.username || '').trim(),
        email: String(map.email || '').trim().toLowerCase(),
        mobile: String(map.mobile || map.phone || map.mobile_number || '').replace(/\D/g, ''),
        role: String(map.role || 'student').trim().toLowerCase(),
        courseLevel: String(map.course_level || map.course || map.level || '').trim().toUpperCase(),
        branch: String(map.branch || '').trim(),
        qualification: String(map.qualification || '').trim(),
        password: String(map.password || '').trim(),
      };
    })
    .filter((r) => r.name || r.email);

  if (users.length === 0) {
    throw new BadRequestError('No user rows found in the uploaded file');
  }
  return users;
}

export async function bulkCreateUsers(body) {
  const { users: rowsInput, defaultPassword = '', defaultBranchId = null, defaultCourseLevel = '' } =
    body || {};
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) {
    throw new BadRequestError('At least one user row is required');
  }
  if (rowsInput.length > 500) {
    throw new BadRequestError('Maximum 500 users per bulk upload');
  }

  const branches = await usersRepo.findActiveBranches();
  const fallbackBranchId = defaultBranchId ? Number(defaultBranchId) : branches[0]?.id || null;

  const created = [];
  const failed = [];

  for (let idx = 0; idx < rowsInput.length; idx += 1) {
    const raw = rowsInput[idx] || {};
    const rowNum = raw.row || idx + 1;
    const trimmedName = String(raw.name || '').trim();
    const trimmedEmail = String(raw.email || '').trim().toLowerCase();
    const role = String(raw.role || 'student').trim().toLowerCase();
    const trimmedMobile = raw.mobile ? String(raw.mobile).replace(/\D/g, '') : '';
    const rawCourse = String(raw.courseLevel || raw.course_level || defaultCourseLevel || '')
      .trim()
      .toUpperCase();
    const rawPassword = String(raw.password || defaultPassword || '').trim();
    const trimmedUsername = raw.username
      ? String(raw.username).trim().toLowerCase()
      : trimmedEmail.split('@')[0]?.replace(/[^a-zA-Z0-9._-]/g, '') || '';

    const fail = (reason) => {
      failed.push({ row: rowNum, name: trimmedName || '—', email: trimmedEmail || '—', role, reason });
    };

    if (trimmedName.length < 2) {
      fail('Full name is required (min 2 chars)');
      continue;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      fail('Invalid email address');
      continue;
    }
    if (!VALID_ROLES.includes(role)) {
      fail(`Invalid role "${role}" (must be student, teacher, or admin)`);
      continue;
    }
    if (trimmedUsername.length < 2 || !USERNAME_RE.test(trimmedUsername)) {
      fail('Invalid username');
      continue;
    }
    if (trimmedMobile && !/^\d{10}$/.test(trimmedMobile)) {
      fail('Mobile must be 10 digits');
      continue;
    }
    if (rawCourse && !VALID_LEVELS.includes(rawCourse)) {
      fail(`Invalid course level "${rawCourse}" (must be A1, A2, or B1)`);
      continue;
    }
    if (rawPassword.length < 8) {
      fail('Password must be at least 8 characters (provide in file or set Default Password)');
      continue;
    }

    let resolvedBranchId = fallbackBranchId;
    if (raw.branch) {
      const bKey = String(raw.branch).trim().toLowerCase();
      const matched = branches.find(
        (b) => b.name.toLowerCase() === bKey || b.code.toLowerCase() === bKey
      );
      if (!matched) {
        fail(`Unknown branch "${raw.branch}"`);
        continue;
      }
      resolvedBranchId = matched.id;
    }

    const normalizedCourseLevel = role === 'student' && rawCourse ? rawCourse : null;
    try {
      const passwordHash = await bcrypt.hash(rawPassword, 10);
      const { conflict, user } = await usersRepo.createUserWithBranch({
        username: trimmedUsername,
        name: trimmedName,
        email: trimmedEmail,
        mobile: trimmedMobile || null,
        qualification: raw.qualification ? String(raw.qualification).trim() : null,
        passwordHash,
        role,
        courseLevel: normalizedCourseLevel,
        branchId: resolvedBranchId,
        status: 'approved',
        returningCols: 'id, username, name, email, role, course_level',
      });
      if (conflict) {
        fail('Email or username already exists');
        continue;
      }
      created.push(user);
    } catch (err) {
      fail(err.message || 'Database error');
    }
  }

  return {
    created,
    failed,
    summary: {
      total: rowsInput.length,
      createdCount: created.length,
      failedCount: failed.length,
    },
  };
}

export async function updateUserStatus(id, { status, role, courseLevel, courseLevels }) {
  if (!VALID_STATUSES.includes(status)) {
    throw new BadRequestError('Invalid status');
  }
  if (role !== undefined && role !== null && !VALID_ROLES.includes(role)) {
    throw new BadRequestError('Invalid role');
  }
  const parsedLevels = parseCourseLevelsInput({ courseLevels, courseLevel });
  const updateCourse = parsedLevels.provided || (role && role !== 'student');
  const normalizedCourseLevels =
    role && role !== 'student'
      ? []
      : parsedLevels.provided
        ? parsedLevels.levels
        : [];
  const normalizedCourseLevel = normalizedCourseLevels[0] || null;

  const user = await usersRepo.updateUserStatusById(id, {
    status,
    role,
    updateCourse,
    courseLevel: normalizedCourseLevel,
    courseLevels: normalizedCourseLevels,
  });
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return user;
}

export async function updateUserRole(id, role) {
  if (!VALID_ROLES.includes(role)) {
    throw new BadRequestError('Invalid role');
  }
  const user = await usersRepo.updateUserRoleById(id, role);
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return user;
}

export async function updateUser(id, actorUserId, body) {
  const {
    name,
    username,
    email,
    mobile,
    qualification,
    address,
    subject,
    role,
    status,
    batchIds,
    courseLevel,
    courseLevels,
    roleChangeReason,
    batchChangeReason,
  } = body;

  const trimmedName = name !== undefined ? String(name).trim() : undefined;
  const trimmedUsername =
    username !== undefined ? String(username).trim().toLowerCase() : undefined;
  const trimmedEmail = email !== undefined ? String(email).trim().toLowerCase() : undefined;
  const trimmedMobile = mobile !== undefined && mobile !== null ? String(mobile).trim() : '';

  if (trimmedName !== undefined && trimmedName.length < 2) {
    throw new BadRequestError('Full name must be at least 2 characters');
  }
  if (
    trimmedUsername !== undefined &&
    (trimmedUsername.length < 2 || !USERNAME_RE.test(trimmedUsername))
  ) {
    throw new BadRequestError(
      'Username must be at least 2 characters (letters, numbers, ., _, -)'
    );
  }
  if (trimmedEmail !== undefined && !EMAIL_RE.test(trimmedEmail)) {
    throw new BadRequestError('Valid email address is required');
  }
  if (trimmedMobile && !/^\d{10}$/.test(trimmedMobile)) {
    throw new BadRequestError('Mobile number must be exactly 10 digits');
  }
  if (role !== undefined && !VALID_ROLES.includes(role)) {
    throw new BadRequestError('Invalid role');
  }
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    throw new BadRequestError('Invalid status');
  }
  const parsedLevels = parseCourseLevelsInput({ courseLevels, courseLevel });

  try {
    const result = await usersRepo.updateUserWithBatches(
      id,
      actorUserId,
      {
        trimmedName,
        trimmedUsername,
        trimmedEmail,
        trimmedMobile,
        qualification,
        address,
        subject,
        role,
        status,
        batchIds,
        courseLevel: parsedLevels.provided ? parsedLevels.levels[0] || null : undefined,
        courseLevels: parsedLevels.provided ? parsedLevels.levels : undefined,
        roleChangeReason,
        batchChangeReason,
      },
      buildBatchChangeSummary
    );

    if (result.notFound) {
      throw new NotFoundError('User not found');
    }
    if (result.validationError) {
      throw new BadRequestError(result.validationError);
    }
    if (Array.isArray(batchIds)) {
      publishNotificationEvent({ targetUserId: Number(id) });
      publishNotificationEvent({ targetRoles: ['teacher'] });
    }
    return result.user;
  } catch (err) {
    if (err.code === '23505') {
      throw new ConflictError('Email or username already in use');
    }
    throw err;
  }
}

export async function bulkUserAction(actorUserId, body) {
  const {
    userIds,
    action,
    role,
    courseLevel,
    batchIds,
    mode = 'add',
    reason,
    coursePriority = 'student',
  } = body || {};

  if (!Array.isArray(userIds) || userIds.length === 0) {
    throw new BadRequestError('Select at least one user');
  }
  const uniqueUserIds = [...new Set(userIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (uniqueUserIds.length === 0) {
    throw new BadRequestError('No valid user IDs provided');
  }
  if (!['approve', 'reject', 'assign_batches', 'set_course'].includes(action)) {
    throw new BadRequestError('Invalid bulk action');
  }
  if (action === 'approve') {
    if (!['student', 'teacher'].includes(role)) {
      throw new BadRequestError('Role must be student or teacher when approving');
    }
    if (role === 'student' && !VALID_LEVELS.includes(courseLevel || 'A1')) {
      throw new BadRequestError('Course level must be A1, A2, or B1');
    }
  }
  if (action === 'set_course' && !VALID_LEVELS.includes(courseLevel)) {
    throw new BadRequestError('Course level must be A1, A2, or B1');
  }
  if (action === 'assign_batches') {
    if (!Array.isArray(batchIds) || batchIds.length === 0) {
      throw new BadRequestError('Select at least one batch');
    }
    if (!['student', 'batch'].includes(coursePriority)) {
      throw new BadRequestError('Invalid coursePriority (must be student or batch)');
    }
    if (typeof reason !== 'string' || reason.trim().length < 5) {
      throw new BadRequestError('Please provide a reason (at least 5 characters) for batch changes');
    }
  }

  const cleanBatchIds = Array.isArray(batchIds)
    ? [...new Set(batchIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
    : [];
  const trimmedReason = typeof reason === 'string' ? reason.trim() : '';

  const succeeded = [];
  const failed = [];

  for (const targetId of uniqueUserIds) {
    try {
      const outcome = await usersRepo.runBulkUserAction(
        targetId,
        actorUserId,
        { action, role, courseLevel, cleanBatchIds, mode, trimmedReason, coursePriority },
        buildBatchChangeSummary
      );
      if (outcome.failed) failed.push(outcome.failed);
      if (outcome.succeeded) succeeded.push(outcome.succeeded);
    } catch (rowErr) {
      failed.push({ id: targetId, error: rowErr.message || 'Action failed' });
    }
  }

  if (action === 'assign_batches' && succeeded.length > 0) {
    for (const s of succeeded) {
      publishNotificationEvent({ targetUserId: Number(s.id) });
    }
  }

  return {
    succeeded,
    failed,
    summary: { succeeded: succeeded.length, failed: failed.length },
  };
}

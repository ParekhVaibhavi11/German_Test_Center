import { BadRequestError, ForbiddenError, NotFoundError } from '../../../core/errors/AppError.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import * as repo from '../repositories/library.repository.js';
import * as packages from './library.package.js';
import { computePackageHash, exists as fileExists, resolvePaperDir } from './packageUtils.js';
import { candidatePaper } from '../../scoring/paper.js';
import { answerKeyProblems } from '../../scoring/paperValidation.js';

const supported = level => ['A1', 'A2', 'B1'].includes(level);

async function allowedLevelsFor(user) {
  if (user.role !== 'student') return null;
  const individual = (await repo.getCourseLevels(user.id)).filter(supported);
  if (individual.length > 0) return [...new Set(individual)];
  return [...new Set((await repo.listBatchLevels(user.id)).filter(supported))];
}

export async function listLibraryCategories(user, { level }) {
  const allowedLevels = await allowedLevelsFor(user);
  if (allowedLevels?.length === 0) return { categories: [], allowedLevels };
  const categories = await repo.listCategories(allowedLevels, supported(level) ? level : null);
  return allowedLevels ? { categories, allowedLevels } : { categories };
}

export async function listLibrary(user, query) {
  const allowedLevels = await allowedLevelsFor(user);
  const { search, page, limit, isPaged } = parseListParams(query);
  if (allowedLevels?.length === 0) {
    return isPaged
      ? buildPaginatedResponse('papers', [], { page: 1, limit, total: 0, extra: { allowedLevels } })
      : { papers: [], allowedLevels };
  }
  const result = await repo.listPapers(allowedLevels, {
    ...query,
    search,
    page,
    limit,
    isPaged,
    level: supported(query.level) ? query.level : null,
  });
  const papers = await packages.withModules(result.rows);
  const counts = await repo.getCounts();
  if (allowedLevels) for (const paper of papers) delete paper.validation;
  const extra = { counts, ...(allowedLevels ? { allowedLevels } : {}) };
  if (isPaged) {
    return buildPaginatedResponse('papers', papers, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      extra,
    });
  }
  return { papers, ...extra };
}

export async function getPaperDetails(id) {
  const paper = await repo.getDetails(id);
  if (!paper) throw new NotFoundError('Test paper not found');
  const [corrections, durations, replacements, versions] = await Promise.all([
    repo.getCorrections(id),
    packages.getDurations(paper),
    repo.getReplacements(id),
    repo.getVersionHistory(paper.paper_uid || id),
  ]);

  let packageIntegrity = 'missing';
  let diskHash = null;
  try {
    const dirPath = await resolvePaperDir(paper.id, paper.name || '');
    if (await fileExists(dirPath)) {
      diskHash = await computePackageHash(dirPath);
      if (!paper.package_hash) {
        packageIntegrity = 'unhashed';
      } else {
        packageIntegrity = diskHash === paper.package_hash ? 'matches' : 'changed';
      }
    }
  } catch {
    packageIntegrity = 'missing';
  }

  return {
    paper: { ...paper, package_integrity: packageIntegrity, disk_hash: diskHash },
    corrections,
    durations,
    replacements,
    versions,
  };
}

export async function getModuleQuestions(id, module) {
  try {
    return await packages.readQuestions(id, module, await repo.getPaperName(id));
  } catch {
    throw new NotFoundError('Module questions not found');
  }
}

const WORKSHEET_SLUGS = new Set(['worksheet', 'b1-worksheet', 'practice-test']);

function isPracticePaper(paper) {
  if (paper?.usage_mode) return paper.usage_mode === 'practice';
  return WORKSHEET_SLUGS.has(paper?.category_slug);
}

export async function accessiblePaper(user, id, practice = false) {
  const paper = await repo.getPaper(id);
  if (!paper) throw new NotFoundError('Test paper not found');
  const levels = await allowedLevelsFor(user);
  if (levels) {
    const isPractice = isPracticePaper(paper);
    const levelAllowed = paper.status === 'published' && levels.includes(paper.level);
    if (practice) {
      if (!levelAllowed || !isPractice) {
        throw new ForbiddenError('Only published practice papers are available for practice');
      }
      return paper;
    }
    if (!levelAllowed || !isPractice) {
      if (!(await repo.hasAssignment(user.id, id))) {
        throw new ForbiddenError('This test paper is not available for your assigned course');
      }
    }
  }
  return paper;
}

export async function getPaperBundle(user, id) {
  try {
    const paper = await accessiblePaper(user, id);
    const payload = await packages.readPaperBundle(paper);
    if (user.role === 'student') return candidatePaper(payload);
    payload.corrections = await repo.getBundleCorrections(id);
    return payload;
  } catch (error) {
    if (error instanceof ForbiddenError || error instanceof NotFoundError) throw error;
    throw new NotFoundError('Test paper bundle not found');
  }
}

export async function getModuleBundle(id, module) {
  try {
    const name = await repo.getPaperName(id);
    return await packages.readModuleBundle(id, name, module);
  } catch {
    throw new NotFoundError('Module bundle not found');
  }
}

function sanitizeCorrectionValue(original, rawCorrection) {
  const value =
    rawCorrection?.updatedAnswer ??
    rawCorrection?.answer ??
    rawCorrection?.correctAnswer ??
    rawCorrection;
  const weighted = original && typeof original === 'object' && !Array.isArray(original);
  if (!weighted) return value;

  const preservedMarks = original.marks !== undefined ? { marks: original.marks } : {};
  if (Array.isArray(value) || typeof value === 'string') {
    return { ...original, acceptedAnswers: [].concat(value), ...preservedMarks };
  }
  if (value && typeof value === 'object') {
    const { marks: _ignoredMarks, ...rest } = value;
    return { ...original, ...rest, ...preservedMarks };
  }
  return value;
}

export async function saveCorrection(user, id, module, questionId, rawCorrection) {
  if (module === 'writing') {
    throw new BadRequestError('Writing tasks are manually evaluated and cannot be corrected.');
  }
  if (!['listening', 'reading', 'grammar'].includes(module)) {
    throw new BadRequestError(`Invalid module: ${module}`);
  }

  const paper = await repo.getPaper(id);
  if (!paper) throw new NotFoundError('Test paper not found');

  let bundle;
  try {
    bundle = await packages.readModuleBundle(id, paper.name || '', module);
  } catch {
    throw new NotFoundError('Module bundle not found');
  }

  const key = String(questionId);
  const answerMap = bundle.answers?.answers;
  if (!answerMap || !Object.hasOwn(answerMap, key)) {
    if (String(bundle.answers?.wordSearch?.question) === key) {
      throw new BadRequestError('Word Search answers cannot be overridden per question.');
    }
    throw new NotFoundError(`Question ${key} was not found in ${module} answer key.`);
  }
  if (String(bundle.answers?.wordSearch?.question) === key) {
    throw new BadRequestError('Word Search answers cannot be overridden per question.');
  }

  const original = answerMap[key];
  const mergedEntry = sanitizeCorrectionValue(original, rawCorrection);

  const existingCorrections = await repo.getBundleCorrections(id);
  const candidateAnswerKey = structuredClone(answerMap);
  for (const row of existingCorrections) {
    if (row.module !== module || String(row.question_id) === key) continue;
    if (Object.hasOwn(candidateAnswerKey, String(row.question_id))) {
      candidateAnswerKey[String(row.question_id)] = sanitizeCorrectionValue(
        candidateAnswerKey[String(row.question_id)],
        row.correction_json
      );
    }
  }
  candidateAnswerKey[key] = mergedEntry;
  if (bundle.answers?.wordSearch?.question != null) {
    candidateAnswerKey[String(bundle.answers.wordSearch.question)] =
      bundle.answers.wordSearch.acceptedAnswers;
  }

  const problems = answerKeyProblems(bundle.data, candidateAnswerKey);
  if (problems.length) {
    throw new BadRequestError(problems[0]);
  }

  const storedPayload = { updatedAnswer: mergedEntry };
  const correction = await repo.upsertCorrection(id, module, key, storedPayload, user.id);
  return {
    correction: {
      ...correction,
      updated_by_name: correction?.updated_by_name || user.name || null,
      updated_by_role: correction?.updated_by_role || user.role || null,
    },
  };
}

export async function removeCorrection(id, module, questionId) {
  if (module === 'writing') {
    throw new BadRequestError('Writing tasks are manually evaluated.');
  }
  const key = String(questionId);
  const paper = await repo.getPaper(id);
  if (paper) {
    let bundle = null;
    try {
      bundle = await packages.readModuleBundle(id, paper.name || '', module);
    } catch {
      bundle = null;
    }
    if (bundle?.data && bundle?.answers?.answers) {
      const existingCorrections = await repo.getBundleCorrections(id);
      const candidateAnswerKey = structuredClone(bundle.answers.answers);
      for (const row of existingCorrections) {
        if (row.module !== module || String(row.question_id) === key) continue;
        if (Object.hasOwn(candidateAnswerKey, String(row.question_id))) {
          candidateAnswerKey[String(row.question_id)] = sanitizeCorrectionValue(
            candidateAnswerKey[String(row.question_id)],
            row.correction_json
          );
        }
      }
      if (bundle.answers?.wordSearch?.question != null) {
        candidateAnswerKey[String(bundle.answers.wordSearch.question)] =
          bundle.answers.wordSearch.acceptedAnswers;
      }
      const problems = answerKeyProblems(bundle.data, candidateAnswerKey);
      if (problems.length) {
        throw new BadRequestError(problems[0]);
      }
    }
  }
  await repo.deleteCorrection(id, module, key);
  return { message: 'Original answer restored.' };
}

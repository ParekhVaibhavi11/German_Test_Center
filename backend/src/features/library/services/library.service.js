import { ForbiddenError, NotFoundError } from '../../../core/errors/AppError.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import * as repo from '../repositories/library.repository.js';
import * as packages from './library.package.js';
import { candidatePaper } from '../../scoring/paper.js';

const supported = level => ['A1', 'A2', 'B1'].includes(level);

async function allowedLevelsFor(user) {
  if (user.role !== 'student') return null;
  const individual = await repo.getCourseLevel(user.id);
  if (supported(individual)) return [individual];
  return (await repo.listBatchLevels(user.id)).filter(supported);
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
  const corrections = await repo.getCorrections(id);
  const durations = await packages.getDurations(paper);
  return { paper, corrections, durations };
}

export async function getModuleQuestions(id, module) {
  try {
    return await packages.readQuestions(id, module, await repo.getPaperName(id));
  } catch {
    throw new NotFoundError('Module questions not found');
  }
}

export async function accessiblePaper(user, id, practice = false) {
  const paper = await repo.getPaper(id);
  if (!paper) throw new NotFoundError('Test paper not found');
  const levels = await allowedLevelsFor(user);
  if (levels && (paper.status !== 'published' || !levels.includes(paper.level))) {
    if (practice || !(await repo.hasAssignment(user.id, id))) {
      throw new ForbiddenError('This test paper is not available for your assigned course');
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

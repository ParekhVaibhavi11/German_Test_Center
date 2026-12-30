import { ConflictError, NotFoundError } from '../../../core/errors/AppError.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import * as categoriesRepo from '../repositories/categories.repository.js';

function toSlug(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function listCategories(query) {
  const { search, page, limit, isPaged } = parseListParams(query);
  const level =
    query.level && query.level !== 'all' ? String(query.level).trim().toUpperCase() : '';

  const { rows, total, safePage, levelCounts } = await categoriesRepo.findCategories({
    level,
    search,
    limit,
    offset: { page },
    isPaged,
  });

  const countsByLevel = Object.fromEntries(levelCounts.map((r) => [r.level, r.count]));
  const allCount = Object.values(countsByLevel).reduce((sum, n) => sum + Number(n || 0), 0);
  const counts = { all: allCount, ...countsByLevel };

  if (isPaged) {
    return buildPaginatedResponse('categories', rows, {
      page: safePage,
      limit,
      total,
      extra: { counts },
    });
  }

  return { data: rows, categories: rows, counts };
}

export async function createCategory({ level, name }) {
  try {
    return await categoriesRepo.insertCategory({
      level: level.trim().toUpperCase(),
      name: name.trim(),
      slug: toSlug(name),
    });
  } catch (err) {
    if (err.code === '23505') {
      throw new ConflictError('Category already exists for this level');
    }
    throw err;
  }
}

export async function updateCategory(id, { name, level }) {
  const category = await categoriesRepo.updateCategoryById(id, {
    name: name?.trim() ?? null,
    slug: name ? toSlug(name) : null,
    level: level ? level.trim().toUpperCase() : null,
  });
  if (!category) {
    throw new NotFoundError('Category not found');
  }
  return category;
}

export async function deleteCategory(id) {
  await categoriesRepo.deleteCategoryById(id);
}

export async function assignCategoryTests(id, testIds = []) {
  await categoriesRepo.replaceCategoryTestAssignments(id, testIds);
}

/**
 * Parse standardized list query parameters (`search`/`q`, `page`, `limit`/`pageSize`).
 */
export function parseListParams(query = {}, { defaultLimit = 25, maxLimit = 100 } = {}) {
  const rawSearch = query.search ?? query.q ?? '';
  const search = String(rawSearch).trim();
  const isPaged =
    query.page !== undefined ||
    query.limit !== undefined ||
    query.pageSize !== undefined;

  const parsedPage = Number.parseInt(query.page, 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const rawLimit = query.limit ?? query.pageSize;
  const parsedLimit = Number.parseInt(rawLimit, 10);
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit >= 1
      ? Math.min(parsedLimit, maxLimit)
      : defaultLimit;

  const offset = (page - 1) * limit;
  return { search, page, limit, offset, isPaged };
}

/**
 * Build standardized `{ data, pagination }` response while preserving
 * the resource-specific array property (`users`, `batches`, `papers`, etc.).
 */
export function buildPaginatedResponse(resourceKey, rows, { page, limit, total, extra = {} }) {
  const safeTotal = Math.max(0, Number(total || 0));
  const safeLimit = Math.max(1, Number(limit || 25));
  const totalPages = Math.max(1, Math.ceil(safeTotal / safeLimit));
  const safePage = Math.min(Math.max(1, Number(page || 1)), totalPages);

  return {
    data: rows,
    [resourceKey]: rows,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: safeTotal,
      totalPages,
    },
    ...extra,
  };
}

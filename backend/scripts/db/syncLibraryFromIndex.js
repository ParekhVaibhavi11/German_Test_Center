import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: new URL('../../.env', import.meta.url) });

const { pool, withTransaction } = await import('../../src/core/config/db.js');
const { TESTS_ROOT } = await import('../../src/features/library/services/packageUtils.js');

const STATUS_RANK = { published: 0, draft: 1, archived: 2 };

function slugifyId(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-');
}

async function main() {
  const indexPath = path.join(TESTS_ROOT, 'index.json');
  const raw = await fs.readFile(indexPath, 'utf8');
  const entries = JSON.parse(raw.replace(/^\uFEFF/, ''));
  if (!Array.isArray(entries)) {
    throw new Error(`Expected JSON array in ${indexPath}`);
  }

  let synced = 0;
  let removed = 0;

  await withTransaction(async (client) => {
    await client.query(`ALTER TABLE test_papers DISABLE TRIGGER immutable_paper`);
    try {
      const { rows: categories } = await client.query(`SELECT id, level, slug FROM test_categories`);
      const catMap = new Map();
      for (const c of categories) {
        catMap.set(`${c.level}:${c.slug}`, c.id);
        if (c.level === 'B1' && c.slug.startsWith('b1-')) {
          catMap.set(`B1:${c.slug.slice(3)}`, c.id);
        }
      }

      const canonicalIds = new Set();

      for (const entry of entries) {
        const canonicalId = String(entry.paperId || slugifyId(entry.id)).trim();
        const name = String(entry.name || entry.id || canonicalId).trim();
        const level = String(entry.level || 'A1').trim().toUpperCase();
        const categorySlug = String(entry.categorySlug || '').trim().toLowerCase();
        const categoryId = catMap.get(`${level}:${categorySlug}`) || null;
        canonicalIds.add(canonicalId);

        const { rows: group } = await client.query(
          `SELECT * FROM test_papers
           WHERE id = $1 OR id ~ $2
           ORDER BY content_version DESC, id ASC`,
          [canonicalId, `^${canonicalId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-v[0-9]+$`]
        );

        group.sort((a, b) => {
          const sr = (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9);
          if (sr !== 0) return sr;
          return (b.content_version || 1) - (a.content_version || 1);
        });

        const best = group[0] || null;
        const hasBase = group.some((r) => r.id === canonicalId);
        const bestStatus = best?.status || 'draft';

        if (!hasBase) {
          await client.query(
            `INSERT INTO test_papers (
               id, paper_uid, content_version, name, level, category_id, status,
               package_hash, validation, published_at, source_metadata
             )
             VALUES ($1, $1, 1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              canonicalId,
              name,
              level,
              categoryId,
              bestStatus,
              best?.package_hash || null,
              best?.validation ? JSON.stringify(best.validation) : null,
              best?.published_at || null,
              best?.source_metadata ? JSON.stringify(best.source_metadata) : '{}',
            ]
          );
        } else {
          await client.query(
            `UPDATE test_papers
             SET paper_uid = $1,
                 content_version = 1,
                 name = $2,
                 level = $3,
                 category_id = COALESCE($4, category_id),
                 status = $5,
                 package_hash = COALESCE($6, package_hash),
                 validation = COALESCE($7, validation),
                 published_at = COALESCE(published_at, $8),
                 replaces_test_id = NULL,
                 updated_at = NOW()
             WHERE id = $1`,
            [
              canonicalId,
              name,
              level,
              categoryId,
              bestStatus,
              best?.package_hash || null,
              best?.validation ? JSON.stringify(best.validation) : null,
              best?.published_at || null,
            ]
          );
        }

        const versionRows = group.filter((r) => r.id !== canonicalId);
        for (const dup of versionRows) {
          await client.query(`UPDATE exam_sessions SET paper_id = $1 WHERE paper_id = $2`, [canonicalId, dup.id]);
          await client.query(`UPDATE attempts SET paper_id = $1 WHERE paper_id = $2`, [canonicalId, dup.id]);
          await client.query(`UPDATE test_papers SET replaces_test_id = NULL WHERE replaces_test_id = $1`, [dup.id]);
          await client.query(`DELETE FROM test_papers WHERE id = $1`, [dup.id]);
          removed += 1;
        }

        synced += 1;
      }

      // Clean up any leftover -vN rows not matched above
      const { rows: leftovers } = await client.query(
        `SELECT id FROM test_papers WHERE id ~ '-v[0-9]+$'`
      );
      for (const row of leftovers) {
        const baseId = row.id.replace(/-v\d+$/i, '');
        if (canonicalIds.has(baseId)) {
          await client.query(`UPDATE exam_sessions SET paper_id = $1 WHERE paper_id = $2`, [baseId, row.id]);
          await client.query(`UPDATE attempts SET paper_id = $1 WHERE paper_id = $2`, [baseId, row.id]);
        }
        await client.query(`UPDATE test_papers SET replaces_test_id = NULL WHERE replaces_test_id = $1`, [row.id]);
        await client.query(`DELETE FROM test_papers WHERE id = $1`, [row.id]);
        removed += 1;
      }
    } finally {
      await client.query(`ALTER TABLE test_papers ENABLE TRIGGER immutable_paper`);
    }
  });

  console.log(JSON.stringify({ indexEntries: entries.length, synced, removed }, null, 2));
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

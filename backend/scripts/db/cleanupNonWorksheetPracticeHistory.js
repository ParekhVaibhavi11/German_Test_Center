import 'dotenv/config';
import { pool, withTransaction } from '../../src/core/config/db.js';

const dryRun = process.argv.includes('--dry-run');

const TARGET_WHERE = `
  a.mode = 'practice'
  AND EXISTS (
    SELECT 1
    FROM test_papers tp
    LEFT JOIN test_categories tc ON tc.id = tp.category_id
    WHERE tp.id = a.paper_id
      AND (tc.slug IS NULL OR tc.slug NOT IN ('worksheet', 'b1-worksheet'))
  )
`;

async function main() {
  const { rows: summary } = await pool.query(`
    SELECT
      COALESCE(tc.name, 'Unassigned') AS paper_type,
      COUNT(*)::int AS attempt_count,
      COUNT(DISTINCT a.user_id)::int AS student_count
    FROM attempts a
    INNER JOIN test_papers tp ON tp.id = a.paper_id
    LEFT JOIN test_categories tc ON tc.id = tp.category_id
    WHERE ${TARGET_WHERE}
    GROUP BY COALESCE(tc.name, 'Unassigned')
    ORDER BY paper_type ASC
  `);

  const totalToDelete = summary.reduce((acc, row) => acc + row.attempt_count, 0);
  console.log('Non-worksheet practice attempts matching cleanup:', {
    dryRun,
    totalToDelete,
    breakdown: summary,
  });

  if (dryRun || totalToDelete === 0) {
    await pool.end();
    return;
  }

  const deletedCount = await withTransaction(async (client) => {
    const res = await client.query(`
      DELETE FROM attempts a
      WHERE ${TARGET_WHERE}
    `);
    return res.rowCount || 0;
  });

  const { rows: verifyRows } = await pool.query(`
    SELECT COUNT(*)::int AS remaining
    FROM attempts a
    WHERE ${TARGET_WHERE}
  `);

  console.log('Cleanup complete:', {
    deletedCount,
    remainingNonWorksheetPractice: verifyRows[0]?.remaining ?? 0,
  });

  await pool.end();
}

main().catch(async (err) => {
  console.error('Cleanup failed:', err);
  await pool.end().catch(() => {});
  process.exit(1);
});

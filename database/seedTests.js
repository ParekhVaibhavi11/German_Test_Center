import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../backend/src/core/config/db.js';
import { TESTS_ROOT, computePackageHash, validatePackage } from '../backend/src/features/library/services/packageUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_TESTS_DIR = path.resolve(__dirname, '../frontend/tests');

async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(s, d);
    } else {
      await fs.copyFile(s, d);
    }
  }
}

async function seedTests() {
  const indexPath = path.join(FRONTEND_TESTS_DIR, 'index.json');
  const raw = await fs.readFile(indexPath, 'utf8');
  const list = JSON.parse(raw);

  const catRes = await pool.query('SELECT id, level, slug FROM test_categories');
  const cats = catRes.rows;

  let count = 0;
  for (const item of list) {
    const folderName = typeof item === 'string' ? item : item.id;
    const srcDir = path.join(FRONTEND_TESTS_DIR, folderName);
    const cleanId = folderName.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
    const destDir = path.join(TESTS_ROOT, cleanId);

    await copyDir(srcDir, destDir);

    let title = folderName;
    let level = 'A1';
    try {
      const cfg = JSON.parse(await fs.readFile(path.join(destDir, 'config.json'), 'utf8'));
      title = cfg.title || cfg.name || folderName;
      if (String(cfg.level || title).toUpperCase().includes('A2')) level = 'A2';
    } catch {
      // use defaults
    }

    const isUnit = title.toLowerCase().includes('unit');
    const isPractice = title.toLowerCase().includes('practice');
    const slug = isUnit ? 'unit-test' : isPractice ? 'practice-test' : 'full-test';
    const cat = cats.find((c) => c.level === level && c.slug === slug);

    const validation = await validatePackage(destDir);
    const packageHash = await computePackageHash(destDir);

    await pool.query(
      `INSERT INTO test_papers (id, name, level, category_id, status, package_hash, validation)
       VALUES ($1, $2, $3, $4, 'published', $5, $6)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         level = EXCLUDED.level,
         category_id = COALESCE(test_papers.category_id, EXCLUDED.category_id),
         package_hash = EXCLUDED.package_hash,
         validation = EXCLUDED.validation,
         updated_at = NOW()`,
      [cleanId, title, level, cat?.id || null, packageHash, JSON.stringify(validation)]
    );
    count++;
  }

  console.log(`Seeded ${count} test papers into ${TESTS_ROOT} and PostgreSQL.`);
  await pool.end();
}

seedTests().catch((err) => {
  console.error('Seed tests failed:', err);
  process.exit(1);
});

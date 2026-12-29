import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { pool } from '../../src/core/config/db.js';
import { TESTS_ROOT } from '../../src/features/library/services/packageUtils.js';
import { runControlledSeed } from '../../src/features/library/services/seedService.js';

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    publish: true,
    sourceRoot: fileURLToPath(new URL('../../../German-tests/', import.meta.url)),
    limit: null,
    filter: null,
    reportPath: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run' || arg === '--validate-only') opts.dryRun = true;
    else if (arg === '--no-publish') opts.publish = false;
    else if (arg === '--publish') opts.publish = true;
    else if (arg === '--include-worksheets') opts.includeWorksheets = true;
    else if (arg === '--source' && argv[i + 1]) opts.sourceRoot = path.resolve(argv[++i]);
    else if (arg === '--limit' && argv[i + 1]) opts.limit = Number(argv[++i]);
    else if (arg === '--filter' && argv[i + 1]) opts.filter = argv[++i];
    else if (arg === '--report' && argv[i + 1]) opts.reportPath = path.resolve(argv[++i]);
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const report = await runControlledSeed(pool, {
      sourceRoot: opts.sourceRoot,
      targetRoot: TESTS_ROOT,
      dryRun: opts.dryRun,
      publish: opts.publish,
      includeWorksheets: opts.includeWorksheets,
      limit: opts.limit,
      filter: opts.filter,
    });

    if (opts.reportPath) {
      await fs.mkdir(path.dirname(opts.reportPath), { recursive: true });
      await fs.writeFile(opts.reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    }

    console.log(JSON.stringify({ summary: report.summary, dryRun: report.dryRun, sourceRoot: report.sourceRoot }, null, 2));
    const failures = report.results.filter((r) => r.errors?.length);
    if (failures.length) {
      console.log(`\nFailed packages (${failures.length}):`);
      for (const f of failures.slice(0, 20)) {
        console.log(` - ${f.entry}: ${f.errors.join('; ')}`);
      }
      if (opts.dryRun && report.summary.passed === 0) {
        process.exitCode = 1;
      }
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Seed tests failed:', err);
  process.exit(1);
});

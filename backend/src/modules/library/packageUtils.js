import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const TESTS_ROOT = process.env.TESTS_ROOT
  ? path.resolve(process.env.TESTS_ROOT)
  : path.resolve(__dirname, '../../../data/test-papers');

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

export async function validatePackage(dirPath) {
  const errors = [];
  const modules = {};

  const configPath = path.join(dirPath, 'config.json');
  if (!(await exists(configPath))) {
    errors.push('Missing config.json');
  } else {
    try {
      JSON.parse(await fs.readFile(configPath, 'utf8'));
    } catch {
      errors.push('Invalid JSON in config.json');
    }
  }

  for (const mod of ['listening', 'reading', 'grammar']) {
    const modDir = path.join(dirPath, mod);
    if (await exists(modDir)) {
      const qPath = path.join(modDir, 'questions.json');
      const aPath = path.join(modDir, 'answers.json');
      let qCount = 0;
      if (!(await exists(qPath))) {
        errors.push(`Missing ${mod}/questions.json`);
      } else {
        try {
          const qData = JSON.parse(await fs.readFile(qPath, 'utf8'));
          qCount = Array.isArray(qData) ? qData.length : (qData.questions?.length || 0);
        } catch {
          errors.push(`Invalid JSON in ${mod}/questions.json`);
        }
      }
      if (!(await exists(aPath))) {
        errors.push(`Missing ${mod}/answers.json`);
      }
      modules[mod] = { present: true, count: qCount };
    }
  }

  const writingDir = path.join(dirPath, 'writing');
  if (await exists(writingDir)) {
    const tPath = path.join(writingDir, 'tasks.json');
    let tCount = 0;
    if (!(await exists(tPath))) {
      errors.push('Missing writing/tasks.json');
    } else {
      try {
        const tData = JSON.parse(await fs.readFile(tPath, 'utf8'));
        tCount = Array.isArray(tData) ? tData.length : (tData.tasks?.length || 1);
      } catch {
        errors.push('Invalid JSON in writing/tasks.json');
      }
    }
    modules.writing = { present: true, count: tCount };
  }

  if (Object.keys(modules).length === 0) {
    errors.push('No valid module folders found (listening, reading, grammar, writing)');
  }

  return {
    passed: errors.length === 0,
    errors,
    modules,
  };
}

export async function computePackageHash(dirPath) {
  const hash = crypto.createHash('sha256');
  async function walk(current) {
    const entries = (await fs.readdir(current, { withFileTypes: true }))
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else {
        const rel = path.relative(dirPath, full).replace(/\\/g, '/');
        hash.update(rel);
        hash.update(await fs.readFile(full));
      }
    }
  }
  await walk(dirPath);
  return hash.digest('hex');
}

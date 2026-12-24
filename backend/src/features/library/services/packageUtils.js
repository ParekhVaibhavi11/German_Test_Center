import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const TESTS_ROOT = process.env.TESTS_ROOT
  ? path.resolve(process.env.TESTS_ROOT)
  : path.resolve(__dirname, '../../../../data/tests');

export async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

export async function resolvePaperDir(id, name = '') {
  const byId = path.join(TESTS_ROOT, id);
  if (await exists(byId)) return byId;

  if (name) {
    const byName = path.join(TESTS_ROOT, name);
    if (await exists(byName)) return byName;
  }

  try {
    const entries = await fs.readdir(TESTS_ROOT, { withFileTypes: true });
    const targetSlug = String(id).toLowerCase();
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const slug = entry.name.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
      if (slug === targetSlug) {
        return path.join(TESTS_ROOT, entry.name);
      }
    }
  } catch {
    // ignore
  }

  return byId;
}

export async function readJsonClean(filePath) {
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw.replace(/^\uFEFF/, ''));
}

export async function validatePackage(dirPath) {
  const errors = [];
  const modules = {};

  const configPath = path.join(dirPath, 'config.json');
  if (!(await exists(configPath))) {
    errors.push('Missing config.json');
  } else {
    try {
      await readJsonClean(configPath);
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
          const qData = await readJsonClean(qPath);
          if (Array.isArray(qData)) {
            qCount = qData.length;
          } else if (Array.isArray(qData.sections)) {
            qCount = qData.sections.reduce(
              (sum, s) => sum + (s.questions?.length || s.items?.length || 0),
              0
            );
          } else {
            qCount = qData.questions?.length || 0;
          }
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
        const tData = await readJsonClean(tPath);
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

const VALID_TIMED_MODULES = ['listening', 'reading', 'grammar', 'writing'];

function moduleJsonPath(dirPath, mod) {
  return path.join(dirPath, mod, mod === 'writing' ? 'tasks.json' : 'questions.json');
}

export async function readModuleDurations(dirPath) {
  const durations = {};
  let config = null;
  const configPath = path.join(dirPath, 'config.json');
  if (await exists(configPath)) {
    try {
      config = await readJsonClean(configPath);
    } catch {
      config = null;
    }
  }

  for (const mod of VALID_TIMED_MODULES) {
    const jsonFile = moduleJsonPath(dirPath, mod);
    const hasMod = await exists(jsonFile);
    if (!hasMod) continue;

    let mins = Number(config?.durations?.[mod]);
    if (!Number.isFinite(mins) || mins <= 0) {
      try {
        const modData = await readJsonClean(jsonFile);
        mins = Number(modData?.durationMinutes);
      } catch {
        mins = NaN;
      }
    }
    if (Number.isFinite(mins) && mins > 0) {
      durations[mod] = Math.round(mins);
    }
  }
  return durations;
}

export async function updatePackageDurations(dirPath, rawDurations = {}) {
  if (!rawDurations || typeof rawDurations !== 'object') return {};

  const clean = {};
  for (const mod of VALID_TIMED_MODULES) {
    if (rawDurations[mod] === undefined || rawDurations[mod] === null || rawDurations[mod] === '') continue;
    const mins = Number(rawDurations[mod]);
    if (!Number.isInteger(mins) || mins < 1 || mins > 240) {
      throw new Error(`Invalid duration for ${mod}: must be an integer between 1 and 240 minutes`);
    }
    clean[mod] = mins;
  }

  if (Object.keys(clean).length === 0) {
    return readModuleDurations(dirPath);
  }

  const configPath = path.join(dirPath, 'config.json');
  if (await exists(configPath)) {
    const config = await readJsonClean(configPath);
    config.durations = { ...(config.durations || {}), ...clean };
    await fs.writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  }

  for (const [mod, mins] of Object.entries(clean)) {
    const jsonFile = moduleJsonPath(dirPath, mod);
    if (await exists(jsonFile)) {
      const modData = await readJsonClean(jsonFile);
      if (modData && typeof modData === 'object' && !Array.isArray(modData)) {
        modData.durationMinutes = mins;
        await fs.writeFile(jsonFile, `${JSON.stringify(modData, null, 2)}\n`, 'utf8');
      }
    }
  }

  return readModuleDurations(dirPath);
}

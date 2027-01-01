import crypto from 'node:crypto';
import { answerKeyProblems, collectAssets, collectQuestions } from '../../scoring/paperValidation.js';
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

export async function validatePackage(
  dirPath,
  catalogId = path.basename(dirPath),
  paperUid = catalogId,
  expectedLevel = null
) {
  const errors = [];
  const modules = {};
  const read = async relative => {
    const data = await readJsonClean(path.join(dirPath, relative));
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('expected an object');
    if (data.schemaVersion != null && data.schemaVersion !== 1) throw new Error('unsupported schema version');
    return data;
  };
  let config;
  try {
    config = await read('config.json');
  } catch {
    return { passed: false, errors: ['Missing or invalid config.json'], modules };
  }
  // A versioned database ID can change while the package keeps its permanent paperId.
  if (config.paperId != null) {
    if (config.paperId !== paperUid) errors.push('config.json paperId must match ' + paperUid);
  } else if ((config.testId ?? config.id) !== catalogId) {
    errors.push('config.json testId or id must match ' + catalogId);
  }
  if (config.level != null) {
    const cfgLevel = String(config.level).trim().toUpperCase();
    if (!['A1', 'A2', 'B1'].includes(cfgLevel)) {
      errors.push('config.json level must be A1, A2, or B1');
    } else if (expectedLevel && cfgLevel !== String(expectedLevel).trim().toUpperCase()) {
      errors.push(`config.json level (${cfgLevel}) does not match paper level (${expectedLevel})`);
    }
  }
  const declared = config.sections ?? ['listening', 'reading', 'writing'];
  if (!Array.isArray(declared) || !declared.length || new Set(declared).size !== declared.length ||
      declared.some(mod => !VALID_TIMED_MODULES.includes(mod))) {
    return { passed: false, errors: ['Invalid or duplicate config sections'], modules };
  }
  for (const mod of declared) {
    const writing = mod === 'writing';
    const bodyPath = mod + (writing ? '/tasks.json' : '/questions.json');
    const answersPath = mod + '/answers.json';
    let file = bodyPath;
    try {
      const body = await read(bodyPath);
      file = answersPath;
      const keys = writing && !(await exists(path.join(dirPath, file))) ? {} : await read(file);
      const answers = { ...keys.answers };
      if (keys.wordSearch?.question && keys.wordSearch.acceptedAnswers) {
        answers[keys.wordSearch.question] = keys.wordSearch.acceptedAnswers;
      }
      file = bodyPath;
      const count = writing ? (Array.isArray(body.tasks) && body.tasks.length)
        : collectQuestions(body).questions.size;
      modules[mod] = { present: true, count: count || 0 };
      if (!count) errors.push(mod + ': no questions or tasks');
      const minutes = Number(body.durationMinutes ?? config.durations?.[mod]);
      if (!Number.isFinite(minutes) || minutes <= 0) errors.push(mod + ': invalid duration');
      if (config.durations?.[mod] != null && minutes !== Number(config.durations[mod])) {
        errors.push(mod + ': config and body duration disagree');
      }
      errors.push(...answerKeyProblems(body, answers).map(issue => mod + ': ' + issue));
      const assets = collectAssets(body);
      if (mod === 'listening' && body.audioMode !== 'perTask' && config.audio !== null) {
        assets.push(config.audio || 'listening/audio.mp3');
      }
      for (const ref of new Set(assets)) {
        if (/^(https?:|data:|blob:)/i.test(ref)) continue;
        const relative = path.relative(dirPath, path.resolve(dirPath, ref));
        const valid = !relative.startsWith('..') && !path.isAbsolute(relative);
        const stat = valid && await fs.stat(path.join(dirPath, relative)).catch(() => null);
        if (!stat || !stat.isFile() || !stat.size) errors.push(mod + ': missing asset ' + ref);
      }
    } catch {
      errors.push('Missing or invalid ' + file);
    }
  }
  return { passed: errors.length === 0, errors, modules };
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
    if (Array.isArray(config?.sections) && !config.sections.includes(mod)) continue;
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

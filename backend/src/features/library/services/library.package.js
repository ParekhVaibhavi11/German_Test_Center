import fs from 'node:fs/promises';
import path from 'node:path';
import { TESTS_ROOT, exists as fileExists, readJsonClean, readModuleDurations, resolvePaperDir } from './packageUtils.js';

export async function withModules(rows) {
  const normalizeSlug = (s) => String(s || '').toLowerCase().replace(/[\s_-]+/g, '-');
  let dirEntries = [];
  try {
    dirEntries = await fs.readdir(TESTS_ROOT, { withFileTypes: true });
  } catch {
    dirEntries = [];
  }
  const dirMap = new Map(
    dirEntries
      .filter((e) => e.isDirectory() && e.name !== '.kilo')
      .map((e) => [normalizeSlug(e.name), path.join(TESTS_ROOT, e.name)])
  );

  return Promise.all(
    rows.map(async (paper) => {
      if (Array.isArray(paper.validation?.modules) && paper.validation.modules.length > 0) {
        return { ...paper, modules: paper.validation.modules };
      }
      try {
        // A directory missing from the listing index previously yielded no detected modules.
        const dir = dirMap.get(normalizeSlug(paper.id)) ?? dirMap.get(normalizeSlug(paper.paper_uid || paper.name || ''));
        if (!dir) return { ...paper, modules: [] };
        const modules = [];
        if (
          (await fileExists(path.join(dir, 'listening', 'questions.json'))) &&
          (await fileExists(path.join(dir, 'listening', 'answers.json')))
        ) {
          modules.push('listening');
        }
        if (
          (await fileExists(path.join(dir, 'reading', 'questions.json'))) &&
          (await fileExists(path.join(dir, 'reading', 'answers.json')))
        ) {
          modules.push('reading');
        }
        if (
          (await fileExists(path.join(dir, 'grammar', 'questions.json'))) &&
          (await fileExists(path.join(dir, 'grammar', 'answers.json')))
        ) {
          modules.push('grammar');
        }
        if (await fileExists(path.join(dir, 'writing', 'tasks.json'))) {
          modules.push('writing');
        }
        const config = await readJsonClean(path.join(dir, 'config.json'));
        const declared = Array.isArray(config.sections)
          ? config.sections.filter(mod => modules.includes(mod)) : modules;
        return { ...paper, modules: declared };
      } catch {
        return { ...paper, modules: [] };
      }
    })
  );
}

export async function getDurations(paper) {
  const dir = await resolvePaperDir(paper.id, paper.name || '');
  return readModuleDurations(dir).catch(() => ({}));
}

export async function readQuestions(id, module, name) {
  const modDir = path.join(await resolvePaperDir(id, name), module);
  const qFile = module === 'writing' ? 'tasks.json' : 'questions.json';
  const qPath = path.join(modDir, qFile);
  const aPath = path.join(modDir, 'answers.json');

  const questions = JSON.parse(await fs.readFile(qPath, 'utf8'));
  let answers = {};
  try {
    answers = JSON.parse(await fs.readFile(aPath, 'utf8'));
  } catch {
    answers = {};
  }
  return { questions, answers };
}

export async function readPaperBundle(paper) {
  const baseDir = await resolvePaperDir(paper.id, paper.name || '');
  const config = await readJsonClean(path.join(baseDir, 'config.json'));
  const declaredSections = Array.isArray(config.sections)
    ? config.sections
    : ['listening', 'reading', 'grammar', 'writing'];

  const tryRead = async (rel) => {
    try {
      return await readJsonClean(path.join(baseDir, rel));
    } catch {
      return null;
    }
  };

  const modules = [];
  const payload = { paper, config, modules };

  for (const mod of ['listening', 'reading', 'grammar', 'writing']) {
    if (!declaredSections.includes(mod)) continue;
    if (mod === 'writing') {
      if (await fileExists(path.join(baseDir, 'writing', 'tasks.json'))) {
        modules.push('writing');
        payload.writing = {
          data: await tryRead('writing/tasks.json'),
          answers: (await tryRead('writing/answers.json')) || {},
        };
      }
    } else {
      const hasQ = await fileExists(path.join(baseDir, mod, 'questions.json'));
      const hasA = await fileExists(path.join(baseDir, mod, 'answers.json'));
      if (hasQ && hasA) {
        modules.push(mod);
        payload[mod] = {
          data: await tryRead(`${mod}/questions.json`),
          answers: (await tryRead(`${mod}/answers.json`)) || {},
        };
      }
    }
  }
  return payload;
}

export async function readModuleBundle(id, name, module) {
  const baseDir = await resolvePaperDir(id, name);
  const config = await readJsonClean(path.join(baseDir, 'config.json'));
  const qFile = module === 'writing' ? 'tasks.json' : 'questions.json';
  const data = await readJsonClean(path.join(baseDir, module, qFile));
  let answers = {};
  try {
    answers = await readJsonClean(path.join(baseDir, module, 'answers.json'));
  } catch {
    answers = {};
  }
  return { config, data, answers };
}

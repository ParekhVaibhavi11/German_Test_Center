import testsIndex from '../../tests/index.json';
import { apiRequest, getAuthToken } from '../shared/api/api';

const SUPPORTED_SCHEMA_VERSION = 1;
const jsonModules = import.meta.glob('../../tests/*/**/*.json');
const assetModules = import.meta.glob([
  '../../tests/*/listening/**/*.{mp3,wav,ogg}',
  '../../tests/*/assets/**/*.{png,jpg,jpeg,webp,gif,svg}'
], { query: '?url', import: 'default' });
const blobUrlCache = new Map();

export { testsIndex };

function moduleKey(testId, relativePath) {
  return `../../tests/${testId}/${String(relativePath).replace(/^\.\//, '').replace(/^\//, '')}`;
}

function normalizeKey(str) {
  return String(str).toLowerCase().replace(/[\s_-]+/g, '-');
}

function findKey(map, targetKey) {
  if (map[targetKey]) return targetKey;
  const lower = targetKey.toLowerCase();
  const exact = Object.keys(map).find((k) => k.toLowerCase() === lower);
  if (exact) return exact;
  const norm = normalizeKey(targetKey);
  return Object.keys(map).find((k) => normalizeKey(k) === norm) || null;
}

function hasJsonFor(testId, relativePath) {
  return Boolean(findKey(jsonModules, moduleKey(testId, relativePath)));
}

async function jsonFor(testId, relativePath) {
  const key = findKey(jsonModules, moduleKey(testId, relativePath));
  const importer = key ? jsonModules[key] : null;
  if (!importer) throw new Error(`Missing test file: tests/${testId}/${relativePath}`);
  const module = await importer();
  const data = module.default ?? module;
  const version = data?.schemaVersion ?? SUPPORTED_SCHEMA_VERSION;
  if (version !== SUPPORTED_SCHEMA_VERSION) throw new Error(`Unsupported schemaVersion ${version} in ${relativePath}`);
  return data;
}

async function assetFor(testId, relativePath) {
  if (!relativePath || /^(https?:|data:|blob:)/i.test(relativePath)) return relativePath;
  const normalized = String(relativePath).replace(/^\.\//, '').replace(/^\//, '').replace(/^\.\.\//, '');
  const key = findKey(assetModules, moduleKey(testId, normalized));
  const importer = key ? assetModules[key] : null;
  if (!importer) return relativePath;
  const value = await importer();
  return value.default ?? value;
}

async function backendAssetFor(testId, relativePath) {
  if (!relativePath || /^(https?:|data:|blob:)/i.test(relativePath)) return relativePath;
  const normalized = String(relativePath).replace(/^\.\//, '').replace(/^\//, '').replace(/^\.\.\//, '');
  const cacheKey = `${testId}::${normalized}`;
  if (blobUrlCache.has(cacheKey)) return blobUrlCache.get(cacheKey);

  const token = getAuthToken();
  if (token) {
    try {
      const encodedPath = normalized.split('/').map(encodeURIComponent).join('/');
      const res = await fetch(`/api/library/${encodeURIComponent(testId)}/assets/${encodedPath}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        blobUrlCache.set(cacheKey, url);
        return url;
      }
    } catch {
      // fall through to static asset lookup
    }
  }
  return assetFor(testId, relativePath);
}

async function resolveAssets(testId, value, resolver = assetFor) {
  if (Array.isArray(value)) return Promise.all(value.map((item) => resolveAssets(testId, item, resolver)));
  if (!value || typeof value !== 'object') return value;
  const output = {};
  for (const [key, nested] of Object.entries(value)) {
    if ((key === 'image' || key === 'audio' || key === 'src') && typeof nested === 'string') {
      output[key] = await resolver(testId, nested);
    } else {
      output[key] = await resolveAssets(testId, nested, resolver);
    }
  }
  return output;
}

function scoped(testId, exam) {
  return { ...exam, id: `${testId}-${exam.id}` };
}

const KNOWN_MODULES = ['listening', 'reading', 'grammar', 'writing'];

async function buildBundle({
  testId,
  config,
  modules,
  listeningRaw,
  listeningAnswersRaw,
  readingRaw,
  readingAnswersRaw,
  writingRaw,
  writingAnswersRaw,
  grammarRaw,
  grammarAnswersRaw,
  resolver,
  assetResolver,
}) {
  const bundle = { ...config, config, modules };

  if (modules.includes('listening') && listeningRaw) {
    const listeningResolved = await resolveAssets(testId, listeningRaw, resolver);
    const hasGlobalAudio = config.audio !== null;
    const audio = hasGlobalAudio ? await assetResolver(testId, config.audio || 'listening/audio.mp3') : null;
    const audioMode = listeningResolved.audioMode || (hasGlobalAudio ? 'single' : 'perTask');

    bundle.listening = scoped(testId, {
      ...listeningResolved,
      durationMinutes: listeningResolved.durationMinutes ?? config.durations?.listening,
      readingTimeSeconds: listeningResolved.readingTimeSeconds ?? config.readingTimeSeconds,
      audio,
      audioMode,
      answerKey: listeningAnswersRaw?.answers || {}
    });
  }

  if (modules.includes('reading') && readingRaw) {
    const readingResolved = await resolveAssets(testId, readingRaw, resolver);
    bundle.reading = scoped(testId, {
      ...readingResolved,
      durationMinutes: readingResolved.durationMinutes ?? config.durations?.reading,
      answerKey: readingAnswersRaw?.answers || {}
    });
  }

  if (modules.includes('writing') && writingRaw) {
    const writingResolved = await resolveAssets(testId, writingRaw, resolver);
    bundle.writing = scoped(testId, {
      ...writingResolved,
      durationMinutes: writingResolved.durationMinutes ?? config.durations?.writing,
      answerKey: writingAnswersRaw?.answers || {},
      manualReview: writingAnswersRaw?.manualReview || null
    });
  }

  if (modules.includes('grammar') && grammarRaw) {
    const grammarResolved = await resolveAssets(testId, grammarRaw, resolver);
    const grammarAnswerKey = { ...(grammarAnswersRaw?.answers || {}) };
    if (grammarAnswersRaw?.wordSearch?.question && grammarAnswersRaw?.wordSearch?.acceptedAnswers) {
      grammarAnswerKey[String(grammarAnswersRaw.wordSearch.question)] = grammarAnswersRaw.wordSearch.acceptedAnswers;
    }
    bundle.grammar = scoped(testId, {
      ...grammarResolved,
      durationMinutes: grammarResolved.durationMinutes ?? config.durations?.grammar,
      answerKey: grammarAnswerKey,
      wordSearchConfig: grammarAnswersRaw?.wordSearch || null
    });
  }

  return bundle;
}

export async function buildModulePreviewBundle({ testId, level, name, moduleId, config, data, answers }) {
  const normalizedConfig = {
    ...config,
    id: config?.id || testId,
    name: config?.name || name || testId,
    level: config?.level || level || 'A1',
  };
  return buildBundle({
    testId,
    config: normalizedConfig,
    modules: [moduleId],
    listeningRaw: moduleId === 'listening' ? data : null,
    listeningAnswersRaw: moduleId === 'listening' ? answers : null,
    readingRaw: moduleId === 'reading' ? data : null,
    readingAnswersRaw: moduleId === 'reading' ? answers : null,
    writingRaw: moduleId === 'writing' ? data : null,
    writingAnswersRaw: moduleId === 'writing' ? answers : null,
    grammarRaw: moduleId === 'grammar' ? data : null,
    grammarAnswersRaw: moduleId === 'grammar' ? answers : null,
    resolver: backendAssetFor,
    assetResolver: backendAssetFor,
  });
}

export async function loadTest(testId) {
  if (getAuthToken()) {
    try {
      const remote = await apiRequest(`/library/${encodeURIComponent(testId)}/bundle`);
      const config = {
        ...remote.config,
        id: remote.paper?.id || remote.config?.id || testId,
        name: remote.paper?.name || remote.config?.name || testId,
        level: remote.paper?.level || remote.config?.level || 'A1',
      };
      const modules = KNOWN_MODULES.filter((id) => (remote.modules || []).includes(id));
      return buildBundle({
        testId,
        config,
        modules,
        listeningRaw: remote.listening?.data || null,
        listeningAnswersRaw: remote.listening?.answers || null,
        readingRaw: remote.reading?.data || null,
        readingAnswersRaw: remote.reading?.answers || null,
        writingRaw: remote.writing?.data || null,
        writingAnswersRaw: remote.writing?.answers || null,
        grammarRaw: remote.grammar?.data || null,
        grammarAnswersRaw: remote.grammar?.answers || null,
        resolver: backendAssetFor,
        assetResolver: backendAssetFor,
      });
    } catch (err) {
      if (err?.status === 403) {
        throw err;
      }
      // Fall back to static frontend/tests bundle if not found in backend library
    }
  }

  const config = await jsonFor(testId, 'config.json');
  const declaredSections = Array.isArray(config.sections) ? config.sections : ['listening', 'reading', 'writing'];
  const hasGrammar = declaredSections.includes('grammar') && hasJsonFor(testId, 'grammar/questions.json') && hasJsonFor(testId, 'grammar/answers.json');
  const hasListening = declaredSections.includes('listening') && hasJsonFor(testId, 'listening/questions.json') && hasJsonFor(testId, 'listening/answers.json');
  const hasReading = declaredSections.includes('reading') && hasJsonFor(testId, 'reading/questions.json') && hasJsonFor(testId, 'reading/answers.json');
  const hasWriting = declaredSections.includes('writing') && hasJsonFor(testId, 'writing/tasks.json');

  const modules = KNOWN_MODULES.filter((id) => {
    if (id === 'grammar') return hasGrammar;
    if (id === 'listening') return hasListening;
    if (id === 'reading') return hasReading;
    if (id === 'writing') return hasWriting;
    return false;
  });

  const [listeningRaw, listeningAnswersRaw, readingRaw, readingAnswersRaw, writingRaw, writingAnswersRaw, grammarRaw, grammarAnswersRaw] = await Promise.all([
    hasListening ? jsonFor(testId, 'listening/questions.json') : Promise.resolve(null),
    hasListening ? jsonFor(testId, 'listening/answers.json') : Promise.resolve(null),
    hasReading ? jsonFor(testId, 'reading/questions.json') : Promise.resolve(null),
    hasReading ? jsonFor(testId, 'reading/answers.json') : Promise.resolve(null),
    hasWriting ? jsonFor(testId, 'writing/tasks.json') : Promise.resolve(null),
    hasWriting && hasJsonFor(testId, 'writing/answers.json') ? jsonFor(testId, 'writing/answers.json') : Promise.resolve(null),
    hasGrammar ? jsonFor(testId, 'grammar/questions.json') : Promise.resolve(null),
    hasGrammar ? jsonFor(testId, 'grammar/answers.json') : Promise.resolve(null)
  ]);

  return buildBundle({
    testId,
    config,
    modules,
    listeningRaw,
    listeningAnswersRaw,
    readingRaw,
    readingAnswersRaw,
    writingRaw,
    writingAnswersRaw,
    grammarRaw,
    grammarAnswersRaw,
    resolver: assetFor,
    assetResolver: assetFor,
  });
}

import testsIndex from '../../tests/index.json';
import { apiRequest, getAuthToken } from '../shared/api/client.js';

const blobUrlCache = new Map();
export { testsIndex };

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
      // Media unavailable. Never fall back to the private source directory.
    }
  }
  return null;
}

async function resolveAssets(testId, value, resolver = backendAssetFor) {
  if (Array.isArray(value)) return Promise.all(value.map((item) => resolveAssets(testId, item, resolver)));
  if (!value || typeof value !== 'object') return value;
  const output = {};
  for (const [key, nested] of Object.entries(value)) {
    if (['image', 'additionalImage', 'audio', 'src'].includes(key) && typeof nested === 'string') {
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
    const hasGlobalAudio = config.audio !== null && listeningResolved.audioMode !== 'perTask';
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

export async function loadTest(testId, attemptId = null) {
  const remote = await apiRequest(attemptId
    ? `/attempts/${attemptId}/paper`
    : `/library/${encodeURIComponent(testId)}/bundle`);
  if (remote.paper?.id !== testId) throw new Error('Unexpected paper identity.');
  const modules = remote.modules.filter(id => KNOWN_MODULES.includes(id));
  const config = {
    ...remote.config, id: testId, name: remote.paper.name, level: remote.paper.level,
    sections: attemptId ? modules : remote.config.sections ?? modules,
  };
  const bundle = await buildBundle({
    testId, config, modules, resolver: backendAssetFor, assetResolver: backendAssetFor,
    listeningRaw: remote.listening?.data, listeningAnswersRaw: remote.listening?.answers,
    readingRaw: remote.reading?.data, readingAnswersRaw: remote.reading?.answers,
    grammarRaw: remote.grammar?.data, grammarAnswersRaw: remote.grammar?.answers,
    writingRaw: remote.writing?.data, writingAnswersRaw: remote.writing?.answers,
  });
  for (const key of modules) {
    bundle[key].questionIds = remote[key].questionIds;
    bundle[key].reviewRows = remote[key].reviewRows;
  }
  return bundle;
}

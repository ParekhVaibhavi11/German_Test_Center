export function collectAudioSources(section) {
  const sources = [];
  if (section?.audio) sources.push(section.audio);
  (section?.blocks || []).forEach((block) => {
    if (block.audio) sources.push(block.audio);
  });
  return sources;
}

export const DEFAULT_READING_SECONDS = 30;

export function readingSecondsFor(section, test) {
  const value = Number(
    section?.readingTimeSeconds ?? test?.readingTimeSeconds ?? DEFAULT_READING_SECONDS
  );
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

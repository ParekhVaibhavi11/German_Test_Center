import 'dotenv/config';
import { pool } from '../../src/core/config/db.js';
import { resolvePaperDir } from '../../src/features/library/services/packageUtils.js';
import { measurePackageAudioSeconds } from '../../src/features/library/services/audioDuration.js';

function formatAudio(seconds, hasListening) {
  if (!hasListening) return 'Not applicable';
  if (!Number.isFinite(seconds) || seconds <= 0) return 'Unavailable';
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

async function main() {
  const { rows } = await pool.query(
    `SELECT id, name, level, status, audio_seconds
     FROM test_papers
     ORDER BY level ASC, name ASC, id ASC`
  );

  let updated = 0;
  for (const paper of rows) {
    let dirPath;
    try {
      dirPath = await resolvePaperDir(paper.id, paper.name || '');
    } catch {
      console.log(`${paper.id} | ${paper.name} | ${paper.level} | Missing directory`);
      continue;
    }

    const { hasListening, audioSeconds } = await measurePackageAudioSeconds(dirPath);
    if (paper.audio_seconds !== audioSeconds) {
      await pool.query(
        `UPDATE test_papers SET audio_seconds = $1, updated_at = NOW() WHERE id = $2`,
        [audioSeconds, paper.id]
      );
      updated += 1;
    }

    console.log(
      `${paper.id} | ${paper.name} | ${paper.level} | ${formatAudio(audioSeconds, hasListening)}`
    );
  }

  console.log(`\nProcessed ${rows.length} papers, updated ${updated} rows.`);
  await pool.end();
}

main().catch(async (err) => {
  console.error('Audio backfill failed:', err);
  await pool.end();
  process.exit(1);
});

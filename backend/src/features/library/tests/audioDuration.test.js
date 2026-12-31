import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { measurePackageAudioSeconds } from '../services/audioDuration.js';

function createSilentWav(durationSeconds, sampleRate = 8000) {
  const dataSize = durationSeconds * sampleRate;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate, 28);
  buf.writeUInt16LE(1, 32);
  buf.writeUInt16LE(8, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);
  return buf;
}

test('measurePackageAudioSeconds sums multiple audio files and marks non-listening as null', async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'audio-dur-'));
  try {
    const withListening = path.join(tmpRoot, 'with-listening');
    await fs.mkdir(path.join(withListening, 'listening'), { recursive: true });
    await fs.writeFile(
      path.join(withListening, 'config.json'),
      JSON.stringify({ sections: ['listening', 'reading'], audio: null })
    );
    await fs.writeFile(
      path.join(withListening, 'listening', 'questions.json'),
      JSON.stringify({
        sections: [{ audio: 'listening/part1.wav' }, { audio: 'listening/part2.wav' }],
      })
    );
    await fs.writeFile(path.join(withListening, 'listening', 'part1.wav'), createSilentWav(3));
    await fs.writeFile(path.join(withListening, 'listening', 'part2.wav'), createSilentWav(5));

    const resWith = await measurePackageAudioSeconds(withListening);
    assert.deepEqual(resWith, { hasListening: true, audioSeconds: 8 });

    const withoutListening = path.join(tmpRoot, 'no-listening');
    await fs.mkdir(withoutListening, { recursive: true });
    await fs.writeFile(
      path.join(withoutListening, 'config.json'),
      JSON.stringify({ sections: ['reading', 'grammar'] })
    );
    const resWithout = await measurePackageAudioSeconds(withoutListening);
    assert.deepEqual(resWithout, { hasListening: false, audioSeconds: 0 });
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  }
});

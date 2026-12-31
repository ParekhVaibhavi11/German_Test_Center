import fs from 'node:fs/promises';
import path from 'node:path';

const BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const SAMPLE_RATES = {
  3: [44100, 48000, 32000], // MPEG 1
  2: [22050, 24000, 16000], // MPEG 2
  0: [11025, 12000, 8000],  // MPEG 2.5
};

function parseWavDurationSeconds(buf) {
  if (buf.length < 44) return 0;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    return 0;
  }
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ' && offset + 20 <= buf.length) {
      byteRate = buf.readUInt32LE(offset + 16);
    } else if (chunkId === 'data') {
      dataSize = chunkSize;
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  return byteRate > 0 && dataSize > 0 ? dataSize / byteRate : 0;
}

function skipId3v2(buf) {
  if (buf.length >= 10 && buf.toString('ascii', 0, 3) === 'ID3') {
    const size =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    return Math.min(buf.length, 10 + size);
  }
  return 0;
}

function parseMp3FrameHeader(buf, offset) {
  if (offset + 4 > buf.length) return null;
  const b0 = buf[offset];
  const b1 = buf[offset + 1];
  if (b0 !== 0xff || (b1 & 0xe0) !== 0xe0) return null;

  const versionBits = (b1 >> 3) & 0x03;
  const layerBits = (b1 >> 1) & 0x03;
  if (versionBits === 1 || layerBits === 0) return null;

  const b2 = buf[offset + 2];
  const bitrateIdx = (b2 >> 4) & 0x0f;
  const sampleRateIdx = (b2 >> 2) & 0x03;
  const padding = (b2 >> 1) & 0x01;
  if (bitrateIdx === 0 || bitrateIdx === 15 || sampleRateIdx === 3) return null;

  const rates = SAMPLE_RATES[versionBits];
  if (!rates) return null;
  const sampleRate = rates[sampleRateIdx];
  const isV1 = versionBits === 3;

  // Support Layer III (layerBits === 1) accurately; fallback for Layer I/II
  const bitrateKbps = isV1 ? BITRATES_V1_L3[bitrateIdx] : BITRATES_V2_L3[bitrateIdx];
  if (!bitrateKbps) return null;

  const samplesPerFrame = layerBits === 3 ? 384 : isV1 ? 1152 : 576;
  const frameLength =
    layerBits === 3
      ? Math.floor(((12 * bitrateKbps * 1000) / sampleRate + padding) * 4)
      : Math.floor(((isV1 ? 144 : 72) * bitrateKbps * 1000) / sampleRate + padding);

  if (frameLength < 4) return null;
  return { versionBits, sampleRate, samplesPerFrame, frameLength, channelMode: (buf[offset + 3] >> 6) & 0x03 };
}

function parseMp3DurationSeconds(buf) {
  let offset = skipId3v2(buf);
  let totalSeconds = 0;
  let checkedVbr = false;

  while (offset + 4 <= buf.length) {
    const frame = parseMp3FrameHeader(buf, offset);
    if (!frame) {
      offset += 1;
      continue;
    }

    if (!checkedVbr) {
      checkedVbr = true;
      const isMono = frame.channelMode === 3;
      const xingOffset =
        offset + 4 + (frame.versionBits === 3 ? (isMono ? 17 : 32) : isMono ? 9 : 17);
      if (xingOffset + 12 <= buf.length) {
        const tag = buf.toString('ascii', xingOffset, xingOffset + 4);
        if (tag === 'Xing' || tag === 'Info') {
          const flags = buf.readUInt32BE(xingOffset + 4);
          if (flags & 0x01) {
            const totalFrames = buf.readUInt32BE(xingOffset + 8);
            if (totalFrames > 0) {
              return (totalFrames * frame.samplesPerFrame) / frame.sampleRate;
            }
          }
        }
      }
      const vbriOffset = offset + 36;
      if (vbriOffset + 18 <= buf.length && buf.toString('ascii', vbriOffset, vbriOffset + 4) === 'VBRI') {
        const totalFrames = buf.readUInt32BE(vbriOffset + 14);
        if (totalFrames > 0) {
          return (totalFrames * frame.samplesPerFrame) / frame.sampleRate;
        }
      }
    }

    totalSeconds += frame.samplesPerFrame / frame.sampleRate;
    offset += frame.frameLength;
  }

  return totalSeconds;
}

export async function measureAudioFileSeconds(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const buf = await fs.readFile(filePath);
  if (ext === '.wav') return parseWavDurationSeconds(buf);
  if (ext === '.mp3' || ext === '.mpeg') return parseMp3DurationSeconds(buf);
  return 0;
}

async function readJsonSafe(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

export async function measurePackageAudioSeconds(dirPath) {
  const config = await readJsonSafe(path.join(dirPath, 'config.json'));
  const declaredSections = Array.isArray(config?.sections) ? config.sections : [];
  const listeningQuestions = await readJsonSafe(path.join(dirPath, 'listening', 'questions.json'));

  const hasListening =
    declaredSections.includes('listening') || Boolean(listeningQuestions);
  if (!hasListening) {
    return { hasListening: false, audioSeconds: 0 };
  }

  const refs = new Set();
  if (typeof config?.audio === 'string' && config.audio.trim()) {
    refs.add(config.audio.trim());
  }
  if (typeof listeningQuestions?.audio === 'string' && listeningQuestions.audio.trim()) {
    refs.add(listeningQuestions.audio.trim());
  }
  for (const section of listeningQuestions?.sections || []) {
    if (typeof section?.audio === 'string' && section.audio.trim()) {
      refs.add(section.audio.trim());
    }
  }

  let totalSeconds = 0;
  for (const rel of refs) {
    if (/^https?:\/\//i.test(rel)) continue;
    const abs = path.resolve(dirPath, rel.replace(/^[/\\]+/, ''));
    if (!abs.startsWith(path.resolve(dirPath))) continue;
    try {
      totalSeconds += await measureAudioFileSeconds(abs);
    } catch {
      // Ignore unreadable or missing audio file
    }
  }

  return {
    hasListening: true,
    audioSeconds: totalSeconds > 0 ? Math.round(totalSeconds) : 0,
  };
}

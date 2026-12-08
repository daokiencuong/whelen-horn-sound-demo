import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import decodeMp3 from '@audio/decode-mp3';
import encodeMp3 from '@audio/encode-mp3';
import parametricEq from '@audio/eq-parametric';

const root = fileURLToPath(new URL('../', import.meta.url));
const sourceDir = join(root, 'sound');
const outputDir = join(sourceDir, 'processed');
const sources = [
  '157866_2859370-lq.mp3',
  '157867_2859370-lq.mp3',
  '157868_2859370-lq.mp3',
  '157869_2859370-lq.mp3'
];
const bands = [
  { fc: 300, type: 'lowshelf', gain: -3 },
  { fc: 2200, Q: 0.9, gain: 3.5 },
  { fc: 4300, type: 'highshelf', gain: 2 }
];

await mkdir(outputDir, { recursive: true });
for (const source of sources) {
  const { channelData, sampleRate } = await decodeMp3(await readFile(join(sourceDir, source)));
  if (!channelData?.length || !sampleRate) throw new Error('Không giải mã được ' + source);
  // The supplied recordings are dual mono; one PCM channel carries the same sound at half the size.
  const channels = channelData.length === 2 &&
    channelData[0].every((sample, index) => Math.abs(sample - channelData[1][index]) < 1e-6)
    ? [channelData[0]] : channelData;

  // Keep independent filter state for each channel.
  for (const channel of channels) {
    parametricEq(channel, { bands, fs: sampleRate });
  }
  let peak = 0;
  for (const channel of channels) {
    for (const sample of channel) peak = Math.max(peak, Math.abs(sample));
  }
  if (!Number.isFinite(peak) || peak === 0) throw new Error('File âm thanh rỗng: ' + source);
  const scale = Math.min(1.5, 0.94 / peak);
  for (const channel of channels) {
    for (let i = 0; i < channel.length; i++) channel[i] *= scale;
  }

  const encoder = await encodeMp3({ sampleRate, channels: channels.length, bitrate: 128 });
  const chunks = [];
  for (let start = 0; start < channels[0].length; start += 16384) {
    chunks.push(Buffer.from(encoder.encode(channels.map(channel => channel.subarray(start, start + 16384)))));
  }
  chunks.push(Buffer.from(encoder.flush()));
  const encoded = Buffer.concat(chunks);
  Buffer.from(encoder.head()).copy(encoded, 0);
  const output = join(outputDir, basename(source, '.mp3') + '-bright.mp3');
  await writeFile(output, encoded);
  encoder.free();
  console.log(basename(output) + ': ' + (channels[0].length / sampleRate).toFixed(1) + 's, ' + channels.length + ' channel(s), peak ' + peak.toFixed(3) + ' -> ' + (peak * scale).toFixed(3));
}

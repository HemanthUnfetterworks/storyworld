/**
 * Sound for a film, with ffmpeg: how long a voice speaks, where the beat of a track is, one recording cut into its lines,
 * a small piece of music made for this story, and the mix, where the music steps back while somebody speaks.
 */
import { execFile, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const has = (c) => spawnSync(c, ['-version']).status === 0;
export const needFfmpeg = () => { if (!has('ffmpeg') || !has('ffprobe')) { console.error('ffmpeg is missing. Install it once: brew install ffmpeg  |  sudo apt install ffmpeg  |  winget install ffmpeg'); process.exit(2); } };
export const ff = (args, cmd = 'ffmpeg') => new Promise((ok, no) => execFile(cmd, args, { maxBuffer: 1 << 29, encoding: 'buffer' }, (err, out, log) => (err ? no(new Error(`${cmd}: ${String(log).trim().split('\n').slice(-3).join(' ')}`)) : ok({ out, log: String(log) }))));
export const length = async (file) => { const n = Number(String((await ff(['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], 'ffprobe')).out)); if (!(n > 0)) throw new Error(`${file} has no sound in it.`); return n; };
/** Loudness as people hear it (LUFS), and the highest peak. */
export async function loudness(file) {
  const { log } = await ff(['-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const end = log.slice(log.lastIndexOf('Summary'));
  return { lufs: Number(end.match(/I:\s+(-?[\d.]+)/)?.[1] ?? -70), peak: Number(end.match(/Peak:\s+(-?[\d.]+)/)?.[1] ?? 0) };
}
/** The speech in a file without the silence around it: [from, to]. */
export async function speech(file) {
  const all = await length(file);
  const { log } = await ff(['-hide_banner', '-i', file, '-af', 'silencedetect=noise=-42dB:d=0.08', '-f', 'null', '-']);
  const [a, b] = [[...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => +m[1]), [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1])];
  const from = a[0] <= 0.02 && b.length ? b[0] : 0;
  const to = a.length > 0 && (b.length < a.length || b.at(-1) >= all - 0.03) ? a.at(-1) : all;
  return to - from > 0.15 ? [Math.max(0, from - 0.04), Math.min(all, to + 0.08)] : [0, all];
}
/** One recording of the whole script, cut at its longest pauses into `n` lines. */
export async function cutVoice(file, n, folder) {
  const { log } = await ff(['-hide_banner', '-i', file, '-af', 'silencedetect=noise=-36dB:d=0.25', '-f', 'null', '-']);
  const all = await length(file);
  const gaps = [...log.matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]).filter(([a, b]) => a > 0.1 && b < all - 0.1);
  if (gaps.length < n - 1) throw new Error(`${file}: found ${gaps.length + 1} lines, but the script has ${n}. Leave a second of silence after every line, or give one file for each: 0.wav, 1.wav, …`);
  const cut = gaps.sort((p, q) => q[1] - q[0] - (p[1] - p[0])).slice(0, n - 1).map(([a, b]) => (a + b) / 2).sort((a, b) => a - b);
  const at = [0, ...cut, all];
  const out = [];
  for (let i = 0; i < n; i++) { const f = join(folder, `line-${i}.wav`); await ff(['-y', '-v', 'error', '-i', file, '-ss', `${at[i]}`, '-to', `${at[i + 1]}`, '-ar', '48000', '-ac', '1', f]); out.push(f); }
  return out;
}

/** Beats a minute and where the first one is. sure: 0 to 1. */
export async function tempo(file) {
  const rate = 11025;
  const { out } = await ff(['-v', 'error', '-t', '90', '-i', file, '-ac', '1', '-ar', `${rate}`, '-f', 'f32le', '-']);
  const x = new Float32Array(out.buffer.slice(out.byteOffset, out.byteOffset + (out.length & ~3)));
  const hop = 110; // about 100 a second
  const fps = rate / hop;
  const e = [];
  let [low, was] = [0, 0];
  for (let i = 0; i + hop <= x.length; i += hop) { let [a, b] = [0, 0]; for (let j = i; j < i + hop; j++) { low += (x[j] - low) * 0.08; a += low * low; b += (x[j] - low) ** 2; } const v = Math.log(1e-5 + a * 2 + b); e.push(Math.max(0, v - was)); was = v; }
  if (e.length < fps * 6) return { bpm: 0, first: 0, sure: 0 };
  const mean = e.reduce((p, q) => p + q, 0) / e.length;
  const d = e.map((v) => v - mean);
  const at = (lag) => { const i = Math.floor(lag); const f = lag - i; let s = 0; const n = d.length - i - 1; for (let k = 0; k < n; k++) s += d[k] * (d[k + i] * (1 - f) + d[k + i + 1] * f); return s / n; };
  const zero = at(0);
  let best = { v: -1, bpm: 0 };
  for (let bpm = 66; bpm <= 176; bpm += 0.25) { const lag = (60 / bpm) * fps; const v = (at(lag) + at(lag * 2) * 0.6 + at(lag * 4) * 0.4) * Math.exp(-0.5 * (Math.log2(bpm / 110) / 0.9) ** 2); if (v > best.v) best = { v, bpm }; }
  const lag = (60 / best.bpm) * fps;
  let first = { v: -1, k: 0 };
  for (let k = 0; k < lag; k++) { let v = 0; for (let j = k; j < e.length; j += lag) v += e[Math.floor(j)]; if (v > first.v) first = { v, k }; }
  return { bpm: best.bpm, first: first.k / fps, sure: Math.max(0, Math.min(1, best.v / (zero * 0.9))) };
}

/* ---- a small piece of music, made from the story ---- */
const RATE = 44100;
const MOODS = {
  /* speed, root note, and how much of each: pad, keys, bass, drums */
  warm: { bpm: 88, root: 53, pad: 0.8, keys: 1, bass: 0.8, drums: 0.35 },
  calm: { bpm: 72, root: 50, pad: 1, keys: 0.8, bass: 0.5, drums: 0 },
  bright: { bpm: 108, root: 55, pad: 0.6, keys: 1, bass: 0.9, drums: 0.7 },
  driving: { bpm: 122, root: 52, pad: 0.6, keys: 0.8, bass: 1, drums: 1 },
};
export const moods = Object.keys(MOODS);
export const moodBpm = (m) => MOODS[m]?.bpm;
/** How full it is while each job is told. It holds back, so that the turn can be heard. */
const LEVEL = { hook: 0.42, want: 0.5, trouble: 0.46, worse: 0.34, turn: 1, proof: 0.92, after: 0.82, ask: 0.8 };
export function compose(mood, parts, seconds, file) {
  const M = MOODS[mood];
  const n = Math.ceil((seconds + 0.2) * RATE);
  const [L, R, send] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const beat = 60 / M.bpm;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  let q = 7;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const turn = parts.find((p) => p.job === 'turn')?.from ?? seconds * 0.5;
  const jobAt = (t) => parts.findLast((p) => t >= p.from - 0.01) ?? parts[0];
  const level = (t) => LEVEL[jobAt(t).job] ?? 0.6;
  const note = (from, len, f, gain, pan, make, wet = 0.3) => {
    const a = Math.floor(from * RATE);
    const m = Math.min(n - a, Math.floor(len * RATE));
    const [l, r] = [Math.cos((pan + 1) * Math.PI / 4) * gain, Math.sin((pan + 1) * Math.PI / 4) * gain];
    for (let i = 0; i < m; i++) { if (a + i < 0) continue; const v = make(i / RATE, f, len); L[a + i] += v * l; R[a + i] += v * r; send[a + i] += v * gain * wet; }
  };
  const S = (x) => Math.sin(x * 2 * Math.PI);
  /* felt keys: a soft knock and a round tone that dies away */
  const keys = (t, f) => { const e = Math.min(1, t / 0.006) * Math.exp(-t * (1.5 + f / 900)); return e * (S(f * t + 0.16 * Math.exp(-t * 5) * S(f * 2 * t)) + 0.22 * Math.exp(-t * 3) * S(f * 2.001 * t) + 0.06 * Math.exp(-t * 7) * S(f * 4 * t)); };
  const pad = (t, f, len) => { const e = Math.min(1, t / 0.9) * Math.min(1, Math.max(0, len - t) / 0.9); return e * (S(f * t) + S(f * 1.0035 * t) + 0.35 * S(f * 2 * t + 0.1 * S(0.23 * t)) + 0.12 * S(f * 3 * t)) * 0.4; };
  const bass = (t, f, len) => Math.min(1, t / 0.012) * Math.min(1, Math.max(0, len - t) / 0.08) * Math.exp(-t * 0.9) * (S(f * t) + 0.25 * S(f * 2 * t));
  const kick = (t) => Math.exp(-t * 15) * S(48 * t + 2.6 * (1 - Math.exp(-t * 32)));
  let hiss = 0;
  const shaker = (t) => { const w = rnd() * 2 - 1; const v = w - hiss; hiss = w; return v * Math.exp(-t * 42) * Math.min(1, t / 0.004); };
  /* open fifths before the turn, so it stays undecided; full major chords after it */
  const before = [[-3, 4, 9], [-7, 0, 9], [-3, 4, 7], [-7, 0, 5]];
  const after = [[0, 7, 16], [-5, 7, 14], [-3, 4, 12], [-7, 5, 12]];
  const bar = beat * 4;
  const start = turn - Math.ceil(turn / bar) * bar;
  const RUN = [0, 1, 2, 1, 2, 1, 0, 2];
  for (let t = start, i = 0; t < seconds; t += bar, i++) {
    const on = t >= turn - 0.01;
    const k = on ? Math.round((t - turn) / bar) : i;
    const chord = (on ? after : before)[k % 4];
    const v = level(Math.max(0, t + 0.05));
    const last = t + bar >= seconds - 0.4;
    chord.forEach((c, j) => note(t - 0.25, bar + 1.1, hz(M.root + c + (j && on ? 12 : 0)), 0.06 * M.pad * (0.5 + v * 0.6), (j - 1) * 0.6, pad, 0.55));
    if (on || v > 0.4) note(t, last ? 3 : beat * 2.8, hz(M.root + chord[0] - 12), 0.17 * M.bass * v, 0, bass, 0.04);
    if (last) { chord.forEach((c, j) => note(t + j * 0.05, 4, hz(M.root + c + 12), 0.16 * M.keys, (j - 1) * 0.35, keys, 0.6)); continue; }
    for (let s = 0; s < 8; s++) {
      const at = t + s * beat / 2;
      const vv = level(at + 0.02);
      /* few notes while something is wrong */
      if (!on && ![0, 3, 6].includes(s)) continue;
      if (jobAt(at + 0.02).job === 'worse' && s) continue;
      const c = chord[RUN[s]] + 12 + (on && s === 4 ? 12 : 0);
      note(at + rnd() * 0.012, 2.6, hz(M.root + c), 0.15 * M.keys * (0.55 + vv * 0.5) * (s % 2 ? 0.72 : 1) * (0.9 + rnd() * 0.2), Math.sin(s * 1.9 + i) * 0.45, keys, 0.42);
      if (on && M.drums) { note(at, 0.09, 0, 0.05 * M.drums * (s % 2 ? 1 : 0.55), 0.3, shaker, 0.08); if (s % (M.drums > 0.6 ? 2 : 4) === 0) note(at, 0.34, 0, 0.4 * M.drums * vv, 0, kick, 0.02); }
    }
  }
  /* air rising into the turn */
  { const len = Math.min(1.8, turn); let [y, z] = [0, 0]; note(turn - len, len, 0, 0.05, 0, (t) => { const k = t / len; y += ((rnd() * 2 - 1) - y) * (0.02 + 0.25 * k * k); z += (y - z) * 0.5; return z * k * k * 3; }, 0.6); }
  /* a room */
  const wet = [new Float32Array(n), new Float32Array(n)];
  [[1557, 1617, 1491, 1422], [1580, 1640, 1514, 1445]].forEach((sizes, side) => {
    for (const size of sizes.map((v) => v * 2)) { const b = new Float32Array(size); let [p, lp] = [0, 0]; for (let i = 0; i < n; i++) { const v = b[p]; lp += (v - lp) * 0.42; b[p] = send[i] + lp * 0.78; p = (p + 1) % size; wet[side][i] += v * 0.22; } }
    for (const size of [556, 441]) { const b = new Float32Array(size); let p = 0; for (let i = 0; i < n; i++) { const [v, w] = [b[p], wet[side][i]]; b[p] = w + v * 0.5; wet[side][i] = v - w * 0.5; p = (p + 1) % size; } }
  });
  const pcm = Buffer.alloc(44 + n * 4);
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(RATE, 24); pcm.writeUInt32LE(RATE * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(n * 4, 40);
  let top = 1e-6;
  for (let i = 0; i < n; i++) { L[i] += wet[0][i]; R[i] += wet[1][i]; top = Math.max(top, Math.abs(L[i]), Math.abs(R[i])); }
  const g = 0.8 / top;
  for (let i = 0; i < n; i++) { pcm.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); pcm.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }
  writeFileSync(file, pcm);
}

/**
 * voices: [{ file, at, from, to }], music: { file, start, volume } or null. Speech is even from line to line, the music goes down while
 * somebody speaks and comes back in the pauses, and the whole is as loud as phones expect (-14 LUFS).
 */
export async function mixdown({ voices, music, seconds, out }) {
  const input = [];
  const g = [];
  let n = 0;
  const S = seconds.toFixed(3);
  if (voices.length) {
    const loud = await Promise.all(voices.map((v) => loudness(v.file)));
    voices.forEach((v, i) => { input.push('-i', v.file); g.push(`[${n++}:a]atrim=${v.from.toFixed(3)}:${v.to.toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono,highpass=f=75,volume=${Math.min(24, -17 - loud[i].lufs).toFixed(2)}dB,afade=t=in:d=0.02,adelay=${Math.round(v.at * 1000)}[v${i}]`); });
    g.push(`${voices.map((_, i) => `[v${i}]`).join('')}amix=inputs=${voices.length}:normalize=0:duration=longest,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=160,aformat=channel_layouts=stereo,apad,atrim=0:${S}[voice]`);
  }
  if (music) {
    const has = await length(music.file) - (music.start ?? 0);
    if (has < 1) throw new Error(`music: start ${music.start} is after the end of ${music.file}.`);
    if (has < seconds - 0.5) input.push('-stream_loop', '-1');
    input.push('-ss', `${music.start ?? 0}`, '-i', music.file);
    const { lufs } = await loudness(music.file);
    g.push(`[${n++}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${S},asetpts=PTS-STARTPTS,volume=${((voices.length ? -20 : -16) - lufs + 20 * Math.log10(music.volume ?? 1)).toFixed(2)}dB,afade=t=in:d=0.25,afade=t=out:st=${Math.max(0, seconds - 1.6).toFixed(3)}:d=1.6,apad,atrim=0:${S}[music]`);
  }
  if (voices.length && music) g.push('[voice]asplit[say][key]', '[music][key]sidechaincompress=threshold=0.012:ratio=2:attack=60:release=650:knee=5[under]', '[say][under]amix=inputs=2:normalize=0:duration=first[all]');
  else g.push(`[${voices.length ? 'voice' : 'music'}]anull[all]`);
  const raw = `${out}.raw.wav`;
  await ff(['-y', '-v', 'error', ...input, '-filter_complex', g.join(';'), '-map', '[all]', '-ar', '48000', raw]);
  const { lufs } = await loudness(raw);
  await ff(['-y', '-v', 'error', '-i', raw, '-af', `volume=${Math.min(20, -14 - lufs).toFixed(2)}dB,alimiter=limit=0.82:level=false:attack=4:release=80`, '-ar', '48000', out]);
  return { raw, ...(await loudness(out)) };
}

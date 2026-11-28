/**
 * Regenerates the recorded voice lines from the narrative data with the
 * Windows speech synthesizer, then compresses them to MP3 with ffmpeg.
 *
 *   node scripts/generate-voice.mjs
 *
 * Requires Windows PowerShell (System.Speech) and ffmpeg on PATH. The WAV
 * originals are temporary; only the MP3s in public/audio are committed.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { AUDIO_LOGS, CHAPTER_REVEAL, OPENING_TRANSMISSION } = await import(
  new URL('../src/content/chapter1/narrative.ts', import.meta.url).href
);

const spoken = (text) => text.replace(/^["“]|["”]$/g, '').trim();

const lines = [
  ...OPENING_TRANSMISSION.transcript.map((text, index) => ({
    base: `${OPENING_TRANSMISSION.audioBase}-${index + 1}`,
    text: spoken(text),
  })),
  ...AUDIO_LOGS.flatMap((log) =>
    log.transcript.map((text, index) => ({
      base: `${log.audioBase}-${index + 1}`,
      text: spoken(text),
    })),
  ),
  ...CHAPTER_REVEAL.transcript.map((text, index) => ({
    base: `${CHAPTER_REVEAL.audioBase}-${index + 1}`,
    text: spoken(text),
  })),
];

const work = mkdtempSync(join(tmpdir(), 'lost-signal-voice-'));
const manifest = lines.map((line) => ({
  text: line.text,
  wav: join(work, `${line.base.replaceAll('/', '_')}.wav`),
  mp3: join(root, 'public', `${line.base}.mp3`),
}));

for (const item of manifest) mkdirSync(dirname(item.mp3), { recursive: true });
writeFileSync(join(work, 'manifest.json'), JSON.stringify(manifest, null, 2));

const ps1 = `
param([string]$Manifest)
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice = $synth.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -eq 'en-US' } | Select-Object -First 1
if ($null -ne $voice) { $synth.SelectVoice($voice.VoiceInfo.Name) }
$synth.Rate = -1
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($item in (Get-Content -Raw $Manifest | ConvertFrom-Json)) {
  $synth.SetOutputToWaveFile($item.wav, $format)
  $synth.Speak($item.text)
}
$synth.Dispose()
`;
writeFileSync(join(work, 'speak.ps1'), ps1);

execFileSync('powershell.exe', [
  '-NoProfile',
  '-ExecutionPolicy',
  'Bypass',
  '-File',
  join(work, 'speak.ps1'),
  '-Manifest',
  join(work, 'manifest.json'),
]);

for (const item of manifest) {
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    item.wav,
    '-codec:a',
    'libmp3lame',
    '-b:a',
    '48k',
    '-ar',
    '22050',
    '-ac',
    '1',
    item.mp3,
  ]);
}

rmSync(work, { recursive: true, force: true });
console.log(`Generated ${manifest.length} voice lines in public/audio.`);

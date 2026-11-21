// Renders text to WAV with the Kokoro-82M text-to-speech model (Apache-2.0). Offline tool: nothing here ships.
// Setup once, in any scratch folder:  npm i kokoro-js@1.2.1   (the first run downloads the 326 MB model)
// usage: KOKORO_DIR=<that folder> node tools/kokoro-lines.mjs jobs.json
//   jobs.json: [{ "text": "Tide, bind them.", "voice": "af_heart", "speed": 0.9, "out": "/abs/tide.wav" }, ...]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = process.env.KOKORO_DIR;
if (!dir) { console.error('Set KOKORO_DIR to a folder where `npm i kokoro-js@1.2.1` was run.'); process.exit(1); }
const { KokoroTTS } = await import(pathToFileURL(join(dir, 'node_modules/kokoro-js/dist/kokoro.js')).href);
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
for (const job of JSON.parse(readFileSync(process.argv[2], 'utf8'))) {
  const audio = await tts.generate(job.text, { voice: job.voice, speed: job.speed ?? 1 });
  audio.save(job.out);
  console.log(`${job.voice} "${job.text}" -> ${job.out}`);
}

import fs from 'fs';
import path from 'path';

export const BASE_URL = process.env.API_URL || 'http://localhost:3000';
export const OUT_DIR = path.join(process.cwd(), 'out');

export function ensureOutDir() {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }
}

export function loadSynopsis() {
  const synopsisPath = path.join(OUT_DIR, 'synopsis.json');
  if (!fs.existsSync(synopsisPath)) {
    console.error('❌ No synopsis found at out/synopsis.json');
    console.error('   Run: npm run bookSettings, then npm run chapterSummaries first');
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(synopsisPath, 'utf-8'));
}

export async function streamResponse(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let result = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const text = decoder.decode(value);
    const lines = text.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        if (data.chunk) {
          result += data.chunk;
          process.stdout.write(data.chunk);
        }
        if (data.error) {
          throw new Error(data.error);
        }
      }
    }
  }

  return result;
}

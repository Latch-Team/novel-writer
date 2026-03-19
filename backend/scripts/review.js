import fs from 'fs';
import path from 'path';
import { BASE_URL, OUT_DIR, loadSynopsis, streamResponse } from './streamHelper.js';

const synopsis = loadSynopsis();

// Collect all generated chapters from out/<n>.json
const chapters = {};
for (let i = 0; i < synopsis.chapterSummaries.length; i++) {
  const chapterPath = path.join(OUT_DIR, `${i + 1}.json`);
  if (fs.existsSync(chapterPath)) {
    const data = JSON.parse(fs.readFileSync(chapterPath, 'utf-8'));
    chapters[String(i)] = { content: data.content };
  }
}

if (Object.keys(chapters).length === 0) {
  console.error('❌ No generated chapters found in out/');
  console.error('   Run: npm run chapter <number> to generate at least one chapter first');
  process.exit(1);
}

const customPrompt = process.argv[2] || undefined;

async function createReview(synopsis, chapters, prompt) {
  const chapterNums = Object.keys(chapters).map(k => Number(k) + 1).join(', ');
  console.log(`\n📖 Requesting review of "${synopsis.title}" (chapters ${chapterNums})`);
  console.log('─'.repeat(50));

  const response = await fetch(`${BASE_URL}/api/v1/review/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, synopsis, chapters })
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const reviewText = await streamResponse(response);

  console.log('\n' + '─'.repeat(50));
  console.log('✅ Review complete!');

  const outPath = path.join(OUT_DIR, 'review.txt');
  fs.writeFileSync(outPath, reviewText);
  console.log(`💾 Saved to ${outPath}`);

  return reviewText;
}

createReview(synopsis, chapters, customPrompt).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});

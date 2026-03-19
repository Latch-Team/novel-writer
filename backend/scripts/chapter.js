import fs from 'fs';
import path from 'path';
import { BASE_URL, OUT_DIR, loadSynopsis, streamResponse } from './streamHelper.js';

const chapterNum = parseInt(process.argv[2], 10);

if (!chapterNum || isNaN(chapterNum)) {
  console.error('Usage: node scripts/chapter.js <chapter-number>');
  console.error('       (chapter number is 1-indexed)');
  process.exit(1);
}

const synopsis = loadSynopsis();
const chapterIndex = chapterNum - 1;

if (chapterIndex < 0 || chapterIndex >= synopsis.chapterSummaries.length) {
  console.error(`❌ Invalid chapter number. Must be between 1 and ${synopsis.chapterSummaries.length}`);
  process.exit(1);
}

async function createChapter(synopsis, chapterIndex) {
  const chapter = synopsis.chapterSummaries[chapterIndex];

  console.log(`\n📝 Generating Chapter ${chapterIndex + 1}: ${chapter.title}`);
  console.log('─'.repeat(50));

  const response = await fetch(`${BASE_URL}/api/v1/chapter/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ synopsis, chapterIndex })
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const chapterText = await streamResponse(response);

  console.log('\n' + '─'.repeat(50));
  console.log('✅ Chapter generation complete!');

  const outPath = path.join(OUT_DIR, `${chapterNum}.json`);
  fs.writeFileSync(outPath, JSON.stringify({
    chapterNumber: chapterNum,
    title: chapter.title,
    content: chapterText
  }, null, 2));
  console.log(`💾 Saved to ${outPath}`);

  return chapterText;
}

createChapter(synopsis, chapterIndex).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});

import fs from 'fs';
import path from 'path';

const chapterNum = parseInt(process.argv[2], 10);

if (!chapterNum || isNaN(chapterNum)) {
  console.error('Usage: node scripts/chapter.js <chapter-number>');
  console.error('       (chapter number is 1-indexed)');
  process.exit(1);
}

const BASE_URL = process.env.API_URL || 'http://localhost:3000';
const outDir = path.join(process.cwd(), 'out');
const synopsisPath = path.join(outDir, 'synopsis.json');

if (!fs.existsSync(synopsisPath)) {
  console.error('❌ No synopsis found at out/synopsis.json');
  console.error('   Run: npm run synopsis "<title>" first');
  process.exit(1);
}

const synopsis = JSON.parse(fs.readFileSync(synopsisPath, 'utf-8'));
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

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let chapterText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const text = decoder.decode(value);
    const lines = text.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        if (data.chunk) {
          chapterText += data.chunk;
          process.stdout.write(data.chunk);
        }
        if (data.done) {
          console.log('\n' + '─'.repeat(50));
          console.log('✅ Chapter generation complete!');
        }
      }
    }
  }

  // Save to file
  const outPath = path.join(outDir, `${chapterNum}.json`);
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


import fs from 'fs';
import path from 'path';
import { BASE_URL, OUT_DIR, ensureOutDir, streamResponse } from './streamHelper.js';

const bookSettingsPath = path.join(OUT_DIR, 'bookSettings.json');

if (!fs.existsSync(bookSettingsPath)) {
  console.error('❌ No book settings found at out/bookSettings.json');
  console.error('   Run: npm run bookSettings "<genre>" "<title>" first');
  process.exit(1);
}

const bookSettings = JSON.parse(fs.readFileSync(bookSettingsPath, 'utf-8'));

async function createChapterSummaries(bookSettings) {
  console.log(`\n📝 Generating chapter summaries for: ${bookSettings.title}`);
  console.log('─'.repeat(50));

  const response = await fetch(`${BASE_URL}/api/v1/chapterSummaries/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: bookSettings.title,
      genre: bookSettings.genre,
      blurb: bookSettings.blurb,
      themes: bookSettings.themes,
      characters: bookSettings.characters,
    })
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const json = await streamResponse(response);
  const summariesData = JSON.parse(json);

  console.log('\n' + '─'.repeat(50));
  console.log('✅ Chapter summaries complete!');

  // Save the combined synopsis (bookSettings + chapterSummaries) for use by
  // the chapter and review scripts
  const synopsis = { ...bookSettings, chapterSummaries: summariesData.chapterSummaries };

  ensureOutDir();
  const outPath = path.join(OUT_DIR, 'synopsis.json');
  fs.writeFileSync(outPath, JSON.stringify(synopsis, null, 2));
  console.log(`💾 Saved to ${outPath}`);

  return synopsis;
}

createChapterSummaries(bookSettings).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});

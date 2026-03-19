import fs from 'fs';
import path from 'path';
import { BASE_URL, OUT_DIR, ensureOutDir, streamResponse } from './streamHelper.js';

const genre = process.argv[2];
const title = process.argv[3];

if (!genre || !title) {
  console.error('Usage: node scripts/bookSettings.js <genre> <title>');
  console.error('Example: node scripts/bookSettings.js "gothic horror" "The House on Hollow Hill"');
  process.exit(1);
}

async function createBookSettings(genre, title) {
  console.log(`\n📖 Generating book settings for: ${title} (${genre})`);
  console.log('─'.repeat(50));

  const response = await fetch(`${BASE_URL}/api/v1/bookSettings/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ genre, title })
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const json = await streamResponse(response);
  const bookSettings = JSON.parse(json);

  console.log('\n' + '─'.repeat(50));
  console.log('✅ Book settings complete!');

  ensureOutDir();
  const outPath = path.join(OUT_DIR, 'bookSettings.json');
  fs.writeFileSync(outPath, JSON.stringify(bookSettings, null, 2));
  console.log(`💾 Saved to ${outPath}`);

  return bookSettings;
}

createBookSettings(genre, title).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});

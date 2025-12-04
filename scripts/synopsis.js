import fs from 'fs';
import path from 'path';

const genre = process.argv[2];
const title = process.argv[3];

if (!genre || !title) {
  console.error('Usage: node scripts/synopsis.js <genre> <title>');
  console.error('Example: node scripts/synopsis.js "gothic horror" "The House on Hollow Hill"');
  process.exit(1);
}

const BASE_URL = process.env.API_URL || 'http://localhost:3000';

async function createSynopsis(genre, title) {
  const response = await fetch(`${BASE_URL}/api/v1/synopsis/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ genre, title })
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let synopsisJson = '';

  console.log(`\n📖 Generating ${genre} synopsis for: ${title}`);
  console.log('─'.repeat(50));

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const text = decoder.decode(value);
    const lines = text.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        if (data.chunk) {
          synopsisJson += data.chunk;
          process.stdout.write(data.chunk);
        }
        if (data.done) {
          console.log('\n' + '─'.repeat(50));
          console.log('✅ Synopsis generation complete!');
        }
      }
    }
  }

  // Ensure out directory exists
  const outDir = path.join(process.cwd(), 'out');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  // Save to file
  const outPath = path.join(outDir, 'synopsis.json');
  fs.writeFileSync(outPath, synopsisJson);
  console.log(`💾 Saved to ${outPath}`);

  return JSON.parse(synopsisJson);
}

createSynopsis(genre, title).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});

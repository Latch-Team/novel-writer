import fs from 'fs';
import path from 'path';

const title = process.argv[2];

if (!title) {
  console.error('Usage: node scripts/synopsis.js <title>');
  process.exit(1);
}

const BASE_URL = process.env.API_URL || 'http://localhost:3000';

async function createSynopsis(title) {
  const response = await fetch(`${BASE_URL}/api/v1/synopsis/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title })
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let synopsisJson = '';

  console.log('\n📖 Generating synopsis for:', title);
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

createSynopsis(title).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});


import fs from 'fs';
import path from 'path';

const outDir = path.join(process.cwd(), 'out');
const synopsisPath = path.join(outDir, 'synopsis.json');

if (!fs.existsSync(synopsisPath)) {
  console.error('❌ No synopsis found at out/synopsis.json');
  console.error('   Run: npm run bookSettings "<genre>" "<title>", then npm run chapterSummaries first');
  process.exit(1);
}

const synopsis = JSON.parse(fs.readFileSync(synopsisPath, 'utf-8'));

console.log(`\n📚 ${synopsis.title}`);
console.log(`🎭 Genre: ${synopsis.genre || 'unspecified'}`);
console.log('─'.repeat(50));

const tableData = synopsis.chapterSummaries.map((chapter, index) => {
  const chapterNum = index + 1;
  const chapterPath = path.join(outDir, `${chapterNum}.json`);
  const generated = fs.existsSync(chapterPath);

  return {
    '#': chapterNum,
    'Title': chapter.title,
    'Generated': generated ? '✅' : '❌'
  };
});

console.table(tableData);

const generatedCount = tableData.filter(row => row.Generated === '✅').length;
console.log(`\n📊 Progress: ${generatedCount}/${tableData.length} chapters generated`);


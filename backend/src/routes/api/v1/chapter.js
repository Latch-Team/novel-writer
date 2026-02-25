import { Router } from 'express';
import { llmQuery } from '../../../util/llm.js';

const router = Router();

function buildChapterPrompt(synopsis, chapterIndex, authorNotes) {
  const chapter = synopsis.chapterSummaries[chapterIndex];
  const totalChapters = synopsis.chapterSummaries.length;
  const chapterNum = chapterIndex + 1;
  const genre = synopsis.genre || 'literary fiction';
  
  // Build context about surrounding chapters
  const previousChapters = synopsis.chapterSummaries
    .slice(0, chapterIndex)
    .map((ch, i) => `  Chapter ${i + 1}: "${ch.title}" - ${ch.blurb}`)
    .join('\n');
  
  const followingChapters = synopsis.chapterSummaries
    .slice(chapterIndex + 1)
    .map((ch, i) => `  Chapter ${chapterIndex + 2 + i}: "${ch.title}" - ${ch.blurb}`)
    .join('\n');

  // Build character descriptions
  const characterDescriptions = synopsis.characters
    .map(c => `- ${c.name}: ${c.description}`)
    .join('\n');

  return `You are a master ${genre} novelist writing Chapter ${chapterNum} of ${totalChapters} for the ${genre} novel "${synopsis.title}".

GENRE: ${genre}
You must write in the authentic style of ${genre} fiction. This means:
- Using prose style, vocabulary, and sentence rhythms characteristic of ${genre}
- Honoring the pacing and tension-building conventions of ${genre}
- Including genre-appropriate atmosphere, settings, and descriptive elements
- Meeting reader expectations for ${genre} while avoiding clichés
- Balancing genre tropes with fresh, engaging storytelling

NOVEL OVERVIEW:
${synopsis.blurb}

THEMES TO WEAVE THROUGHOUT:
${synopsis.themes.map(t => `- ${t}`).join('\n')}

CHARACTERS:
${characterDescriptions}

${authorNotes ? `AUTHOR'S NOTES (follow these instructions carefully):
${authorNotes}

` : ''}${previousChapters ? `PREVIOUS CHAPTERS (for context and continuity):
${previousChapters}

` : ''}CURRENT CHAPTER TO WRITE:
Chapter ${chapterNum}: "${chapter.title}"
Summary: ${chapter.blurb}

${followingChapters ? `UPCOMING CHAPTERS (to foreshadow appropriately):
${followingChapters}

` : ''}WRITING INSTRUCTIONS:
1. Write the complete chapter as engaging, publishable ${genre} prose
2. Start with "# Chapter ${chapterNum}: ${chapter.title}" as the header
3. Use vivid sensory details, natural dialogue, and varied sentence structure appropriate to ${genre}
4. Show don't tell - reveal character through action and dialogue
5. Maintain consistent voice and pacing appropriate to ${genre} and the scene
6. Include scene breaks (marked with "---") where appropriate
7. End the chapter with a hook that drives the reader to continue (genre-appropriate cliffhanger or intrigue)
8. Aim for approximately 2,000-3,000 words
9. ${chapterNum === 1 ? `As this is Chapter 1, establish the ${genre} world and introduce key characters compellingly` : ''}
${chapterNum === totalChapters ? `10. As this is the final chapter, provide satisfying ${genre}-appropriate resolution while honoring the themes` : ''}

Write the chapter now:`;
}

// POST /api/v1/chapter/create
// Streams a chapter based on the provided synopsis and chapter index
router.post('/create', async (req, res) => {
  const { synopsis, chapterIndex, model, authorNotes } = req.body;

  if (!synopsis) {
    return res.status(400).json({ error: 'Synopsis is required' });
  }

  if (chapterIndex === undefined || chapterIndex === null) {
    return res.status(400).json({ error: 'Chapter index is required' });
  }

  if (!synopsis.chapterSummaries || !Array.isArray(synopsis.chapterSummaries)) {
    return res.status(400).json({ error: 'Synopsis must contain chapterSummaries array' });
  }

  if (chapterIndex < 0 || chapterIndex >= synopsis.chapterSummaries.length) {
    return res.status(400).json({ 
      error: `Invalid chapter index. Must be between 0 and ${synopsis.chapterSummaries.length - 1}` 
    });
  }

  // Set headers for streaming
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const prompt = buildChapterPrompt(synopsis, chapterIndex, authorNotes);
    
    for await (const chunk of llmQuery(prompt, { model })) {
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Chapter generation error:', error);
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

export default router;

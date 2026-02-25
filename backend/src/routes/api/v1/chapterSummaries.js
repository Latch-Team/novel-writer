import { Router } from 'express';
import { llmQuery } from '../../../util/llm.js';

const router = Router();

function buildChapterSummariesPrompt({ title, genre, blurb, themes, characters, authorNotes }) {
  const characterDescriptions = characters
    .map(c => `- ${c.name}: ${c.description}`)
    .join('\n');

  return `You are a master novelist and story architect specializing in ${genre} fiction. Create chapter summaries for the ${genre} novel "${title}".

NOVEL OVERVIEW:
${blurb}

THEMES:
${themes.map(t => `- ${t}`).join('\n')}

CHARACTERS:
${characterDescriptions}

${authorNotes ? `AUTHOR'S NOTES (follow these instructions carefully):
${authorNotes}

` : ''}Your response must be ONLY valid JSON (no markdown, no code blocks, no explanation) in this exact format:
{
  "chapterSummaries": [
    {
      "title": "Chapter Title",
      "blurb": "A 1-2 sentence summary of what happens in this chapter and how it advances the plot"
    }
  ]
}

Guidelines:
- Plan 10-15 chapters that form a complete narrative arc typical of ${genre} storytelling
- Chapter summaries should show clear progression: setup, rising action, climax, resolution
- Each chapter should have a compelling title that hints at its content and fits the ${genre} tone
- Ensure characters have meaningful arcs that develop across chapters
- Honor the pacing expectations of ${genre} fiction

Respond with ONLY the JSON object, starting with { and ending with }`;
}

router.post('/create', async (req, res) => {
  const { title, genre, blurb, themes, characters, authorNotes, model } = req.body;

  if (!title || !genre || !blurb) {
    return res.status(400).json({ error: 'Title, genre, and blurb are required' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const prompt = buildChapterSummariesPrompt({ title, genre, blurb, themes, characters, authorNotes });
    
    for await (const chunk of llmQuery(prompt, { model })) {
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Chapter summaries generation error:', error);
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

export default router;

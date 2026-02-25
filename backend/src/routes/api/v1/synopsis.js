import { Router } from 'express';
import { llmQuery } from '../../../util/llm.js';

const router = Router();

function buildSynopsisPrompt(genre, title) {
  return `You are a master novelist and story architect specializing in ${genre} fiction. Create a compelling synopsis for a ${genre} novel titled "${title}".

GENRE: ${genre}
Your synopsis must authentically embody the conventions, tropes, atmosphere, and reader expectations of ${genre} fiction while bringing fresh creativity to the genre.

Your response must be ONLY valid JSON (no markdown, no code blocks, no explanation) in this exact format:
{
  "title": "${title}",
  "genre": "${genre}",
  "blurb": "A 2-3 sentence hook that captures the essence of the story and makes readers desperate to know more",
  "themes": ["theme1", "theme2", "theme3", "theme4", "theme5"],
  "characters": [
    {
      "name": "Character Name",
      "description": "A compelling 1-2 sentence description of who they are, their role in the story, and what drives them"
    }
  ],
  "chapterSummaries": [
    {
      "title": "Chapter Title",
      "blurb": "A 1-2 sentence summary of what happens in this chapter and how it advances the plot"
    }
  ]
}

Guidelines:
- Create 4-6 memorable, complex characters with distinct voices and motivations appropriate to ${genre}
- Include at least one antagonist with understandable (if not sympathetic) motivations
- Plan 10-15 chapters that form a complete narrative arc typical of ${genre} storytelling
- Themes should resonate with ${genre} readers while being universal and thought-provoking
- The blurb should create intrigue without spoiling major plot points, using ${genre} conventions to hook readers
- Chapter summaries should show clear progression: setup, rising action, climax, resolution
- Each chapter should have a compelling title that hints at its content and fits the ${genre} tone
- Ensure characters have meaningful arcs and relationships that develop across chapters
- Honor the pacing expectations of ${genre} fiction

Respond with ONLY the JSON object, starting with { and ending with }`;
}

// POST /api/v1/synopsis/create
// Streams a synopsis based on the provided genre and title
router.post('/create', async (req, res) => {
  const { genre, title, model } = req.body;

  if (!genre) {
    return res.status(400).json({ error: 'Genre is required' });
  }

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  // Set headers for streaming
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const prompt = buildSynopsisPrompt(genre, title);
    
    for await (const chunk of llmQuery(prompt, { model })) {
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Synopsis generation error:', error);
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

export default router;

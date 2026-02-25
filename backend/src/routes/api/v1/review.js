import { Router } from 'express';
import { llmQuery } from '../../../util/llm.js';

const router = Router();

function buildReviewPrompt(prompt, synopsis, chapters) {
  const manuscriptParts = Object.entries(chapters)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([index, ch]) => {
      const summary = synopsis.chapterSummaries[Number(index)];
      const title = summary ? summary.title : `Chapter ${Number(index) + 1}`;
      return `## Chapter ${Number(index) + 1}: ${title}\n\n${ch.content}`;
    });

  return `${prompt}

NOVEL: "${synopsis.title}"
GENRE: ${synopsis.genre}
BLURB: ${synopsis.blurb}

MANUSCRIPT:
${manuscriptParts.join('\n\n---\n\n')}

Please provide your review:`;
}

router.post('/create', async (req, res) => {
  const { prompt, synopsis, chapters, model } = req.body;

  if (!synopsis) {
    return res.status(400).json({ error: 'Synopsis is required' });
  }

  if (!chapters || Object.keys(chapters).length === 0) {
    return res.status(400).json({ error: 'At least one chapter is required' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const reviewPrompt = buildReviewPrompt(
      prompt || 'You are an editor. Please review this manuscript so far.',
      synopsis,
      chapters,
    );

    for await (const chunk of llmQuery(reviewPrompt, { model })) {
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Review generation error:', error);
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

export default router;

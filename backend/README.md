# Novel Writer API

An Express.js server that exposes an API for creating novels via LLM.

## Getting Started

```bash
# Install dependencies
pnpm install

# Start the server
pnpm start

# Or run in development mode with auto-reload
pnpm dev
```

The server runs on port 3000 by default (configurable via `PORT` environment variable).

## Test Scripts

Convenient scripts are provided for testing the API:

```bash
# Generate book settings (saves to out/bookSettings.json)
pnpm bookSettings "gothic horror" "The House on Hollow Hill"

# Generate chapter summaries from the book settings (saves combined synopsis to out/synopsis.json)
pnpm chapterSummaries

# View chapter overview and generation status
pnpm overview

# Generate a specific chapter (1-indexed, saves to out/<n>.json)
pnpm chapter 1
pnpm chapter 2

# Generate an editorial review of all written chapters (saves to out/review.txt)
pnpm review
pnpm review "Focus on pacing and dialogue"   # optional custom prompt
```

## API Endpoints

All endpoints are namespaced under `/api/v1`. Every generation endpoint streams its response via Server-Sent Events (SSE).

### Health Check

```
GET /health
```

Returns `{ "status": "ok" }` if the server is running.

### Book Settings

#### Create Book Settings

```
POST /api/v1/bookSettings/create
Content-Type: application/json

{
  "genre": "gothic horror",
  "title": "The House on Hollow Hill",
  "model": "gpt-4o"          // optional
}
```

**Streams** a JSON object containing:
- `title` — the novel title
- `genre` — the novel's genre
- `blurb` — a 2-3 sentence hook
- `themes` — array of thematic elements
- `characters` — array of `{ name, description }` objects

### Chapter Summaries

#### Create Chapter Summaries

```
POST /api/v1/chapterSummaries/create
Content-Type: application/json

{
  "title": "The House on Hollow Hill",
  "genre": "gothic horror",
  "blurb": "...",
  "themes": ["..."],
  "characters": [{ "name": "...", "description": "..." }],
  "authorNotes": "optional guidance for the LLM",
  "model": "gpt-4o"          // optional
}
```

**Streams** a JSON object containing:
- `chapterSummaries` — array of `{ title, blurb }` objects (typically 10-15 chapters)

### Chapters

#### Create Chapter

```
POST /api/v1/chapter/create
Content-Type: application/json

{
  "synopsis": { ... },
  "chapterIndex": 0,
  "authorNotes": "optional guidance for the LLM",
  "model": "gpt-4o"          // optional
}
```

The `synopsis` object should contain the combined book settings and chapter summaries (i.e. `title`, `genre`, `blurb`, `themes`, `characters`, and `chapterSummaries`).

**Streams** the full prose text of the specified chapter.

### Review

#### Create Review

```
POST /api/v1/review/create
Content-Type: application/json

{
  "prompt": "optional custom review prompt",
  "synopsis": { ... },
  "chapters": {
    "0": { "content": "chapter text..." },
    "1": { "content": "chapter text..." }
  },
  "model": "gpt-4o"          // optional
}
```

**Streams** an editorial review of the manuscript so far. If `prompt` is omitted a default editorial review prompt is used.

## Streaming Format

All generation endpoints use Server-Sent Events (SSE). Each event contains:

```
data: {"chunk": "..."}
```

When complete, a final event is sent:

```
data: {"done": true}
```

If an error occurs mid-stream:

```
data: {"error": "error message"}
```

## Example Usage

```javascript
// 1. Generate book settings
const settingsRes = await fetch('http://localhost:3000/api/v1/bookSettings/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ genre: 'cozy mystery', title: 'Murder at the Marmalade Festival' })
});

// Collect streamed JSON chunks
const bookSettings = await consumeSSEStream(settingsRes);

// 2. Generate chapter summaries
const summariesRes = await fetch('http://localhost:3000/api/v1/chapterSummaries/create', {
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

const { chapterSummaries } = await consumeSSEStream(summariesRes);

// Combine into a full synopsis
const synopsis = { ...bookSettings, chapterSummaries };

// 3. Generate a chapter
const chapterRes = await fetch('http://localhost:3000/api/v1/chapter/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ synopsis, chapterIndex: 0 })
});

// Process stream similarly...
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `OPENAI_API_KEY` | OpenAI API key | Required |

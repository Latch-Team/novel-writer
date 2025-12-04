# Novel Writer API

An Express.js server that exposes an API for creating novels via LLM.

## Getting Started

```bash
# Install dependencies
npm install

# Start the server
npm start

# Or run in development mode with auto-reload
npm run dev
```

The server runs on port 3000 by default (configurable via `PORT` environment variable).

## Test Scripts

Convenient scripts are provided for testing the API:

```bash
# Generate a synopsis (saves to out/synopsis.json)
npm run synopsis "gothic horror" "The House on Hollow Hill"

# View chapter overview and generation status
npm run overview

# Generate a specific chapter (1-indexed, saves to out/<n>.json)
npm run chapter 1
npm run chapter 2
```

## API Endpoints

All endpoints are namespaced under `/api/v1`.

### Health Check

```
GET /health
```

Returns `{ "status": "ok" }` if the server is running.

### Synopsis

#### Create Synopsis

```
POST /api/v1/synopsis/create
Content-Type: application/json

{
  "genre": "gothic horror",
  "title": "The House on Hollow Hill"
}
```

**Streams** a synopsis object containing:
- `title` - The novel title
- `genre` - The novel's genre
- `blurb` - A short description of the novel
- `themes` - Array of thematic elements
- `characters` - Array of character objects with `name` and `description`
- `chapterSummaries` - Array of chapter objects with `title` and `blurb`

### Chapters

#### Create Chapter

```
POST /api/v1/chapter/create
Content-Type: application/json

{
  "synopsis": { ... },
  "chapterIndex": 0
}
```

**Streams** the full text of the specified chapter, written in the genre specified in the synopsis.

## Streaming Format

Both endpoints use Server-Sent Events (SSE) for streaming. Each event contains:

```
data: {"chunk": "..."}
```

When complete, a final event is sent:

```
data: {"done": true}
```

## Example Usage

```javascript
// Create a synopsis
const response = await fetch('http://localhost:3000/api/v1/synopsis/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    genre: 'cozy mystery',
    title: 'Murder at the Marmalade Festival' 
  })
});

const reader = response.body.getReader();
const decoder = new TextDecoder();
let synopsis = '';

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  
  const text = decoder.decode(value);
  const lines = text.split('\n');
  
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = JSON.parse(line.slice(6));
      if (data.chunk) {
        synopsis += data.chunk;
      }
    }
  }
}

const synopsisObj = JSON.parse(synopsis);

// Create a chapter
const chapterResponse = await fetch('http://localhost:3000/api/v1/chapter/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    synopsis: synopsisObj, 
    chapterIndex: 0 
  })
});

// Process stream similarly...
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `OPENAI_API_KEY` | OpenAI API key | Required |

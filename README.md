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
  "title": "The Last Algorithm"
}
```

**Streams** a synopsis object containing:
- `title` - The novel title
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

**Streams** the full text of the specified chapter.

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
  body: JSON.stringify({ title: 'My Novel' })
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


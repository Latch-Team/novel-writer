# Novel Writer

A monorepo for creating novels via LLM — backend API and frontend UI.

## Structure

```
novel-writer/
├── backend/   — Express.js API server (OpenAI-powered novel generation)
├── frontend/  — React + Redux UI (Vite)
```

## Prerequisites

- Node.js >= 18
- [pnpm](https://pnpm.io/)

## Getting Started

```bash
# Install all dependencies
pnpm install

# Run both backend and frontend in development mode
pnpm dev

# Or run them individually
pnpm dev:backend
pnpm dev:frontend
```

## Packages

### Backend (`backend/`)

Express.js server exposing an API for novel creation via LLM. See [`backend/README.md`](backend/README.md) for full API documentation.

### Frontend (`frontend/`)

React + Redux application (scaffolded with Vite). Under construction.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Backend server port | `3000` |
| `OPENAI_API_KEY` | OpenAI API key | Required |

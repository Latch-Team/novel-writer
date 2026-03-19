import { addLogEntry } from './loggingSlice'

const IMMEDIATE_ACTIONS = new Set([
  'books/synopsisGenerationStarted',
  'books/chapterSummariesGenerationStarted',
  'books/chapterGenerationStarted',
  'books/addBook',
])

const ACTION_MAP = {
  'books/updateBookMeta': (action) => {
    const { title, genre } = action.payload
    const parts = []
    if (title !== undefined) parts.push({ page: 'Book Settings', field: 'Title', value: title })
    if (genre !== undefined) parts.push({ page: 'Book Settings', field: 'Genre', value: genre })
    return parts
  },
  'books/updateAuthorNotes': (action) => [{
    page: 'Book Settings',
    field: "Author's Notes",
    value: action.payload.authorNotes,
  }],
  'books/updateReviewPrompt': (action) => [{
    page: 'Review',
    field: 'Editor Prompt',
    value: action.payload.reviewPrompt,
  }],
  'books/updateSynopsis': (action) => {
    const s = action.payload.synopsis
    const entries = []
    if (s.blurb !== undefined) entries.push({ page: 'Book Settings', field: 'Blurb', value: s.blurb })
    if (s.themes) entries.push({ page: 'Book Settings', field: 'Themes', value: s.themes.join(', ') })
    if (s.characters) entries.push({
      page: 'Book Settings',
      field: 'Characters',
      value: s.characters.map((c) => `${c.name}: ${c.description}`).join('\n'),
    })
    if (s.chapterSummaries) entries.push({
      page: 'Book Settings',
      field: 'Chapter Summaries',
      value: s.chapterSummaries.map((c, i) => `${i + 1}. ${c.title}: ${c.blurb}`).join('\n'),
    })
    return entries
  },
  'books/synopsisGenerationStarted': () => [{
    page: 'Book Settings',
    field: 'Action',
    value: 'Generate Book Settings',
  }],
  'books/chapterSummariesGenerationStarted': () => [{
    page: 'Book Settings',
    field: 'Action',
    value: 'Generate Chapter Summaries',
  }],
  'books/chapterGenerationStarted': (action) => [{
    page: 'Book Page',
    field: 'Action',
    value: `Generate Chapter ${action.payload.chapterIndex + 1}`,
  }],
  'settings/setModel': (action) => [{
    page: 'Settings',
    field: 'Model',
    value: action.payload,
  }],
  'books/addBook': (action) => [{
    page: 'Dashboard',
    field: 'Action',
    value: `New Book: "${action.payload.title}" (${action.payload.genre})`,
  }],
}

const IDLE_MS = 3000
const pendingTimers = new Map()

export const loggingMiddleware = (store) => (next) => (action) => {
  const result = next(action)

  const state = store.getState()
  if (!state.logging.activeSessionId) return result

  const handler = ACTION_MAP[action.type]
  if (!handler) return result

  const isImmediate = IMMEDIATE_ACTIONS.has(action.type)
  const entries = handler(action)

  for (const entry of entries) {
    const key = `${entry.page}:${entry.field}`

    if (isImmediate) {
      const pending = pendingTimers.get(key)
      if (pending) { clearTimeout(pending); pendingTimers.delete(key) }
      store.dispatch(addLogEntry(entry))
    } else {
      const pending = pendingTimers.get(key)
      if (pending) clearTimeout(pending)
      pendingTimers.set(key, setTimeout(() => {
        pendingTimers.delete(key)
        if (store.getState().logging.activeSessionId) {
          store.dispatch(addLogEntry(entry))
        }
      }, IDLE_MS))
    }
  }

  return result
}

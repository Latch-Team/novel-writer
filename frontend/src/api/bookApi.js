import {
  synopsisGenerationStarted,
  synopsisChunkReceived,
  synopsisGenerationCompleted,
  synopsisGenerationFailed,
  chapterGenerationStarted,
  chapterChunkReceived,
  chapterGenerationCompleted,
  chapterGenerationFailed,
  selectBookById,
} from '../store/booksSlice'

const activeControllers = new Map()

function controllerKey(bookId, chapterIndex) {
  return `${bookId}:${chapterIndex}`
}

async function streamSSE(url, body, { onChunk, onDone, onError, signal }) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const text = decoder.decode(value)
      for (const line of text.split('\n')) {
        if (!line.startsWith('data: ')) continue
        try {
          const data = JSON.parse(line.slice(6))
          if (data.chunk) onChunk(data.chunk)
          if (data.done) onDone()
          if (data.error) onError(data.error)
        } catch {
          // ignore malformed SSE frames
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

export function generateSynopsis(bookId) {
  return async (dispatch, getState) => {
    const state = getState()
    const book = selectBookById(state, bookId)
    if (!book) return
    const model = state.settings.model

    dispatch(synopsisGenerationStarted(bookId))
    let fullText = ''

    try {
      await streamSSE(
        '/api/v1/synopsis/create',
        { genre: book.genre, title: book.title, model },
        {
          onChunk(chunk) {
            fullText += chunk
            dispatch(synopsisChunkReceived({ bookId, chunk }))
          },
          onDone() {
            try {
              const synopsis = JSON.parse(fullText)
              dispatch(synopsisGenerationCompleted({ bookId, synopsis }))
            } catch {
              dispatch(synopsisGenerationFailed({ bookId, error: 'Failed to parse synopsis JSON' }))
            }
          },
          onError(error) {
            dispatch(synopsisGenerationFailed({ bookId, error }))
          },
        },
      )
    } catch (error) {
      dispatch(synopsisGenerationFailed({ bookId, error: error.message }))
    }
  }
}

export function generateChapter(bookId, chapterIndex) {
  return async (dispatch, getState) => {
    const state = getState()
    const book = selectBookById(state, bookId)
    if (!book?.synopsis) return
    const model = state.settings.model

    const key = controllerKey(bookId, chapterIndex)
    const existing = activeControllers.get(key)
    if (existing) existing.abort()

    const controller = new AbortController()
    activeControllers.set(key, controller)

    dispatch(chapterGenerationStarted({ bookId, chapterIndex }))

    try {
      await streamSSE(
        '/api/v1/chapter/create',
        { synopsis: book.synopsis, chapterIndex, model, authorNotes: book.authorNotes },
        {
          onChunk(chunk) {
            dispatch(chapterChunkReceived({ bookId, chapterIndex, chunk }))
          },
          onDone() {
            dispatch(chapterGenerationCompleted({ bookId, chapterIndex }))
          },
          onError(error) {
            dispatch(chapterGenerationFailed({ bookId, chapterIndex, error }))
          },
          signal: controller.signal,
        },
      )
    } catch (error) {
      if (error.name === 'AbortError') {
        dispatch(chapterGenerationCompleted({ bookId, chapterIndex }))
      } else {
        dispatch(chapterGenerationFailed({ bookId, chapterIndex, error: error.message }))
      }
    } finally {
      activeControllers.delete(key)
    }
  }
}

export function stopChapterGeneration(bookId, chapterIndex) {
  const key = controllerKey(bookId, chapterIndex)
  const controller = activeControllers.get(key)
  if (controller) controller.abort()
}

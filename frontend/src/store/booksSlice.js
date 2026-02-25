import { createSlice, createEntityAdapter } from '@reduxjs/toolkit'
import { v4 as uuidv4 } from 'uuid'

const booksAdapter = createEntityAdapter({
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt),
})

const initialState = booksAdapter.getInitialState({
  activeBookId: null,
  hydrated: false,
})

const booksSlice = createSlice({
  name: 'books',
  initialState,
  reducers: {
    hydrateBooks(state, action) {
      booksAdapter.setAll(state, action.payload.books)
      state.activeBookId = action.payload.activeBookId ?? null
      state.hydrated = true
    },

    addBook: {
      reducer(state, action) {
        booksAdapter.addOne(state, action.payload)
        state.activeBookId = action.payload.id
      },
      prepare({ title, genre }) {
        const now = new Date().toISOString()
        return {
          payload: {
            id: uuidv4(),
            title,
            genre,
            synopsis: null,
            synopsisStatus: 'idle',
            synopsisRaw: '',
            authorNotes: '',
            reviewPrompt: '',
            chapters: {},
            lastViewedChapter: 0,
            createdAt: now,
            updatedAt: now,
          },
        }
      },
    },

    removeBook(state, action) {
      const id = action.payload
      booksAdapter.removeOne(state, id)
      if (state.activeBookId === id) {
        state.activeBookId = state.ids[0] ?? null
      }
    },

    setActiveBook(state, action) {
      state.activeBookId = action.payload
    },

    updateBookMeta(state, action) {
      const { id, title, genre } = action.payload
      const book = state.entities[id]
      if (!book) return
      if (title !== undefined) book.title = title
      if (genre !== undefined) book.genre = genre
      book.updatedAt = new Date().toISOString()
    },

    updateAuthorNotes(state, action) {
      const { bookId, authorNotes } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.authorNotes = authorNotes
      book.updatedAt = new Date().toISOString()
    },

    updateReviewPrompt(state, action) {
      const { bookId, reviewPrompt } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.reviewPrompt = reviewPrompt
      book.updatedAt = new Date().toISOString()
    },

    // --- Synopsis lifecycle ---

    synopsisGenerationStarted(state, action) {
      const book = state.entities[action.payload]
      if (!book) return
      book.synopsisStatus = 'generating'
      book.synopsisRaw = ''
      book.synopsis = null
      book.updatedAt = new Date().toISOString()
    },

    synopsisChunkReceived(state, action) {
      const { bookId, chunk } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.synopsisRaw += chunk
    },

    synopsisGenerationCompleted(state, action) {
      const { bookId, synopsis } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.synopsis = synopsis
      book.synopsisStatus = 'complete'
      book.synopsisRaw = ''
      book.chapters = {}
      book.updatedAt = new Date().toISOString()
    },

    synopsisGenerationFailed(state, action) {
      const { bookId, error } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.synopsisStatus = 'error'
      book.synopsisError = error
      book.updatedAt = new Date().toISOString()
    },

    updateSynopsis(state, action) {
      const { bookId, synopsis } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.synopsis = synopsis
      book.updatedAt = new Date().toISOString()
    },

    // --- Chapter lifecycle ---

    chapterGenerationStarted(state, action) {
      const { bookId, chapterIndex } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.chapters[chapterIndex] = {
        content: '',
        status: 'generating',
      }
      book.updatedAt = new Date().toISOString()
    },

    chapterChunkReceived(state, action) {
      const { bookId, chapterIndex, chunk } = action.payload
      const book = state.entities[bookId]
      if (!book || !book.chapters[chapterIndex]) return
      book.chapters[chapterIndex].content += chunk
    },

    chapterGenerationCompleted(state, action) {
      const { bookId, chapterIndex } = action.payload
      const book = state.entities[bookId]
      if (!book || !book.chapters[chapterIndex]) return
      book.chapters[chapterIndex].status = 'complete'
      book.updatedAt = new Date().toISOString()
    },

    chapterGenerationFailed(state, action) {
      const { bookId, chapterIndex, error } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.chapters[chapterIndex] = {
        ...(book.chapters[chapterIndex] || {}),
        status: 'error',
        error,
      }
      book.updatedAt = new Date().toISOString()
    },

    setLastViewedChapter(state, action) {
      const { bookId, chapterIndex } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.lastViewedChapter = chapterIndex
    },

    updateChapterContent(state, action) {
      const { bookId, chapterIndex, content } = action.payload
      const book = state.entities[bookId]
      if (!book) return
      book.chapters[chapterIndex] = {
        ...(book.chapters[chapterIndex] || {}),
        content,
        status: 'complete',
      }
      book.updatedAt = new Date().toISOString()
    },
  },
})

export const {
  hydrateBooks,
  addBook,
  removeBook,
  setActiveBook,
  updateBookMeta,
  updateAuthorNotes,
  updateReviewPrompt,
  synopsisGenerationStarted,
  synopsisChunkReceived,
  synopsisGenerationCompleted,
  synopsisGenerationFailed,
  updateSynopsis,
  chapterGenerationStarted,
  chapterChunkReceived,
  chapterGenerationCompleted,
  chapterGenerationFailed,
  setLastViewedChapter,
  updateChapterContent,
} = booksSlice.actions

export const {
  selectAll: selectAllBooks,
  selectById: selectBookById,
  selectIds: selectBookIds,
} = booksAdapter.getSelectors((state) => state.books)

export const selectActiveBookId = (state) => state.books.activeBookId
export const selectActiveBook = (state) => {
  const id = state.books.activeBookId
  return id ? state.books.entities[id] : null
}
export const selectHydrated = (state) => state.books.hydrated

export default booksSlice.reducer

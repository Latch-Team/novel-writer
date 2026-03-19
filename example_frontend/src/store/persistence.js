import { openDB } from 'idb'

const DB_NAME = 'novel-writer'
const DB_VERSION = 1
const BOOKS_STORE = 'books'
const META_STORE = 'meta'

function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(BOOKS_STORE)) {
        db.createObjectStore(BOOKS_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE)
      }
    },
  })
}

export async function loadBooksFromDB() {
  const db = await getDB()
  const [books, activeBookId] = await Promise.all([
    db.getAll(BOOKS_STORE),
    db.get(META_STORE, 'activeBookId'),
  ])
  return { books, activeBookId: activeBookId ?? null }
}

export async function loadSettingsFromDB() {
  const db = await getDB()
  const model = await db.get(META_STORE, 'model')
  return { model: model ?? null }
}

export async function saveModelToDB(model) {
  const db = await getDB()
  await db.put(META_STORE, model, 'model')
}

export async function loadLoggingSessionsFromDB() {
  const db = await getDB()
  const sessions = await db.get(META_STORE, 'loggingSessions')
  return sessions ?? []
}

export async function saveLoggingSessionsToDB(sessions) {
  const db = await getDB()
  await db.put(META_STORE, sessions, 'loggingSessions')
}

export async function saveBookToDB(book) {
  const db = await getDB()
  await db.put(BOOKS_STORE, book)
}

export async function deleteBookFromDB(bookId) {
  const db = await getDB()
  await db.delete(BOOKS_STORE, bookId)
}

export async function saveActiveBookId(activeBookId) {
  const db = await getDB()
  await db.put(META_STORE, activeBookId, 'activeBookId')
}

/**
 * Redux store subscriber that persists book changes to IndexedDB.
 * Diffs previous vs current state and only writes what changed.
 */
export function createPersistenceSubscriber(store) {
  let prev = store.getState()

  return () => {
    const curr = store.getState()
    if (curr === prev) return

    const prevBooks = prev.books
    const currBooks = curr.books

    if (currBooks !== prevBooks) {
      if (currBooks.activeBookId !== prevBooks.activeBookId) {
        saveActiveBookId(currBooks.activeBookId)
      }

      for (const id of currBooks.ids) {
        if (currBooks.entities[id] !== prevBooks.entities[id]) {
          saveBookToDB(currBooks.entities[id])
        }
      }

      for (const id of prevBooks.ids) {
        if (!currBooks.entities[id]) {
          deleteBookFromDB(id)
        }
      }
    }

    if (curr.settings.model !== prev.settings.model) {
      saveModelToDB(curr.settings.model)
    }

    if (curr.logging !== prev.logging) {
      saveLoggingSessionsToDB(curr.logging.sessions)
    }

    prev = curr
  }
}

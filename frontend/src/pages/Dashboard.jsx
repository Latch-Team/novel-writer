import { useState, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { selectAllBooks, addBook, importBook } from '../store/booksSlice'
import {
  selectSessions,
  selectIsLogging,
  startSession,
  stopSession,
  deleteSession,
} from '../store/loggingSlice'
import BookCard from '../components/BookCard'
import NewBookModal from '../components/NewBookModal'
import BookSettingsModal from '../components/BookSettingsModal'
import ModelSelector from '../components/ModelSelector'

function formatLogForExport(session) {
  const lines = [`Session started: ${new Date(session.startedAt).toLocaleString()}`]
  if (session.stoppedAt) {
    lines.push(`Session stopped: ${new Date(session.stoppedAt).toLocaleString()}`)
  }
  lines.push(`Entries: ${session.entries.length}`, '')

  for (const entry of session.entries) {
    lines.push(`Time: ${new Date(entry.timestamp).toLocaleString()}`)
    lines.push(`Page: ${entry.page}`)
    lines.push(`Field: ${entry.field}`)
    lines.push(`Value: ${entry.value}`)
    lines.push('')
  }
  return lines.join('\n')
}

function downloadFile(filename, content, type = 'text/plain') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function Dashboard() {
  const dispatch = useDispatch()
  const books = useSelector(selectAllBooks)
  const sessions = useSelector(selectSessions)
  const isLogging = useSelector(selectIsLogging)
  const [showNewBook, setShowNewBook] = useState(false)
  const [settingsBookId, setSettingsBookId] = useState(null)
  const importRef = useRef(null)

  const handleExportBook = (book) => {
    const data = JSON.stringify(book, null, 2)
    const filename = `${book.title.replace(/[^a-zA-Z0-9]/g, '_')}.json`
    downloadFile(filename, data, 'application/json')
  }

  const handleImportBookFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result)
        if (!imported.title || !imported.genre) {
          alert('Invalid book file: missing title or genre.')
          return
        }
        const action = dispatch(addBook({ title: imported.title, genre: imported.genre }))
        const newId = action.payload.id
        const { id: _, createdAt: __, updatedAt: ___, ...rest } = imported
        dispatch(importBook({ id: newId, ...rest }))
      } catch {
        alert('Failed to parse book file.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleExportLog = (session) => {
    const text = formatLogForExport(session)
    const date = new Date(session.startedAt).toISOString().slice(0, 10)
    downloadFile(`log_${date}_${session.id.slice(0, 8)}.txt`, text)
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Novel Writer</h1>
        <p>Create and manage your novels</p>
        <ModelSelector />
      </div>

      <div className="book-grid">
        {books.map((book) => (
          <BookCard
            key={book.id}
            book={book}
            onSettings={() => setSettingsBookId(book.id)}
            onExport={() => handleExportBook(book)}
          />
        ))}

        <div
          className="book-card new-book-card"
          onClick={() => setShowNewBook(true)}
        >
          <span className="plus">+</span>
          <span>New Book</span>
        </div>

        <div
          className="book-card new-book-card"
          onClick={() => importRef.current?.click()}
        >
          <span className="plus">&uarr;</span>
          <span>Import Book</span>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={handleImportBookFile}
          />
        </div>
      </div>

      {showNewBook && (
        <NewBookModal
          onClose={() => setShowNewBook(false)}
          onCreated={(bookId) => {
            setShowNewBook(false)
            setSettingsBookId(bookId)
          }}
        />
      )}

      {settingsBookId && (
        <BookSettingsModal
          bookId={settingsBookId}
          onClose={() => setSettingsBookId(null)}
        />
      )}

      <div className="logging-section">
        <div className="logging-header">
          <h2>Activity Logs</h2>
          {isLogging ? (
            <button className="btn-danger" onClick={() => dispatch(stopSession())}>
              Stop Logging
            </button>
          ) : (
            <button className="btn-primary" onClick={() => dispatch(startSession())}>
              Start Logging
            </button>
          )}
        </div>
        {isLogging && (
          <p className="logging-active-indicator">
            <span className="spinner">&#9696;</span> Logging active &mdash; your edits and actions are being recorded.
          </p>
        )}
        {sessions.length > 0 ? (
          <div className="log-list">
            {[...sessions].reverse().map((session) => (
              <div key={session.id} className="log-item">
                <div className="log-item-info">
                  <span className="log-item-date">
                    {new Date(session.startedAt).toLocaleString()}
                  </span>
                  <span className="log-item-count">
                    {session.entries.length} entries
                  </span>
                  {!session.stoppedAt && (
                    <span className="log-item-active">Active</span>
                  )}
                </div>
                <div className="log-item-actions">
                  <button className="btn-secondary" onClick={() => handleExportLog(session)}>
                    Export
                  </button>
                  <button className="btn-secondary" onClick={() => dispatch(deleteSession(session.id))}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="log-empty">No logging sessions yet.</p>
        )}
      </div>
    </div>
  )
}

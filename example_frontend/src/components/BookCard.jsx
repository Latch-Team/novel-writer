import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { removeBook } from '../store/booksSlice'

export default function BookCard({ book, onSettings, onExport }) {
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const totalChapters = book.synopsis?.chapterSummaries?.length || 0
  const completedChapters = Object.values(book.chapters || {})
    .filter((ch) => ch.status === 'complete').length
  const completion = totalChapters > 0
    ? Math.round((completedChapters / totalChapters) * 100)
    : 0

  const statusLabel = !book.synopsis
    ? (book.synopsisStatus === 'generating' ? 'Generating synopsis...' : 'No synopsis yet')
    : `${completedChapters} of ${totalChapters} chapters`

  const handleDelete = (e) => {
    e.stopPropagation()
    if (window.confirm(`Delete "${book.title}"? This cannot be undone.`)) {
      dispatch(removeBook(book.id))
    }
  }

  return (
    <div className="book-card" onClick={() => navigate(`/book/${book.id}`)}>
      <button className="card-delete-btn" onClick={handleDelete} title="Delete book">&times;</button>
      <div className="book-title">{book.title}</div>
      <div className="book-genre">{book.genre}</div>
      <div className="book-status">{statusLabel}</div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${completion}%` }} />
      </div>
      <div className="card-actions">
        <button
          className="btn-secondary"
          onClick={(e) => { e.stopPropagation(); onSettings() }}
        >
          Settings
        </button>
        <button
          className="btn-secondary"
          onClick={(e) => { e.stopPropagation(); onExport() }}
        >
          Export
        </button>
      </div>
    </div>
  )
}

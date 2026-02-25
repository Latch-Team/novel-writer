import { useNavigate } from 'react-router-dom'

export default function BookCard({ book, onSettings }) {
  const navigate = useNavigate()

  const totalChapters = book.synopsis?.chapterSummaries?.length || 0
  const completedChapters = Object.values(book.chapters || {})
    .filter((ch) => ch.status === 'complete').length
  const completion = totalChapters > 0
    ? Math.round((completedChapters / totalChapters) * 100)
    : 0

  const statusLabel = !book.synopsis
    ? (book.synopsisStatus === 'generating' ? 'Generating synopsis...' : 'No synopsis yet')
    : `${completedChapters} of ${totalChapters} chapters`

  return (
    <div className="book-card" onClick={() => navigate(`/book/${book.id}`)}>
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
          Book Settings
        </button>
      </div>
    </div>
  )
}

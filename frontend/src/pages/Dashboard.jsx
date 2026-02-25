import { useState } from 'react'
import { useSelector } from 'react-redux'
import { selectAllBooks } from '../store/booksSlice'
import BookCard from '../components/BookCard'
import NewBookModal from '../components/NewBookModal'
import SynopsisModal from '../components/SynopsisModal'
import ModelSelector from '../components/ModelSelector'

export default function Dashboard() {
  const books = useSelector(selectAllBooks)
  const [showNewBook, setShowNewBook] = useState(false)
  const [synopsisBookId, setSynopsisBookId] = useState(null)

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
            onSynopsis={() => setSynopsisBookId(book.id)}
          />
        ))}

        <div
          className="book-card new-book-card"
          onClick={() => setShowNewBook(true)}
        >
          <span className="plus">+</span>
          <span>New Book</span>
        </div>
      </div>

      {showNewBook && (
        <NewBookModal
          onClose={() => setShowNewBook(false)}
          onCreated={(bookId) => {
            setShowNewBook(false)
            setSynopsisBookId(bookId)
          }}
        />
      )}

      {synopsisBookId && (
        <SynopsisModal
          bookId={synopsisBookId}
          onClose={() => setSynopsisBookId(null)}
        />
      )}
    </div>
  )
}

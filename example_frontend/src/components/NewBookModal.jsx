import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { addBook } from '../store/booksSlice'
import { generateBookSettings } from '../api/bookApi'
import Modal from './Modal'

export default function NewBookModal({ onClose, onCreated }) {
  const dispatch = useDispatch()
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('')

  const canSubmit = title.trim() && genre.trim()

  const handleNext = () => {
    if (!canSubmit) return
    const action = dispatch(addBook({ title: title.trim(), genre: genre.trim() }))
    const bookId = action.payload.id
    dispatch(generateBookSettings(bookId, { chainChapterSummaries: true }))
    onCreated(bookId)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && canSubmit) handleNext()
  }

  return (
    <Modal
      title="New Book"
      onClose={onClose}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={!canSubmit} onClick={handleNext}>Next</button>
        </>
      }
    >
      <div className="new-book-form">
        <div className="form-group">
          <label>Title</label>
          <input
            autoFocus
            placeholder="Enter your book title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
        <div className="form-group">
          <label>Genre</label>
          <input
            placeholder="e.g. gothic horror, cozy mystery, sci-fi"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
      </div>
    </Modal>
  )
}

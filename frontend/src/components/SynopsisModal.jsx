import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { selectBookById, updateSynopsis, updateAuthorNotes, setLastViewedChapter } from '../store/booksSlice'
import { generateSynopsis } from '../api/bookApi'
import Modal from './Modal'

export default function SynopsisModal({ bookId, onClose }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const book = useSelector((state) => selectBookById(state, bookId))

  if (!book) return null

  const { synopsis, synopsisStatus, synopsisRaw } = book

  const goToBook = () => {
    onClose()
    navigate(`/book/${bookId}`)
  }

  const goToChapter = (index) => {
    dispatch(setLastViewedChapter({ bookId, chapterIndex: index }))
    onClose()
    navigate(`/book/${bookId}`)
  }

  const handleRegenerate = () => {
    dispatch(generateSynopsis(bookId))
  }

  const updateField = (field, value) => {
    dispatch(updateSynopsis({ bookId, synopsis: { ...synopsis, [field]: value } }))
  }

  const updateCharacter = (index, key, value) => {
    const chars = [...synopsis.characters]
    chars[index] = { ...chars[index], [key]: value }
    updateField('characters', chars)
  }

  const removeCharacter = (index) => {
    updateField('characters', synopsis.characters.filter((_, i) => i !== index))
  }

  const addCharacter = () => {
    updateField('characters', [...synopsis.characters, { name: '', description: '' }])
  }

  const updateChapterSummary = (index, key, value) => {
    const summaries = [...synopsis.chapterSummaries]
    summaries[index] = { ...summaries[index], [key]: value }
    updateField('chapterSummaries', summaries)
  }

  const removeChapterSummary = (index) => {
    updateField('chapterSummaries', synopsis.chapterSummaries.filter((_, i) => i !== index))
  }

  const addChapterSummary = () => {
    updateField('chapterSummaries', [...synopsis.chapterSummaries, { title: '', blurb: '' }])
  }

  const addTheme = (value) => {
    if (value.trim() && !synopsis.themes.includes(value.trim())) {
      updateField('themes', [...synopsis.themes, value.trim()])
    }
  }

  const removeTheme = (index) => {
    updateField('themes', synopsis.themes.filter((_, i) => i !== index))
  }

  const renderGenerating = () => (
    <div className="synopsis-generating">
      <div className="generating-label">
        <span className="spinner">&#9696;</span>
        Generating synopsis...
      </div>
      {synopsisRaw || 'Waiting for response...'}
    </div>
  )

  const renderError = () => (
    <div>
      <div className="synopsis-error">
        Failed to generate synopsis: {book.synopsisError || 'Unknown error'}
      </div>
      <div style={{ marginTop: '1rem' }}>
        <button className="btn-primary" onClick={handleRegenerate}>Retry</button>
      </div>
    </div>
  )

  const renderIdle = () => (
    <div style={{ textAlign: 'center', padding: '2rem 0' }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
        No synopsis has been generated yet.
      </p>
      <button className="btn-primary" onClick={handleRegenerate}>Generate Synopsis</button>
    </div>
  )

  const renderSynopsis = () => (
    <div className="synopsis-content">
      <section>
        <div className="section-label">Blurb</div>
        <textarea
          className="blurb-textarea"
          value={synopsis.blurb}
          onChange={(e) => updateField('blurb', e.target.value)}
        />
      </section>

      <section>
        <div className="section-label">Author&rsquo;s Notes</div>
        <textarea
          className="author-notes-textarea"
          value={book.authorNotes || ''}
          placeholder="Add notes about voice, style, perspective, audience, etc. These will guide chapter generation."
          onChange={(e) => dispatch(updateAuthorNotes({ bookId, authorNotes: e.target.value }))}
        />
      </section>

      <section>
        <div className="section-label">Themes</div>
        <div className="themes-list">
          {synopsis.themes.map((theme, i) => (
            <span key={i} className="theme-tag">
              {theme}
              <button onClick={() => removeTheme(i)}>&times;</button>
            </span>
          ))}
          <input
            className="theme-add-input"
            placeholder="Add theme..."
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                addTheme(e.target.value)
                e.target.value = ''
              }
            }}
          />
        </div>
      </section>

      <section>
        <div className="section-label">Characters</div>
        {synopsis.characters.map((char, i) => (
          <div key={i} className="character-card">
            <div className="char-row">
              <input
                className="char-name"
                value={char.name}
                placeholder="Name"
                onChange={(e) => updateCharacter(i, 'name', e.target.value)}
              />
              <button className="remove-btn" onClick={() => removeCharacter(i)}>&times;</button>
            </div>
            <div className="char-desc">
              <textarea
                value={char.description}
                placeholder="Description"
                onChange={(e) => updateCharacter(i, 'description', e.target.value)}
                rows={3}
              />
            </div>
          </div>
        ))}
        <button className="add-btn" onClick={addCharacter}>+ Add Character</button>
      </section>

      <section>
        <div className="section-label">Chapters</div>
        {synopsis.chapterSummaries.map((ch, i) => (
          <div key={i} className="chapter-summary-card">
            <div className="chap-row">
              <span className="chap-num">{i + 1}.</span>
              <input
                value={ch.title}
                placeholder="Chapter title"
                onChange={(e) => updateChapterSummary(i, 'title', e.target.value)}
              />
              <button className="remove-btn" onClick={() => removeChapterSummary(i)}>&times;</button>
            </div>
            <div className="chap-blurb">
              <textarea
                value={ch.blurb}
                placeholder="Chapter summary"
                onChange={(e) => updateChapterSummary(i, 'blurb', e.target.value)}
                rows={3}
              />
            </div>
          </div>
        ))}
        <button className="add-btn" onClick={addChapterSummary}>+ Add Chapter</button>

        <div className="synopsis-nav-buttons">
          {synopsis.chapterSummaries.map((_, i) => (
            <button key={i} className="btn-secondary" onClick={() => goToChapter(i)}>
              Ch. {i + 1}
            </button>
          ))}
        </div>
      </section>
    </div>
  )

  const body = synopsisStatus === 'generating' ? renderGenerating()
    : synopsisStatus === 'error' ? renderError()
    : synopsis ? renderSynopsis()
    : renderIdle()

  return (
    <Modal
      title={book.title}
      size="large"
      onClose={onClose}
      footer={
        synopsis && (
          <button className="btn-primary" onClick={goToBook}>
            Read Book
          </button>
        )
      }
    >
      {body}
    </Modal>
  )
}

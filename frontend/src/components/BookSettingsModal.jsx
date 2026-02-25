import { useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { selectBookById, updateSynopsis, updateAuthorNotes, setLastViewedChapter } from '../store/booksSlice'
import { generateBookSettings, generateChapterSummaries } from '../api/bookApi'
import Modal from './Modal'

function tryParsePartialJSON(raw) {
  if (!raw || !raw.trim()) return null
  try { return JSON.parse(raw) } catch {}

  let repaired = raw
  let inString = false
  let escape = false
  const stack = []

  for (let i = 0; i < repaired.length; i++) {
    const ch = repaired[i]
    if (escape) { escape = false; continue }
    if (ch === '\\') { escape = true; continue }
    if (ch === '"') { inString = !inString; continue }
    if (inString) continue
    if (ch === '{') stack.push('}')
    else if (ch === '[') stack.push(']')
    else if (ch === '}' || ch === ']') stack.pop()
  }

  if (inString) repaired += '"'
  repaired = repaired.replace(/,\s*$/, '')
  while (stack.length) repaired += stack.pop()

  try { return JSON.parse(repaired) } catch {}
  return null
}

export default function BookSettingsModal({ bookId, onClose }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const book = useSelector((state) => selectBookById(state, bookId))

  if (!book) return null

  const { synopsis, synopsisStatus, synopsisRaw, chapterSummariesStatus, chapterSummariesRaw } = book
  const isGeneratingSettings = synopsisStatus === 'generating'
  const isGeneratingSummaries = chapterSummariesStatus === 'generating'
  const lastParsedSettingsRef = useRef(null)
  const lastParsedSummariesRef = useRef(null)

  let displaySettings
  if (isGeneratingSettings) {
    const parsed = tryParsePartialJSON(synopsisRaw)
    if (parsed) lastParsedSettingsRef.current = parsed
    displaySettings = lastParsedSettingsRef.current
  } else {
    displaySettings = synopsis
    lastParsedSettingsRef.current = null
  }

  let displaySummaries
  if (isGeneratingSummaries) {
    const parsed = tryParsePartialJSON(chapterSummariesRaw)
    if (parsed?.chapterSummaries) lastParsedSummariesRef.current = parsed.chapterSummaries
    displaySummaries = lastParsedSummariesRef.current
  } else {
    displaySummaries = synopsis?.chapterSummaries
    lastParsedSummariesRef.current = null
  }

  const goToBook = () => {
    onClose()
    navigate(`/book/${bookId}`)
  }

  const handleRegenerateSettings = () => {
    dispatch(generateBookSettings(bookId))
  }

  const handleGenerateSummaries = () => {
    dispatch(generateChapterSummaries(bookId))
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

  const renderSettingsFields = (data, readOnly) => (
    <>
      {(isGeneratingSettings) && (
        <div className="generating-label" style={{ marginBottom: '1rem' }}>
          <span className="spinner">&#9696;</span>
          Generating book settings...
        </div>
      )}

      {data.blurb !== undefined && (
        <section>
          <div className="section-label">Blurb</div>
          <textarea
            className="blurb-textarea"
            value={data.blurb || ''}
            readOnly={readOnly}
            onChange={readOnly ? undefined : (e) => updateField('blurb', e.target.value)}
          />
        </section>
      )}

      {!readOnly && (
        <section>
          <div className="section-label">Author&rsquo;s Notes</div>
          <textarea
            className="author-notes-textarea"
            value={book.authorNotes || ''}
            placeholder="Add notes about voice, style, perspective, audience, etc. These will guide chapter generation."
            onChange={(e) => dispatch(updateAuthorNotes({ bookId, authorNotes: e.target.value }))}
          />
        </section>
      )}

      {data.themes && data.themes.length > 0 && (
        <section>
          <div className="section-label">Themes</div>
          <div className="themes-list">
            {data.themes.map((theme, i) => (
              <span key={i} className="theme-tag">
                {theme}
                {!readOnly && <button onClick={() => removeTheme(i)}>&times;</button>}
              </span>
            ))}
            {!readOnly && (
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
            )}
          </div>
        </section>
      )}

      {data.characters && data.characters.length > 0 && (
        <section>
          <div className="section-label">Characters</div>
          {data.characters.map((char, i) => (
            <div key={i} className="character-card">
              <div className="char-row">
                <input
                  className="char-name"
                  value={char.name || ''}
                  placeholder="Name"
                  readOnly={readOnly}
                  onChange={readOnly ? undefined : (e) => updateCharacter(i, 'name', e.target.value)}
                />
                {!readOnly && <button className="remove-btn" onClick={() => removeCharacter(i)}>&times;</button>}
              </div>
              {char.description !== undefined && (
                <div className="char-desc">
                  <textarea
                    value={char.description || ''}
                    placeholder="Description"
                    readOnly={readOnly}
                    onChange={readOnly ? undefined : (e) => updateCharacter(i, 'description', e.target.value)}
                    rows={3}
                  />
                </div>
              )}
            </div>
          ))}
          {!readOnly && <button className="add-btn" onClick={addCharacter}>+ Add Character</button>}
        </section>
      )}
    </>
  )

  const renderChapterSummaries = (summaries, readOnly) => (
    <section>
      <div className="section-label-row">
        <div className="section-label">Chapters</div>
        {!readOnly && !isGeneratingSummaries && synopsis && (
          <button className="btn-secondary" style={{ fontSize: '0.78rem', padding: '0.2rem 0.6rem' }} onClick={handleGenerateSummaries}>
            {summaries && summaries.length > 0 ? 'Regenerate' : 'Generate'}
          </button>
        )}
      </div>
      {isGeneratingSummaries && (
        <div className="generating-label" style={{ marginBottom: '0.5rem' }}>
          <span className="spinner">&#9696;</span>
          Generating chapter summaries...
        </div>
      )}
      {summaries && summaries.length > 0 && summaries.map((ch, i) => (
        <div key={i} className="chapter-summary-card">
          <div className="chap-row">
            <span className="chap-num">{i + 1}.</span>
            <input
              value={ch.title || ''}
              placeholder="Chapter title"
              readOnly={readOnly}
              onChange={readOnly ? undefined : (e) => updateChapterSummary(i, 'title', e.target.value)}
            />
            {!readOnly && <button className="remove-btn" onClick={() => removeChapterSummary(i)}>&times;</button>}
          </div>
          {ch.blurb !== undefined && (
            <div className="chap-blurb">
              <textarea
                value={ch.blurb || ''}
                placeholder="Chapter summary"
                readOnly={readOnly}
                onChange={readOnly ? undefined : (e) => updateChapterSummary(i, 'blurb', e.target.value)}
                rows={3}
              />
            </div>
          )}
        </div>
      ))}
      {!readOnly && !isGeneratingSummaries && <button className="add-btn" onClick={addChapterSummary}>+ Add Chapter</button>}
    </section>
  )

  const renderError = () => (
    <div>
      <div className="synopsis-error">
        Failed to generate: {book.synopsisError || 'Unknown error'}
      </div>
      <div style={{ marginTop: '1rem' }}>
        <button className="btn-primary" onClick={handleRegenerateSettings}>Retry</button>
      </div>
    </div>
  )

  const renderIdle = () => (
    <div style={{ textAlign: 'center', padding: '2rem 0' }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
        No book settings have been generated yet.
      </p>
      <button className="btn-primary" onClick={() => dispatch(generateBookSettings(bookId, { chainChapterSummaries: true }))}>
        Generate Book Settings
      </button>
    </div>
  )

  const summariesToShow = isGeneratingSummaries ? displaySummaries : displaySettings?.chapterSummaries

  let body
  if (isGeneratingSettings) {
    body = displaySettings
      ? (
        <div className="synopsis-content">
          {renderSettingsFields(displaySettings, true)}
          {summariesToShow && summariesToShow.length > 0 && renderChapterSummaries(summariesToShow, true)}
        </div>
      )
      : (
        <div className="synopsis-generating">
          <div className="generating-label">
            <span className="spinner">&#9696;</span>
            Generating book settings...
          </div>
          Waiting for response...
        </div>
      )
  } else if (synopsisStatus === 'error') {
    body = renderError()
  } else if (displaySettings) {
    body = (
      <div className="synopsis-content">
        {renderSettingsFields(displaySettings, false)}
        {renderChapterSummaries(
          isGeneratingSummaries ? displaySummaries : displaySettings.chapterSummaries,
          isGeneratingSummaries,
        )}
      </div>
    )
  } else {
    body = renderIdle()
  }

  return (
    <Modal
      title={`${book.title} — Settings`}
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

import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import {
  selectBookById,
  setLastViewedChapter,
  updateChapterContent,
  updateSynopsis,
} from '../store/booksSlice'
import { generateChapter, stopChapterGeneration } from '../api/bookApi'
import ModelSelector from '../components/ModelSelector'
import BookSettingsModal from '../components/BookSettingsModal'
import ReviewModal from '../components/ReviewModal'

const WORDS_PER_PAGE = 250

function paginateText(text) {
  if (!text) return ['']
  const pages = []
  let pageStart = 0
  let wordCount = 0
  let inWord = false

  for (let i = 0; i < text.length; i++) {
    const isSpace = /\s/.test(text[i])
    if (!isSpace && !inWord) {
      wordCount++
      if (wordCount > WORDS_PER_PAGE) {
        pages.push(text.slice(pageStart, i))
        pageStart = i
        wordCount = 1
      }
    }
    inWord = !isSpace
  }

  if (pageStart < text.length) {
    pages.push(text.slice(pageStart))
  }
  return pages.length ? pages : ['']
}

function StatusIcon({ status }) {
  if (status === 'complete') return <span className="ch-status complete">&#10003;</span>
  if (status === 'generating') return <span className="ch-status generating spinner">&#9696;</span>
  if (status === 'error') return <span className="ch-status error">!</span>
  return <span className="ch-status">&middot;</span>
}

function GenerationTimer() {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    setElapsed(0)
    const id = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const mins = Math.floor(elapsed / 60)
  const secs = elapsed % 60
  return (
    <span className="gen-timer">
      {mins > 0 ? `${mins}m ` : ''}{secs}s
    </span>
  )
}

export default function BookPage() {
  const { bookId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const book = useSelector((state) => selectBookById(state, bookId))

  const [selectedChapter, setSelectedChapter] = useState(0)
  const [editContent, setEditContent] = useState('')
  const [sidebarWidth, setSidebarWidth] = useState(280)
  const [currentPage, setCurrentPage] = useState(0)
  const [editingBlurbIndex, setEditingBlurbIndex] = useState(null)
  const [blurbDraft, setBlurbDraft] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [showReview, setShowReview] = useState(false)
  const editorRef = useRef(null)
  const blurbRef = useRef(null)
  const dragging = useRef(false)

  useEffect(() => {
    if (book) {
      setSelectedChapter(book.lastViewedChapter ?? 0)
    }
  }, [book?.id])

  const chapter = book?.chapters?.[selectedChapter]
  const isGenerating = chapter?.status === 'generating'
  const isComplete = chapter?.status === 'complete'
  const chapterSummary = book?.synopsis?.chapterSummaries?.[selectedChapter]

  useEffect(() => {
    if (!isGenerating) {
      setEditContent(chapter?.content || '')
    }
  }, [selectedChapter, isGenerating, chapter?.status])

  useEffect(() => {
    if (isGenerating && chapter?.content) {
      const genPages = paginateText(chapter.content)
      setCurrentPage(genPages.length - 1)
      if (editorRef.current) {
        editorRef.current.scrollTop = editorRef.current.scrollHeight
      }
    }
  }, [chapter?.content, isGenerating])

  useEffect(() => {
    if (editingBlurbIndex !== null && blurbRef.current) {
      blurbRef.current.focus()
    }
  }, [editingBlurbIndex])

  useEffect(() => {
    const onMouseMove = (e) => {
      if (!dragging.current) return
      const newWidth = Math.min(Math.max(e.clientX, 180), 500)
      setSidebarWidth(newWidth)
    }
    const onMouseUp = () => {
      if (dragging.current) {
        dragging.current = false
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  const startResize = () => {
    dragging.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  if (!book) {
    return (
      <div className="book-page">
        <div className="book-topbar">
          <button className="back-btn" onClick={() => navigate('/')}>
            &larr; Dashboard
          </button>
        </div>
        <div className="no-synopsis-message">Book not found.</div>
      </div>
    )
  }

  const handleSelectChapter = (index) => {
    if (isComplete && editContent !== (chapter?.content || '')) {
      dispatch(updateChapterContent({
        bookId,
        chapterIndex: selectedChapter,
        content: editContent,
      }))
    }
    setSelectedChapter(index)
    setCurrentPage(0)
    setEditingBlurbIndex(null)
    dispatch(setLastViewedChapter({ bookId, chapterIndex: index }))
  }

  const handleBlur = () => {
    if (!isGenerating && editContent !== (chapter?.content || '')) {
      dispatch(updateChapterContent({
        bookId,
        chapterIndex: selectedChapter,
        content: editContent,
      }))
    }
  }

  const handleGenerate = () => {
    dispatch(generateChapter(bookId, selectedChapter))
  }

  const handleStop = () => {
    stopChapterGeneration(bookId, selectedChapter)
  }

  const startEditingBlurb = (e, index) => {
    e.stopPropagation()
    const blurb = book.synopsis.chapterSummaries[index].blurb
    setBlurbDraft(blurb)
    setEditingBlurbIndex(index)
  }

  const saveBlurb = useCallback(() => {
    if (editingBlurbIndex === null) return
    const oldBlurb = book.synopsis.chapterSummaries[editingBlurbIndex].blurb
    if (blurbDraft.trim() !== oldBlurb) {
      const updatedSummaries = book.synopsis.chapterSummaries.map((ch, i) =>
        i === editingBlurbIndex ? { ...ch, blurb: blurbDraft.trim() } : ch
      )
      dispatch(updateSynopsis({
        bookId,
        synopsis: { ...book.synopsis, chapterSummaries: updatedSummaries },
      }))
      dispatch(generateChapter(bookId, editingBlurbIndex))
    }
    setEditingBlurbIndex(null)
  }, [editingBlurbIndex, blurbDraft, book?.synopsis, bookId, dispatch])

  const cancelBlurbEdit = () => {
    setEditingBlurbIndex(null)
  }

  const renderContent = () => {
    if (!book.synopsis) {
      return (
        <div className="no-synopsis-message">
          Generate a synopsis first to start writing chapters.
        </div>
      )
    }

    if (isGenerating) {
      const genPages = paginateText(chapter.content)
      const safePage = Math.min(currentPage, genPages.length - 1)
      const totalWords = chapter.content.trim().split(/\s+/).filter(Boolean).length
      return (
        <>
          <textarea
            ref={editorRef}
            className="chapter-editor readonly"
            value={genPages[safePage] || ''}
            readOnly
          />
          <div className="page-nav">
            <button className="page-arrow" disabled={safePage === 0} onClick={() => setCurrentPage(safePage - 1)}>&larr;</button>
            <span className="page-info">Page {safePage + 1} of {genPages.length}</span>
            <input
              type="range"
              className="page-slider"
              min={0}
              max={genPages.length - 1}
              value={safePage}
              onChange={(e) => setCurrentPage(Number(e.target.value))}
            />
            <span className="page-info">{totalWords} words</span>
            <button className="page-arrow" disabled={safePage >= genPages.length - 1} onClick={() => setCurrentPage(safePage + 1)}>&rarr;</button>
          </div>
        </>
      )
    }

    if (chapter?.content) {
      const pages = paginateText(editContent)
      const safePage = Math.min(currentPage, pages.length - 1)
      const totalWords = editContent.trim().split(/\s+/).filter(Boolean).length

      const handlePageEdit = (newPageText) => {
        const newPages = [...pages]
        newPages[safePage] = newPageText
        setEditContent(newPages.join(''))
      }

      return (
        <>
          <textarea
            ref={editorRef}
            className="chapter-editor"
            value={pages[safePage] || ''}
            onChange={(e) => handlePageEdit(e.target.value)}
            onBlur={handleBlur}
          />
          <div className="page-nav">
            <button className="page-arrow" disabled={safePage === 0} onClick={() => setCurrentPage(safePage - 1)}>&larr;</button>
            <span className="page-info">Page {safePage + 1} of {pages.length}</span>
            <input
              type="range"
              className="page-slider"
              min={0}
              max={pages.length - 1}
              value={safePage}
              onChange={(e) => setCurrentPage(Number(e.target.value))}
            />
            <span className="page-info">{totalWords} words</span>
            <button className="page-arrow" disabled={safePage >= pages.length - 1} onClick={() => setCurrentPage(safePage + 1)}>&rarr;</button>
          </div>
        </>
      )
    }

    return (
      <div className="chapter-placeholder">
        <p>
          <strong>Chapter {selectedChapter + 1}: {chapterSummary?.title}</strong>
        </p>
        <p>{chapterSummary?.blurb}</p>
        <button className="btn-primary" onClick={handleGenerate}>
          Generate Chapter
        </button>
      </div>
    )
  }

  return (
    <div className="book-page">
      <div className="book-topbar">
        <button className="back-btn" onClick={() => navigate('/')}>
          &larr; Dashboard
        </button>
        <h2>{book.title}</h2>
        <button className="btn-secondary" onClick={() => setShowSettings(true)}>Book Settings</button>
        <button className="btn-secondary" onClick={() => setShowReview(true)}>Review</button>
        <ModelSelector />
      </div>

      {showSettings && (
        <BookSettingsModal bookId={bookId} onClose={() => setShowSettings(false)} />
      )}

      {showReview && (
        <ReviewModal bookId={bookId} onClose={() => setShowReview(false)} />
      )}

      <div className="book-layout">
        {book.synopsis ? (
          <>
            <aside className="chapter-sidebar" style={{ width: sidebarWidth }}>
              <div className="sidebar-header">Chapters</div>
              {book.synopsis.chapterSummaries.map((ch, i) => (
                <div
                  key={i}
                  className={`chapter-item ${i === selectedChapter ? 'active' : ''}`}
                  onClick={() => handleSelectChapter(i)}
                >
                  <div className="ch-row">
                    <span className="ch-number">{i + 1}</span>
                    <span className="ch-title">{ch.title}</span>
                    <StatusIcon status={book.chapters?.[i]?.status} />
                  </div>
                  {i === selectedChapter && (
                    editingBlurbIndex === i ? (
                      <div className="ch-blurb-edit" onClick={(e) => e.stopPropagation()}>
                        <textarea
                          ref={blurbRef}
                          className="ch-blurb-textarea"
                          value={blurbDraft}
                          onChange={(e) => setBlurbDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveBlurb() }
                            if (e.key === 'Escape') cancelBlurbEdit()
                          }}
                        />
                        <div className="ch-blurb-actions">
                          <button className="btn-primary" onClick={saveBlurb}>Save &amp; Regenerate</button>
                          <button className="btn-secondary" onClick={cancelBlurbEdit}>Cancel</button>
                        </div>
                      </div>
                    ) : ch.blurb ? (
                      <div
                        className="ch-blurb"
                        onClick={(e) => startEditingBlurb(e, i)}
                        title="Click to edit synopsis and regenerate chapter"
                      >
                        {ch.blurb}
                      </div>
                    ) : null
                  )}
                </div>
              ))}
            </aside>
            <div className="sidebar-resize-handle" onMouseDown={startResize} />
          </>
        ) : null}

        <main className="chapter-main">
          {chapterSummary && (
            <div className="chapter-header">
              <h3>Chapter {selectedChapter + 1}: {chapterSummary.title}</h3>
              <div className="chapter-header-actions">
                {isGenerating && (
                  <>
                    <GenerationTimer />
                    <button className="btn-danger" onClick={handleStop}>
                      Stop
                    </button>
                  </>
                )}
                {isComplete && (
                  <button className="btn-secondary" onClick={handleGenerate}>
                    Regenerate
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="chapter-body">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  )
}

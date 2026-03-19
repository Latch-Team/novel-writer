import { useState, useEffect, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { selectBookById, updateReviewPrompt } from '../store/booksSlice'
import { selectModel } from '../store/settingsSlice'
import { streamReview, stopReview } from '../api/reviewApi'
import Modal from './Modal'

const DEFAULT_PROMPT = 'You are an editor. Please review this manuscript so far. Lead with a score out of 10. Do not provide any follow-up actions or clarifying questions, just give your feedback.'

function Timer() {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    setElapsed(0)
    const id = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const mins = Math.floor(elapsed / 60)
  const secs = elapsed % 60
  return <span className="gen-timer">{mins > 0 ? `${mins}m ` : ''}{secs}s</span>
}

export default function ReviewModal({ bookId, onClose }) {
  const dispatch = useDispatch()
  const book = useSelector((state) => selectBookById(state, bookId))
  const model = useSelector(selectModel)
  const prompt = book?.reviewPrompt || DEFAULT_PROMPT
  const setPrompt = (value) => dispatch(updateReviewPrompt({ bookId, reviewPrompt: value }))
  const [reviewText, setReviewText] = useState('')
  const [status, setStatus] = useState('idle') // idle | generating | done | error
  const [error, setError] = useState(null)
  const outputRef = useRef(null)
  const controllerRef = useRef(null)

  useEffect(() => {
    return () => stopReview()
  }, [])

  useEffect(() => {
    if (status === 'generating' && outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [reviewText, status])

  if (!book) return null

  const completedChapters = Object.fromEntries(
    Object.entries(book.chapters || {}).filter(([, ch]) => ch.status === 'complete' && ch.content)
  )
  const hasChapters = Object.keys(completedChapters).length > 0

  const handleGenerate = () => {
    setReviewText('')
    setError(null)
    setStatus('generating')

    let accumulated = ''
    controllerRef.current = streamReview({
      prompt,
      synopsis: book.synopsis,
      chapters: completedChapters,
      model,
      onChunk(chunk) {
        accumulated += chunk
        setReviewText(accumulated)
      },
      onDone() {
        setStatus('done')
      },
      onError(err) {
        setError(err)
        setStatus('error')
      },
    })
  }

  const handleStop = () => {
    stopReview()
    setStatus('done')
  }

  return (
    <Modal title="Manuscript Review" size="large" onClose={onClose}>
      <div className="review-content">
        <section className="review-prompt-section">
          <div className="section-label">Editor Prompt</div>
          <textarea
            className="review-prompt-textarea"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={status === 'generating'}
          />
          <div className="review-actions">
            {status === 'generating' ? (
              <>
                <Timer />
                <button className="btn-danger" onClick={handleStop}>Stop</button>
              </>
            ) : (
              <button
                className="btn-primary"
                onClick={handleGenerate}
                disabled={!hasChapters}
              >
                {reviewText ? 'Regenerate Review' : 'Generate Review'}
              </button>
            )}
            {!hasChapters && (
              <span className="review-hint">Generate at least one chapter first.</span>
            )}
          </div>
        </section>

        {(reviewText || status === 'generating') && (
          <section className="review-output-section">
            <div className="section-label">
              Review
              {status === 'generating' && (
                <span className="generating-inline">
                  <span className="spinner">&#9696;</span> Generating...
                </span>
              )}
            </div>
            <div className="review-output" ref={outputRef}>
              {reviewText || 'Waiting for response...'}
            </div>
          </section>
        )}

        {error && (
          <div className="synopsis-error" style={{ marginTop: '1rem' }}>
            {error}
          </div>
        )}
      </div>
    </Modal>
  )
}

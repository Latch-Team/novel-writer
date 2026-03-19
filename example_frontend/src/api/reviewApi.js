let activeController = null

export function streamReview({ prompt, synopsis, chapters, model, onChunk, onDone, onError }) {
  if (activeController) activeController.abort()

  const controller = new AbortController()
  activeController = controller

  const run = async () => {
    try {
      const response = await fetch('/api/v1/review/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, synopsis, chapters, model }),
        signal: controller.signal,
      })

      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const text = decoder.decode(value)
          for (const line of text.split('\n')) {
            if (!line.startsWith('data: ')) continue
            try {
              const data = JSON.parse(line.slice(6))
              if (data.chunk) onChunk(data.chunk)
              if (data.done) onDone()
              if (data.error) onError(data.error)
            } catch {
              // ignore malformed SSE frames
            }
          }
        }
      } finally {
        reader.releaseLock()
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        onError(error.message)
      }
    } finally {
      if (activeController === controller) activeController = null
    }
  }

  run()
  return controller
}

export function stopReview() {
  if (activeController) {
    activeController.abort()
    activeController = null
  }
}

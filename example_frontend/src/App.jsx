import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectHydrated } from './store/booksSlice'
import Dashboard from './pages/Dashboard'
import BookPage from './pages/BookPage'
import './App.css'

function App() {
  const hydrated = useSelector(selectHydrated)

  if (!hydrated) {
    return <div className="loading-screen">Loading...</div>
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/book/:bookId" element={<BookPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App

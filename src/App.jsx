import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'

// Layout
import Layout from './components/Layout'

// Pages
import Dashboard from './pages/Dashboard'
import AuthPage from './pages/AuthPage'
import AddWords from './pages/AddWords'
import WordList from './pages/WordList'
import WriteMode from './pages/training/WriteMode'
import SpacedMode from './pages/training/SpacedMode'
import QuizMode from './pages/training/QuizMode'
import Profile from './pages/Profile'
import TestConnection from './pages/TestConnection'

// Protected route wrapper
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuthStore()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-900">
        <div className="animate-pulse text-dark-400">Laster...</div>
      </div>
    )
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />
  }
  
  return children
}

function App() {
  const { initialize, loading } = useAuthStore()

  useEffect(() => {
    initialize()
  }, [initialize])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-900">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-accent-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-dark-400">Laster Gloseprøve...</p>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      {/* Auth page - public */}
      <Route path="/auth" element={<AuthPage />} />
      
      {/* Protected routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="add" element={<AddWords />} />
        <Route path="words" element={<WordList />} />
        <Route path="profile" element={<Profile />} />
        
        {/* Training modes */}
        <Route path="train/write" element={<WriteMode />} />
        <Route path="train/spaced" element={<SpacedMode />} />
        <Route path="train/quiz" element={<QuizMode />} />
        
        {/* Debug */}
        <Route path="test" element={<TestConnection />} />
      </Route>
      
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App

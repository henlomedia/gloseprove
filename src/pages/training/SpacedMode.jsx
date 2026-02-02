import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../../store/authStore'
import { useWordStore, checkAnswer } from '../../store/wordStore'
import {
  X,
  Check,
  ArrowRight,
  RotateCcw,
  Home,
  Zap,
  Brain,
  Calendar,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { nb } from 'date-fns/locale'

// Result feedback component
const ResultFeedback = ({ result, correctAnswer, userAnswer, nextReview }) => {
  const config = {
    correct: {
      bg: 'bg-green-500/10',
      border: 'border-green-500/30',
      icon: Check,
      color: 'text-green-400',
      title: 'Riktig!',
    },
    almost: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      icon: ArrowRight,
      color: 'text-amber-400',
      title: 'Nesten!',
    },
    incorrect: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/30',
      icon: X,
      color: 'text-red-400',
      title: 'Feil',
    },
  }

  const c = config[result]
  const Icon = c.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${c.bg} ${c.border} border rounded-2xl p-6 text-center`}
    >
      <div className={`inline-flex p-3 rounded-full ${c.bg} ${c.color} mb-3`}>
        <Icon size={32} />
      </div>
      <h3 className={`text-xl font-bold ${c.color} mb-2`}>{c.title}</h3>
      
      {result !== 'correct' && (
        <div className="mb-4">
          <p className="text-dark-400">Riktig svar:</p>
          <p className="text-2xl font-bold text-dark-100">{correctAnswer}</p>
          {userAnswer && (
            <p className="text-dark-500 text-sm mt-1">Du skrev: {userAnswer}</p>
          )}
        </div>
      )}

      {/* Next review info */}
      <div className="flex items-center justify-center gap-2 text-dark-400 text-sm mt-4 pt-4 border-t border-dark-700">
        <Calendar size={16} />
        <span>Neste repetisjon: {nextReview}</span>
      </div>
    </motion.div>
  )
}

// Empty state - no words due
const NoWordsDue = ({ onHome }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="max-w-md mx-auto text-center"
  >
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', delay: 0.2 }}
      className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
    >
      <Brain size={48} className="text-emerald-400" />
    </motion.div>
    
    <h2 className="text-2xl font-bold text-dark-100 mb-2">
      Ingen ord å repetere!
    </h2>
    <p className="text-dark-400 mb-8">
      Alle ordene dine er oppdatert. Kom tilbake senere eller legg til flere ord.
    </p>

    <button onClick={onHome} className="btn-primary">
      <Home size={20} className="mr-2" />
      Tilbake til dashboard
    </button>
  </motion.div>
)

// Session complete
const SessionComplete = ({ results, xpEarned, onRestart, onHome }) => {
  const correct = results.filter(r => r.result === 'correct').length
  const almost = results.filter(r => r.result === 'almost').length
  const incorrect = results.filter(r => r.result === 'incorrect').length
  const total = results.length

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-md mx-auto text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', delay: 0.2 }}
        className="text-6xl mb-6"
      >
        🧠
      </motion.div>
      
      <h2 className="text-2xl font-bold text-dark-100 mb-2">
        Smart repetisjon fullført!
      </h2>
      <p className="text-dark-400 mb-8">
        Du repeterte {total} ord
      </p>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="card py-4">
          <div className="text-2xl font-bold text-green-400">{correct}</div>
          <div className="text-sm text-dark-500">Riktig</div>
        </div>
        <div className="card py-4">
          <div className="text-2xl font-bold text-amber-400">{almost}</div>
          <div className="text-sm text-dark-500">Nesten</div>
        </div>
        <div className="card py-4">
          <div className="text-2xl font-bold text-red-400">{incorrect}</div>
          <div className="text-sm text-dark-500">Feil</div>
        </div>
      </div>

      {/* XP earned */}
      <div className="card bg-accent-primary/10 border-accent-primary/20 mb-8">
        <div className="flex items-center justify-center gap-2">
          <Zap className="text-accent-primary" size={24} />
          <span className="text-xl font-bold text-accent-primary">
            +{xpEarned} XP
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button onClick={onHome} className="btn-secondary flex-1">
          <Home size={20} className="mr-2" />
          Hjem
        </button>
        <button onClick={onRestart} className="btn-primary flex-1">
          <RotateCcw size={20} className="mr-2" />
          Fortsett
        </button>
      </div>
    </motion.div>
  )
}

export default function SpacedMode() {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const { user } = useAuthStore()
  const { words, fetchWords, getWordsForReview, updateWordProgress } = useWordStore()
  const { addXP } = useAuthStore()
  
  // Session state
  const [dueWords, setDueWords] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [showResult, setShowResult] = useState(false)
  const [lastResult, setLastResult] = useState(null)
  const [results, setResults] = useState([])
  const [sessionComplete, setSessionComplete] = useState(false)
  const [loading, setLoading] = useState(true)

  // Initialize
  useEffect(() => {
    if (user && words.length === 0) {
      fetchWords(user.id).then(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [user, words.length, fetchWords])

  useEffect(() => {
    if (!loading && words.length > 0) {
      const due = getWordsForReview(15)
      setDueWords(due)
    }
  }, [loading, words, getWordsForReview])

  // Focus input
  useEffect(() => {
    if (!showResult && inputRef.current) {
      inputRef.current.focus()
    }
  }, [showResult, currentIndex])

  const currentWord = dueWords[currentIndex]

  // Handle answer submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!currentWord || showResult) return

    const { result, quality } = checkAnswer(userAnswer, currentWord.word)
    
    // Update word and get new interval
    await updateWordProgress(currentWord.id, quality)
    
    // Get updated word for next review info
    const updatedWord = words.find(w => w.id === currentWord.id)
    const nextReviewDate = updatedWord?.next_review_at 
      ? formatDistanceToNow(new Date(updatedWord.next_review_at), { addSuffix: true, locale: nb })
      : 'snart'

    setLastResult({ 
      result, 
      correctAnswer: currentWord.word, 
      userAnswer,
      nextReview: nextReviewDate
    })
    setResults(prev => [...prev, { result, word: currentWord }])
    setShowResult(true)
  }

  // Move to next word
  const handleNext = () => {
    if (currentIndex >= dueWords.length - 1) {
      const correct = results.filter(r => r.result === 'correct').length
      const almost = results.filter(r => r.result === 'almost').length
      const xp = correct * 10 + almost * 5
      addXP(xp)
      setSessionComplete(true)
    } else {
      setCurrentIndex(prev => prev + 1)
      setUserAnswer('')
      setShowResult(false)
      setLastResult(null)
    }
  }

  // Restart/continue
  const handleRestart = () => {
    const newDue = getWordsForReview(15)
    if (newDue.length === 0) {
      navigate('/')
      return
    }
    setDueWords(newDue)
    setCurrentIndex(0)
    setUserAnswer('')
    setShowResult(false)
    setLastResult(null)
    setResults([])
    setSessionComplete(false)
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-dark-400">Forbereder smart repetisjon...</p>
        </div>
      </div>
    )
  }

  // No words due
  if (!loading && dueWords.length === 0 && !sessionComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <NoWordsDue onHome={() => navigate('/')} />
      </div>
    )
  }

  // Session complete
  if (sessionComplete) {
    const correct = results.filter(r => r.result === 'correct').length
    const almost = results.filter(r => r.result === 'almost').length
    const xpEarned = correct * 10 + almost * 5
    
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <SessionComplete
          results={results}
          xpEarned={xpEarned}
          onRestart={handleRestart}
          onHome={() => navigate('/')}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-dark-800">
        <button
          onClick={() => navigate('/')}
          className="p-2 text-dark-400 hover:text-dark-200 rounded-lg hover:bg-dark-800"
        >
          <X size={24} />
        </button>
        <div className="flex items-center gap-2 text-dark-400">
          <Brain size={20} className="text-emerald-400" />
          <span>{currentIndex + 1} / {dueWords.length}</span>
        </div>
        <div className="w-10" />
      </header>

      {/* Progress bar */}
      <div className="h-1 bg-dark-800">
        <motion.div
          className="h-full bg-gradient-to-r from-emerald-500 to-teal-500"
          initial={{ width: 0 }}
          animate={{ width: `${((currentIndex + (showResult ? 1 : 0)) / dueWords.length) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Main content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-lg">
          <AnimatePresence mode="wait">
            {!showResult ? (
              <motion.div
                key="question"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center"
              >
                <p className="text-dark-500 mb-2">Hva betyr</p>
                <h2 className="text-3xl lg:text-4xl font-bold text-dark-100 mb-8">
                  {currentWord?.translation}
                </h2>

                <form onSubmit={handleSubmit}>
                  <input
                    ref={inputRef}
                    type="text"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    className="input-large mb-4"
                    placeholder="Skriv svaret..."
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck="false"
                  />
                  <button
                    type="submit"
                    disabled={!userAnswer.trim()}
                    className="btn-primary w-full"
                  >
                    Sjekk
                  </button>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <ResultFeedback {...lastResult} />
                <button
                  onClick={handleNext}
                  className="btn-primary w-full mt-6"
                  autoFocus
                >
                  {currentIndex >= dueWords.length - 1 ? 'Fullfør' : 'Neste'}
                  <ArrowRight size={20} className="ml-2" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}

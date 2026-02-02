import { useState, useEffect, useRef, useCallback } from 'react'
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
  Trophy,
  Clock,
  AlertTriangle,
} from 'lucide-react'

// Grade display component
const GradeDisplay = ({ grade }) => {
  const gradeConfig = {
    6: { color: 'text-green-400', bg: 'bg-green-500/20', label: 'Fremragende' },
    5: { color: 'text-emerald-400', bg: 'bg-emerald-500/20', label: 'Meget godt' },
    4: { color: 'text-blue-400', bg: 'bg-blue-500/20', label: 'Godt' },
    3: { color: 'text-amber-400', bg: 'bg-amber-500/20', label: 'Nokså godt' },
    2: { color: 'text-orange-400', bg: 'bg-orange-500/20', label: 'Svakt' },
    1: { color: 'text-red-400', bg: 'bg-red-500/20', label: 'Meget svakt' },
  }

  const config = gradeConfig[grade]

  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', delay: 0.2 }}
      className={`inline-flex items-center justify-center w-32 h-32 rounded-full ${config.bg} mb-4`}
    >
      <div className="text-center">
        <div className={`text-5xl font-bold ${config.color}`}>{grade}</div>
        <div className={`text-sm ${config.color}`}>{config.label}</div>
      </div>
    </motion.div>
  )
}

// Results breakdown
const ResultsBreakdown = ({ results }) => {
  const correct = results.filter(r => r.result === 'correct')
  const almost = results.filter(r => r.result === 'almost')
  const incorrect = results.filter(r => r.result === 'incorrect')

  return (
    <div className="space-y-4 text-left">
      {correct.length > 0 && (
        <div>
          <h4 className="text-green-400 font-medium mb-2 flex items-center gap-2">
            <Check size={16} /> Riktig ({correct.length})
          </h4>
          <div className="flex flex-wrap gap-2">
            {correct.map((r, i) => (
              <span key={i} className="px-3 py-1 bg-green-500/10 text-green-300 rounded-full text-sm">
                {r.word.word}
              </span>
            ))}
          </div>
        </div>
      )}

      {almost.length > 0 && (
        <div>
          <h4 className="text-amber-400 font-medium mb-2 flex items-center gap-2">
            <AlertTriangle size={16} /> Nesten ({almost.length})
          </h4>
          <div className="flex flex-wrap gap-2">
            {almost.map((r, i) => (
              <span key={i} className="px-3 py-1 bg-amber-500/10 text-amber-300 rounded-full text-sm">
                {r.word.word}
              </span>
            ))}
          </div>
        </div>
      )}

      {incorrect.length > 0 && (
        <div>
          <h4 className="text-red-400 font-medium mb-2 flex items-center gap-2">
            <X size={16} /> Feil ({incorrect.length})
          </h4>
          <div className="flex flex-wrap gap-2">
            {incorrect.map((r, i) => (
              <span key={i} className="px-3 py-1 bg-red-500/10 text-red-300 rounded-full text-sm">
                {r.word.word}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Quiz complete
const QuizComplete = ({ results, grade, xpEarned, onRestart, onHome, onPracticeWeak }) => {
  const correct = results.filter(r => r.result === 'correct').length
  const total = results.length
  const percentage = Math.round((correct / total) * 100)
  const hasWeakWords = results.some(r => r.result !== 'correct')

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-lg mx-auto text-center"
    >
      <div className="mb-4">
        <Trophy size={32} className="text-amber-400 mx-auto mb-2" />
        <h2 className="text-2xl font-bold text-dark-100">Prøve fullført!</h2>
      </div>

      <GradeDisplay grade={grade} />

      <p className="text-dark-400 mb-6">
        Du fikk {correct} av {total} riktig ({percentage}%)
      </p>

      {/* XP */}
      <div className="card bg-accent-primary/10 border-accent-primary/20 mb-6">
        <div className="flex items-center justify-center gap-2">
          <Zap className="text-accent-primary" size={24} />
          <span className="text-xl font-bold text-accent-primary">+{xpEarned} XP</span>
        </div>
      </div>

      {/* Results breakdown */}
      <div className="card mb-6">
        <ResultsBreakdown results={results} />
      </div>

      {/* Actions */}
      <div className="space-y-3">
        {hasWeakWords && (
          <button onClick={onPracticeWeak} className="btn-primary w-full">
            <RotateCcw size={20} className="mr-2" />
            Øv på svake ord
          </button>
        )}
        <div className="flex gap-3">
          <button onClick={onHome} className="btn-secondary flex-1">
            <Home size={20} className="mr-2" />
            Hjem
          </button>
          <button onClick={onRestart} className="btn-ghost flex-1 border border-dark-600">
            <Trophy size={20} className="mr-2" />
            Ny prøve
          </button>
        </div>
      </div>
    </motion.div>
  )
}

export default function QuizMode() {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const { user } = useAuthStore()
  const { words, fetchWords, updateWordProgress } = useWordStore()
  const { addXP } = useAuthStore()
  
  // Quiz config
  const TIME_LIMIT = 30 // seconds per word
  
  // State
  const [quizWords, setQuizWords] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT)
  const [results, setResults] = useState([])
  const [quizComplete, setQuizComplete] = useState(false)
  const [grade, setGrade] = useState(1)
  const [xpEarned, setXpEarned] = useState(0)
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
    if (!loading && words.length > 0 && quizWords.length === 0) {
      // Select 10-15 random words for quiz
      const shuffled = [...words].sort(() => Math.random() - 0.5)
      const selected = shuffled.slice(0, Math.min(15, words.length))
      setQuizWords(selected)
    }
  }, [loading, words, quizWords.length])

  // Timer
  useEffect(() => {
    if (quizComplete || loading || quizWords.length === 0) return

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Time's up - submit empty answer
          handleTimeUp()
          return TIME_LIMIT
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [currentIndex, quizComplete, loading, quizWords.length])

  // Focus input
  useEffect(() => {
    if (inputRef.current && !quizComplete) {
      inputRef.current.focus()
    }
  }, [currentIndex, quizComplete])

  const currentWord = quizWords[currentIndex]

  // Handle time up
  const handleTimeUp = useCallback(async () => {
    if (!currentWord) return

    const newResults = [...results, { result: 'incorrect', word: currentWord, userAnswer: '' }]
    setResults(newResults)
    
    await updateWordProgress(currentWord.id, 0)
    
    moveToNext(newResults)
  }, [currentWord, results, updateWordProgress])

  // Move to next word or complete
  const moveToNext = (newResults) => {
    if (currentIndex >= quizWords.length - 1) {
      completeQuiz(newResults)
    } else {
      setCurrentIndex(prev => prev + 1)
      setUserAnswer('')
      setTimeLeft(TIME_LIMIT)
    }
  }

  // Submit answer
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!currentWord) return

    const { result, quality } = checkAnswer(userAnswer, currentWord.word)
    
    const newResults = [...results, { result, word: currentWord, userAnswer }]
    setResults(newResults)
    
    await updateWordProgress(currentWord.id, quality)
    
    moveToNext(newResults)
  }

  // Calculate grade (Norwegian 1-6 scale)
  const calculateGrade = (correct, total) => {
    const percentage = (correct / total) * 100
    if (percentage >= 92) return 6
    if (percentage >= 77) return 5
    if (percentage >= 60) return 4
    if (percentage >= 43) return 3
    if (percentage >= 25) return 2
    return 1
  }

  // Complete quiz
  const completeQuiz = (finalResults) => {
    const correct = finalResults.filter(r => r.result === 'correct').length
    const almost = finalResults.filter(r => r.result === 'almost').length
    const total = finalResults.length
    
    const finalGrade = calculateGrade(correct, total)
    const xp = Math.round((correct * 15 + almost * 7) * 1.5) // Quiz bonus
    
    setGrade(finalGrade)
    setXpEarned(xp)
    addXP(xp)
    setQuizComplete(true)
  }

  // Restart quiz
  const handleRestart = () => {
    const shuffled = [...words].sort(() => Math.random() - 0.5)
    const selected = shuffled.slice(0, Math.min(15, words.length))
    setQuizWords(selected)
    setCurrentIndex(0)
    setUserAnswer('')
    setTimeLeft(TIME_LIMIT)
    setResults([])
    setQuizComplete(false)
  }

  // Practice weak words
  const handlePracticeWeak = () => {
    // Store weak words and navigate to write mode
    // For now, just go to write mode
    navigate('/train/write')
  }

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-dark-400">Forbereder prøve...</p>
        </div>
      </div>
    )
  }

  // No words
  if (words.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <Trophy size={48} className="text-dark-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-dark-300 mb-2">Ingen ord å teste</h2>
          <p className="text-dark-500 mb-6">Legg til ord først for å ta en prøve</p>
          <button onClick={() => navigate('/add')} className="btn-primary">
            Legg til ord
          </button>
        </div>
      </div>
    )
  }

  // Quiz complete
  if (quizComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <QuizComplete
          results={results}
          grade={grade}
          xpEarned={xpEarned}
          onRestart={handleRestart}
          onHome={() => navigate('/')}
          onPracticeWeak={handlePracticeWeak}
        />
      </div>
    )
  }

  // Timer color
  const timerColor = timeLeft <= 10 
    ? 'text-red-400' 
    : timeLeft <= 20 
      ? 'text-amber-400' 
      : 'text-dark-400'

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
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-dark-400">
            <Trophy size={20} className="text-amber-400" />
            <span>{currentIndex + 1} / {quizWords.length}</span>
          </div>
          <div className={`flex items-center gap-1 font-mono font-bold ${timerColor}`}>
            <Clock size={18} />
            <span>{timeLeft}s</span>
          </div>
        </div>
        <div className="w-10" />
      </header>

      {/* Timer progress */}
      <div className="h-1 bg-dark-800">
        <motion.div
          className={`h-full ${timeLeft <= 10 ? 'bg-red-500' : timeLeft <= 20 ? 'bg-amber-500' : 'bg-amber-400'}`}
          initial={{ width: '100%' }}
          animate={{ width: `${(timeLeft / TIME_LIMIT) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Main content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-lg text-center">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
          >
            <p className="text-dark-500 mb-2">Oversett til {currentWord?.source_language === 'en' ? 'engelsk' : currentWord?.source_language}</p>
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
                Svar
                <ArrowRight size={20} className="ml-2" />
              </button>
            </form>
          </motion.div>
        </div>
      </main>
    </div>
  )
}

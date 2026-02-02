import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../../store/authStore'
import { useWordStore, checkAnswer } from '../../store/wordStore'
import { useSessionStore } from '../../store/sessionStore'
import {
  X,
  Check,
  ArrowRight,
  RotateCcw,
  Home,
  Zap,
} from 'lucide-react'

// Result feedback component
const ResultFeedback = ({ result, correctAnswer, userAnswer }) => {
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
        <div className="space-y-2">
          <p className="text-dark-400">Riktig svar:</p>
          <p className="text-2xl font-bold text-dark-100">{correctAnswer}</p>
          {userAnswer && (
            <p className="text-dark-500 text-sm">Du skrev: {userAnswer}</p>
          )}
        </div>
      )}
    </motion.div>
  )
}

// Correction mode component - type correct answer 3 times
const CorrectionMode = ({ correctAnswer, translation, onComplete, inputRef }) => {
  const [correctionInput, setCorrectionInput] = useState('')
  const [correctionCount, setCorrectionCount] = useState(0)
  const [showSuccess, setShowSuccess] = useState(false)
  const requiredCount = 3

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }, [correctionCount])

  const handleCorrectionSubmit = (e) => {
    e.preventDefault()
    
    // Check if the input matches the correct answer (case insensitive, trimmed)
    const isCorrect = correctionInput.toLowerCase().trim() === correctAnswer.toLowerCase().trim()
    
    if (isCorrect) {
      const newCount = correctionCount + 1
      setCorrectionCount(newCount)
      setCorrectionInput('')
      
      if (newCount >= requiredCount) {
        setShowSuccess(true)
        setTimeout(() => {
          onComplete()
        }, 800)
      }
    } else {
      // Shake animation feedback - just clear input
      setCorrectionInput('')
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6"
    >
      <div className="card bg-accent-primary/10 border-accent-primary/20 mb-4">
        <p className="text-dark-400 text-center text-sm mb-1">
          {translation}
        </p>
        <p className="text-accent-primary text-center font-bold text-xl">
          {correctAnswer}
        </p>
        <p className="text-dark-500 text-center text-sm mt-2">
          Skriv ordet {requiredCount} ganger for å fortsette
        </p>
      </div>

      {/* Progress dots */}
      <div className="flex justify-center gap-3 mb-4">
        {[...Array(requiredCount)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ scale: 0.8 }}
            animate={{ 
              scale: i < correctionCount ? 1.2 : 1,
              backgroundColor: i < correctionCount ? '#22c55e' : '#374151'
            }}
            className="w-5 h-5 rounded-full"
          />
        ))}
      </div>

      {/* Counter */}
      <p className="text-center text-dark-400 mb-4">
        {correctionCount} / {requiredCount}
      </p>

      {showSuccess ? (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center py-4"
        >
          <Check size={48} className="text-green-400 mx-auto mb-2" />
          <p className="text-green-400 font-medium">Bra jobbet!</p>
        </motion.div>
      ) : (
        <form onSubmit={handleCorrectionSubmit}>
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              value={correctionInput}
              onChange={(e) => setCorrectionInput(e.target.value)}
              className="input-large mb-4 text-center"
              placeholder={`Skriv: ${correctAnswer}`}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck="false"
            />
          </div>
          <button
            type="submit"
            disabled={!correctionInput.trim()}
            className="btn-primary w-full"
          >
            Bekreft ({correctionCount + 1}/{requiredCount})
          </button>
        </form>
      )}
    </motion.div>
  )
}

// Session complete component
const SessionComplete = ({ results, onRestart, onHome, totalWords, masteredWords }) => {
  const correct = results.filter(r => r.result === 'correct').length
  const almost = results.filter(r => r.result === 'almost').length
  const incorrect = results.filter(r => r.result === 'incorrect').length
  const total = results.length
  const percentage = Math.round((correct / total) * 100)
  const masteredPercentage = totalWords > 0 ? Math.round((masteredWords / totalWords) * 100) : 0

  const remainingWords = totalWords - masteredWords
  const isReady = masteredPercentage >= 90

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
        {percentage >= 80 ? '🎉' : percentage >= 50 ? '👍' : '💪'}
      </motion.div>
      
      <h2 className="text-2xl font-bold text-dark-100 mb-2">
        Økta fullført!
      </h2>
      <p className="text-dark-400 mb-4">
        Du fikk {correct} av {total} riktig ({percentage}%)
      </p>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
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

      {/* Overall progress toward test */}
      <div className={`card mb-6 ${isReady ? 'bg-green-500/10 border-green-500/20' : 'bg-dark-800'}`}>
        <div className="text-sm text-dark-400 mb-2">Total progresjon</div>
        <div className="flex items-center justify-center gap-3 mb-2">
          <span className={`text-3xl font-bold ${isReady ? 'text-green-400' : 'text-dark-100'}`}>
            {masteredPercentage}%
          </span>
          <span className="text-dark-500">mestret</span>
        </div>
        <div className="h-2 bg-dark-700 rounded-full overflow-hidden mb-2">
          <div 
            className={`h-full rounded-full transition-all ${isReady ? 'bg-green-500' : 'bg-accent-primary'}`}
            style={{ width: `${masteredPercentage}%` }}
          />
        </div>
        <p className="text-sm text-dark-500">
          {isReady 
            ? '✓ Klar for gloseprøven!' 
            : `${remainingWords} ord gjenstår`
          }
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button onClick={onHome} className="btn-secondary flex-1">
          <Home size={20} className="mr-2" />
          Hjem
        </button>
        {remainingWords > 0 ? (
          <button onClick={onRestart} className="btn-primary flex-1">
            <RotateCcw size={20} className="mr-2" />
            Fortsett å øve
          </button>
        ) : (
          <button onClick={onHome} className="btn-success flex-1">
            <Check size={20} className="mr-2" />
            Ta prøven
          </button>
        )}
      </div>
    </motion.div>
  )
}

export default function WriteMode() {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const correctionInputRef = useRef(null)
  const { user } = useAuthStore()
  const { words, fetchWords, updateWordProgress } = useWordStore()
  const { addXP } = useAuthStore()
  
  // Session state
  const [sessionWords, setSessionWords] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [showResult, setShowResult] = useState(false)
  const [lastResult, setLastResult] = useState(null)
  const [results, setResults] = useState([])
  const [sessionComplete, setSessionComplete] = useState(false)
  
  // Correction mode state
  const [needsCorrection, setNeedsCorrection] = useState(false)
  const [correctionComplete, setCorrectionComplete] = useState(false)

  // Initialize session
  useEffect(() => {
    if (user && words.length === 0) {
      fetchWords(user.id)
    }
  }, [user, words.length, fetchWords])

  useEffect(() => {
    if (words.length > 0 && sessionWords.length === 0) {
      // Use ALL words - shuffle them for variety
      const shuffled = [...words].sort(() => Math.random() - 0.5)
      setSessionWords(shuffled)
    }
  }, [words, sessionWords.length])

  // Focus input
  useEffect(() => {
    if (!showResult && inputRef.current) {
      inputRef.current.focus()
    }
  }, [showResult, currentIndex])

  const currentWord = sessionWords[currentIndex]

  // Handle answer submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!currentWord || showResult) return

    const { result, quality } = checkAnswer(userAnswer, currentWord.word)
    
    setLastResult({ result, correctAnswer: currentWord.word, userAnswer })
    setResults(prev => [...prev, { result, word: currentWord }])
    setShowResult(true)
    
    // Always require writing the word 3 times to proceed
    setNeedsCorrection(true)
    setCorrectionComplete(false)

    // Update word progress
    await updateWordProgress(currentWord.id, quality)
  }

  // Handle correction complete
  const handleCorrectionComplete = () => {
    setCorrectionComplete(true)
    setNeedsCorrection(false)
  }

  // Move to next word
  const handleNext = () => {
    if (currentIndex >= sessionWords.length - 1) {
      // Session complete
      const correct = results.filter(r => r.result === 'correct').length
      const almost = results.filter(r => r.result === 'almost').length
      addXP(correct * 10 + almost * 5)
      setSessionComplete(true)
    } else {
      setCurrentIndex(prev => prev + 1)
      setUserAnswer('')
      setShowResult(false)
      setLastResult(null)
      setNeedsCorrection(false)
      setCorrectionComplete(false)
    }
  }

  // Restart session
  const handleRestart = () => {
    const shuffled = [...sessionWords].sort(() => Math.random() - 0.5)
    setSessionWords(shuffled)
    setCurrentIndex(0)
    setUserAnswer('')
    setShowResult(false)
    setLastResult(null)
    setResults([])
    setSessionComplete(false)
    setNeedsCorrection(false)
    setCorrectionComplete(false)
  }

  // Loading state
  if (!currentWord && !sessionComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-dark-400">Forbereder trening...</p>
        </div>
      </div>
    )
  }

  // Session complete
  if (sessionComplete) {
    const masteredCount = words.filter(w => w.status === 'mastered').length
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <SessionComplete
          results={results}
          onRestart={handleRestart}
          onHome={() => navigate('/')}
          totalWords={words.length}
          masteredWords={masteredCount}
        />
      </div>
    )
  }

  // Check if user can proceed to next word (must always complete 3x writing)
  const canProceed = correctionComplete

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
        <div className="text-dark-400">
          {currentIndex + 1} / {sessionWords.length}
        </div>
        <div className="w-10" /> {/* Spacer */}
      </header>

      {/* Progress bar */}
      <div className="h-1 bg-dark-800">
        <motion.div
          className="h-full bg-gradient-primary"
          initial={{ width: 0 }}
          animate={{ width: `${((currentIndex + (showResult ? 1 : 0)) / sessionWords.length) * 100}%` }}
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
                {/* Translation (what to translate) */}
                <p className="text-dark-500 mb-2">Skriv på {currentWord.source_language === 'en' ? 'engelsk' : currentWord.source_language}</p>
                <h2 className="text-3xl lg:text-4xl font-bold text-dark-100 mb-8">
                  {currentWord.translation}
                </h2>

                {/* Input form */}
                <form onSubmit={handleSubmit}>
                  <input
                    ref={inputRef}
                    type="text"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    className="input-large mb-4"
                    placeholder="Skriv svaret her..."
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck="false"
                  />
                  <button
                    type="submit"
                    disabled={!userAnswer.trim()}
                    className="btn-primary w-full"
                  >
                    Sjekk svar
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
                
                {/* Correction mode - must type correct answer 3 times */}
                {needsCorrection && !correctionComplete && (
                  <CorrectionMode
                    correctAnswer={lastResult.correctAnswer}
                    translation={currentWord.translation}
                    onComplete={handleCorrectionComplete}
                    inputRef={correctionInputRef}
                  />
                )}
                
                {/* Next button - only show when correction is complete or answer was correct */}
                {canProceed && (
                  <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={handleNext}
                    className="btn-primary w-full mt-6"
                    autoFocus
                  >
                    {currentIndex >= sessionWords.length - 1 ? 'Se resultat' : 'Neste ord'}
                    <ArrowRight size={20} className="ml-2" />
                  </motion.button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}

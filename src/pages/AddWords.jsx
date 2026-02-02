import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import {
  FileText,
  Check,
  ArrowRight,
  Loader2,
  Trash2,
  Languages,
  AlertCircle,
} from 'lucide-react'

// Language options
const languages = [
  { code: 'en', name: 'Engelsk' },
  { code: 'no', name: 'Norsk' },
  { code: 'de', name: 'Tysk' },
  { code: 'fr', name: 'Fransk' },
  { code: 'es', name: 'Spansk' },
]

export default function AddWords() {
  const navigate = useNavigate()
  
  // User state
  const [userId, setUserId] = useState(null)
  const [userLoading, setUserLoading] = useState(true)
  
  // Form state
  const [step, setStep] = useState('input')
  const [rawText, setRawText] = useState('')
  const [parsedWords, setParsedWords] = useState([])
  const [sourceLanguage, setSourceLanguage] = useState('en')
  const [targetLanguage, setTargetLanguage] = useState('no')
  const [addedCount, setAddedCount] = useState(0)
  
  // Save state
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // Get user on mount
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserId(user.id)
      }
      setUserLoading(false)
    })
  }, [])

  // Parse text into words
  const parseText = () => {
    const lines = rawText.split('\n').filter(line => line.trim())
    const words = []
    
    for (const line of lines) {
      // Try different separators
      let parts = null
      for (const sep of [' – ', ' - ', ' = ', '\t', ' : ']) {
        if (line.includes(sep)) {
          parts = line.split(sep)
          break
        }
      }
      
      if (parts && parts.length >= 2) {
        const word = parts[0].trim()
        const translation = parts.slice(1).join(' ').trim()
        if (word && translation) {
          words.push({ word, translation })
        }
      }
    }
    
    setParsedWords(words)
    if (words.length > 0) {
      setStep('preview')
    } else {
      setError('Ingen ord funnet. Bruk format: ord – oversettelse')
    }
  }

  // Save words to database
  const saveWords = async () => {
    if (!userId || parsedWords.length === 0 || saving) return
    
    setSaving(true)
    setError(null)
    
    try {
      const wordsToInsert = parsedWords.map(w => ({
        user_id: userId,
        word: w.word,
        translation: w.translation,
        source_language: sourceLanguage,
        target_language: targetLanguage,
      }))
      
      const { error: insertError } = await supabase
        .from('words')
        .insert(wordsToInsert)
      
      if (insertError) {
        throw insertError
      }
      
      setAddedCount(wordsToInsert.length)
      setStep('success')
    } catch (err) {
      console.error('Save error:', err)
      setError('Kunne ikke lagre: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  // Remove word from list
  const removeWord = (index) => {
    setParsedWords(prev => prev.filter((_, i) => i !== index))
  }

  // Reset form
  const resetForm = () => {
    setRawText('')
    setParsedWords([])
    setStep('input')
    setError(null)
    setSaving(false)
  }

  // Loading state
  if (userLoading) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 className="animate-spin text-accent-primary" size={32} />
      </div>
    )
  }

  // Not logged in
  if (!userId) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center p-4">
        <div className="card text-center max-w-md">
          <AlertCircle className="mx-auto mb-4 text-red-400" size={48} />
          <h2 className="text-xl font-bold text-dark-100 mb-2">Ikke innlogget</h2>
          <p className="text-dark-400 mb-4">Du må logge inn for å legge til ord.</p>
          <button onClick={() => navigate('/login')} className="btn-primary">
            Logg inn
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark-900 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-dark-100">Legg til ord</h1>
          <p className="text-dark-400">Lim inn ordliste i format: ord – oversettelse</p>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
            {error}
          </div>
        )}

        {/* Step 1: Input */}
        {step === 'input' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {/* Language selection */}
            <div className="card mb-4">
              <div className="flex items-center gap-2 mb-3 text-dark-300">
                <Languages size={20} />
                <span className="font-medium">Språk</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-400 mb-1">Ord på</label>
                  <select
                    value={sourceLanguage}
                    onChange={(e) => setSourceLanguage(e.target.value)}
                    className="input"
                  >
                    {languages.map(l => (
                      <option key={l.code} value={l.code}>{l.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-dark-400 mb-1">Oversettelse på</label>
                  <select
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    className="input"
                  >
                    {languages.map(l => (
                      <option key={l.code} value={l.code}>{l.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Text input */}
            <div className="card mb-4">
              <div className="flex items-center gap-2 mb-3 text-dark-300">
                <FileText size={20} />
                <span className="font-medium">Ordliste</span>
              </div>
              <textarea
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value)
                  setError(null)
                }}
                placeholder="hello – hei&#10;goodbye – ha det&#10;thank you – takk"
                className="input min-h-[300px] font-mono text-sm"
              />
            </div>

            {/* Parse button */}
            <button
              onClick={parseText}
              disabled={!rawText.trim()}
              className="btn-primary w-full"
            >
              Forhåndsvis ord
              <ArrowRight size={20} className="ml-2" />
            </button>
          </motion.div>
        )}

        {/* Step 2: Preview */}
        {step === 'preview' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="card mb-4">
              <div className="flex justify-between items-center mb-4">
                <span className="text-dark-300 font-medium">
                  {parsedWords.length} ord funnet
                </span>
                <button
                  onClick={() => setStep('input')}
                  className="text-sm text-dark-400 hover:text-dark-200"
                >
                  Tilbake
                </button>
              </div>

              {/* Word list */}
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {parsedWords.map((w, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-dark-800 rounded-lg">
                    <div>
                      <span className="text-dark-100 font-medium">{w.word}</span>
                      <span className="text-dark-500 mx-2">→</span>
                      <span className="text-dark-300">{w.translation}</span>
                    </div>
                    <button
                      onClick={() => removeWord(i)}
                      className="p-1 text-dark-500 hover:text-red-400"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Save button */}
            <div className="flex gap-3">
              <button
                onClick={() => setStep('input')}
                disabled={saving}
                className="btn-secondary flex-1"
              >
                Tilbake
              </button>
              <button
                onClick={saveWords}
                disabled={saving || parsedWords.length === 0}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Lagrer...
                  </>
                ) : (
                  <>
                    <Check size={20} />
                    Lagre {parsedWords.length} ord
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Success */}
        {step === 'success' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card text-center"
          >
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="text-green-400" size={32} />
            </div>
            <h2 className="text-2xl font-bold text-dark-100 mb-2">
              {addedCount} ord lagt til!
            </h2>
            <p className="text-dark-400 mb-6">
              Ordene er klare for trening.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={resetForm} className="btn-secondary">
                Legg til flere
              </button>
              <button onClick={() => navigate('/train/write')} className="btn-primary">
                Start trening
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}

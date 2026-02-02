import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import { useWordStore } from '../store/wordStore'
import { supabase } from '../lib/supabase'
import {
  Search,
  Trash2,
  BookOpen,
  Clock,
  CheckCircle2,
  AlertCircle,
  Circle,
  X,
} from 'lucide-react'

// Status config
const statusConfig = {
  new: { label: 'Ny', icon: Circle, color: 'text-status-new', bg: 'bg-status-new/20' },
  learning: { label: 'Lærer', icon: AlertCircle, color: 'text-status-learning', bg: 'bg-status-learning/20' },
  almost_mastered: { label: 'Nesten', icon: Clock, color: 'text-status-almost', bg: 'bg-status-almost/20' },
  mastered: { label: 'Mestret', icon: CheckCircle2, color: 'text-status-mastered', bg: 'bg-status-mastered/20' },
}

// Simple word row with quick delete
const WordRow = ({ word, onDelete, selected, onSelect }) => {
  const status = statusConfig[word.status] || statusConfig.new

  return (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: -100 }}
      className="flex items-center gap-3 py-3 px-4 bg-dark-800 rounded-xl group"
    >
      <input
        type="checkbox"
        checked={selected}
        onChange={(e) => onSelect(word.id, e.target.checked)}
        className="w-5 h-5 rounded bg-dark-700 border-dark-600 text-accent-primary focus:ring-accent-primary"
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-dark-100">{word.word}</span>
          <span className="text-dark-500">→</span>
          <span className="text-dark-300">{word.translation}</span>
        </div>
      </div>
      <span className={`px-2 py-0.5 rounded-full text-xs ${status.bg} ${status.color}`}>
        {status.label}
      </span>
      <button
        onClick={() => onDelete(word.id)}
        className="p-2 text-dark-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
      >
        <X size={18} />
      </button>
    </motion.div>
  )
}

export default function WordList() {
  const { user } = useAuthStore()
  const { words, fetchWords, deleteWord, loading } = useWordStore()
  
  // Filters & selection
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (user) {
      fetchWords(user.id)
    }
  }, [user, fetchWords])

  // Filter words
  const filteredWords = words.filter(word => {
    const matchesSearch = searchQuery === '' ||
      word.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
      word.translation.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || word.status === statusFilter
    return matchesSearch && matchesStatus
  })

  // Handle single delete (no confirm)
  const handleDelete = async (wordId) => {
    await deleteWord(wordId)
    setSelectedIds(prev => {
      const newSet = new Set(prev)
      newSet.delete(wordId)
      return newSet
    })
  }

  // Handle selection
  const handleSelect = (wordId, checked) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev)
      if (checked) {
        newSet.add(wordId)
      } else {
        newSet.delete(wordId)
      }
      return newSet
    })
  }

  // Select all visible
  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedIds(new Set(filteredWords.map(w => w.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  // Delete selected
  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return
    
    const confirmed = confirm(`Slette ${selectedIds.size} ord?`)
    if (!confirmed) return
    
    setDeleting(true)
    
    // Delete via Supabase directly for speed
    const { error } = await supabase
      .from('words')
      .delete()
      .in('id', Array.from(selectedIds))
    
    if (error) {
      alert('Feil ved sletting: ' + error.message)
    } else {
      // Refresh word list
      if (user) await fetchWords(user.id)
      setSelectedIds(new Set())
    }
    
    setDeleting(false)
  }

  // Delete ALL words
  const handleDeleteAll = async () => {
    if (words.length === 0) return
    
    const confirmed = confirm(`Slette ALLE ${words.length} ord? Dette kan ikke angres!`)
    if (!confirmed) return
    
    setDeleting(true)
    
    const { error } = await supabase
      .from('words')
      .delete()
      .eq('user_id', user.id)
    
    if (error) {
      alert('Feil ved sletting: ' + error.message)
    } else {
      if (user) await fetchWords(user.id)
      setSelectedIds(new Set())
    }
    
    setDeleting(false)
  }

  // Count by status
  const counts = {
    all: words.length,
    new: words.filter(w => w.status === 'new').length,
    learning: words.filter(w => w.status === 'learning').length,
    almost_mastered: words.filter(w => w.status === 'almost_mastered').length,
    mastered: words.filter(w => w.status === 'mastered').length,
  }

  const allSelected = filteredWords.length > 0 && selectedIds.size === filteredWords.length

  return (
    <div className="max-w-3xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-dark-100">Mine ord</h1>
            <p className="text-dark-400">{words.length} ord totalt</p>
          </div>
          {words.length > 0 && (
            <button
              onClick={handleDeleteAll}
              disabled={deleting}
              className="btn text-red-400 hover:bg-red-500/10 border border-red-500/30"
            >
              <Trash2 size={18} className="mr-2" />
              Slett alle
            </button>
          )}
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-500" size={20} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Søk etter ord..."
              className="input pl-12"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input sm:w-48"
          >
            <option value="all">Alle ({counts.all})</option>
            <option value="new">Nye ({counts.new})</option>
            <option value="learning">Lærer ({counts.learning})</option>
            <option value="almost_mastered">Nesten mestret ({counts.almost_mastered})</option>
            <option value="mastered">Mestret ({counts.mastered})</option>
          </select>
        </div>

        {/* Bulk actions bar */}
        {filteredWords.length > 0 && (
          <div className="flex items-center gap-4 mb-4 p-3 bg-dark-800 rounded-xl">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={(e) => handleSelectAll(e.target.checked)}
                className="w-5 h-5 rounded bg-dark-700 border-dark-600 text-accent-primary focus:ring-accent-primary"
              />
              <span className="text-sm text-dark-400">Velg alle</span>
            </label>
            {selectedIds.size > 0 && (
              <>
                <span className="text-sm text-dark-500">
                  {selectedIds.size} valgt
                </span>
                <button
                  onClick={handleDeleteSelected}
                  disabled={deleting}
                  className="ml-auto px-4 py-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors text-sm flex items-center gap-2"
                >
                  {deleting ? (
                    <span className="animate-spin">⏳</span>
                  ) : (
                    <Trash2 size={16} />
                  )}
                  Slett valgte
                </button>
              </>
            )}
          </div>
        )}

        {/* Word list */}
        {loading ? (
          <div className="text-center py-12 text-dark-400">
            Laster...
          </div>
        ) : filteredWords.length > 0 ? (
          <div className="space-y-2">
            <AnimatePresence>
              {filteredWords.map(word => (
                <WordRow
                  key={word.id}
                  word={word}
                  onDelete={handleDelete}
                  selected={selectedIds.has(word.id)}
                  onSelect={handleSelect}
                />
              ))}
            </AnimatePresence>
          </div>
        ) : words.length === 0 ? (
          <div className="card text-center py-12">
            <BookOpen size={48} className="text-dark-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-dark-300 mb-2">
              Ingen ord ennå
            </h3>
            <p className="text-dark-500">
              Legg til ord for å komme i gang
            </p>
          </div>
        ) : (
          <div className="card text-center py-12">
            <Search size={48} className="text-dark-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-dark-300 mb-2">
              Ingen treff
            </h3>
            <p className="text-dark-500">
              Prøv et annet søkeord eller filter
            </p>
          </div>
        )}
      </motion.div>
    </div>
  )
}

import { create } from 'zustand'
import { supabase } from '../lib/supabase'

// SM-2 Spaced Repetition Algorithm
const calculateNextReview = (word, quality) => {
  // quality: 0-5 (0-2 = incorrect, 3 = almost, 4-5 = correct)
  let { ease_factor, interval_days, repetitions } = word
  
  if (quality < 3) {
    // Incorrect - reset
    repetitions = 0
    interval_days = 0
  } else {
    // Correct or almost
    if (repetitions === 0) {
      interval_days = 1
    } else if (repetitions === 1) {
      interval_days = 3
    } else {
      interval_days = Math.round(interval_days * ease_factor)
    }
    repetitions += 1
  }
  
  // Update ease factor
  ease_factor = Math.max(
    1.3,
    ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  )
  
  // Calculate next review date
  const next_review_at = new Date()
  next_review_at.setDate(next_review_at.getDate() + interval_days)
  
  // Determine status
  let status = 'new'
  if (repetitions >= 5) {
    status = 'mastered'
  } else if (repetitions >= 3) {
    status = 'almost_mastered'
  } else if (repetitions >= 1) {
    status = 'learning'
  }
  
  return {
    ease_factor,
    interval_days,
    repetitions,
    next_review_at: next_review_at.toISOString(),
    status,
    last_reviewed_at: new Date().toISOString(),
  }
}

// Fuzzy string matching for "almost correct"
export const checkAnswer = (userAnswer, correctAnswer) => {
  const normalize = (str) => str.toLowerCase().trim()
  const user = normalize(userAnswer)
  const correct = normalize(correctAnswer)
  
  if (user === correct) {
    return { result: 'correct', quality: 5 }
  }
  
  // Calculate Levenshtein distance
  const distance = levenshteinDistance(user, correct)
  const maxLen = Math.max(user.length, correct.length)
  const similarity = 1 - (distance / maxLen)
  
  if (similarity >= 0.8) {
    return { result: 'almost', quality: 3, distance }
  }
  
  return { result: 'incorrect', quality: 0 }
}

// Levenshtein distance calculation
const levenshteinDistance = (a, b) => {
  const matrix = []
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i]
  }
  
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        )
      }
    }
  }
  
  return matrix[b.length][a.length]
}

export const useWordStore = create((set, get) => ({
  words: [],
  lists: [],
  loading: false,
  error: null,
  currentList: null,

  // Fetch all words for user
  fetchWords: async (userId) => {
    set({ loading: true })
    try {
      const { data, error } = await supabase
        .from('words')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error
      set({ words: data })
    } catch (error) {
      set({ error: error.message })
    } finally {
      set({ loading: false })
    }
  },

  // Fetch word lists
  fetchLists: async (userId) => {
    try {
      const { data, error } = await supabase
        .from('word_lists')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })

      if (error) throw error
      set({ lists: data })
    } catch (error) {
      set({ error: error.message })
    }
  },

  // Create word list
  createList: async (userId, name, sourceLanguage, targetLanguage, description = '') => {
    try {
      const { data, error } = await supabase
        .from('word_lists')
        .insert({
          user_id: userId,
          name,
          source_language: sourceLanguage,
          target_language: targetLanguage,
          description,
        })
        .select()
        .single()

      if (error) throw error
      set((state) => ({ lists: [data, ...state.lists] }))
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  // Parse words from text (format: "word – translation" or "word - translation")
  parseWordsFromText: (text) => {
    const lines = text.split('\n').filter(line => line.trim())
    const words = []
    
    for (const line of lines) {
      // Support multiple separators
      const separators = [' – ', ' - ', '\t', ' = ', ': ']
      let parts = null
      
      for (const sep of separators) {
        if (line.includes(sep)) {
          parts = line.split(sep).map(p => p.trim())
          break
        }
      }
      
      if (parts && parts.length >= 2) {
        words.push({
          word: parts[0],
          translation: parts.slice(1).join(' '),
        })
      }
    }
    
    return words
  },

  // Add multiple words
  addWords: async (userId, words, listId = null, sourceLanguage = 'en', targetLanguage = 'no') => {
    set({ loading: true, error: null })
    
    // First verify we have a valid session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    if (sessionError || !session) {
      console.error('No valid session:', sessionError)
      set({ loading: false, error: 'Ikke logget inn' })
      return { success: false, error: 'Ikke logget inn. Prøv å logg ut og inn igjen.' }
    }
    
    console.log('Session user:', session.user.id)
    console.log('Provided userId:', userId)
    
    // Use the session user id to ensure it matches
    const actualUserId = session.user.id
    
    const wordsToInsert = words.map(w => ({
      user_id: actualUserId,
      list_id: listId,
      word: w.word,
      translation: w.translation,
      source_language: sourceLanguage,
      target_language: targetLanguage,
      next_review_at: new Date().toISOString(),
    }))

    console.log('Inserting words for user:', actualUserId, 'Count:', wordsToInsert.length)

    try {
      const { data, error: insertError } = await supabase
        .from('words')
        .insert(wordsToInsert)
        .select()

      if (insertError) {
        console.error('Insert error:', insertError)
        throw insertError
      }
      
      console.log('Insert successful! Inserted:', data?.length || 'unknown')
      
      // Fetch updated words list
      const { data: updatedWords, error: fetchError } = await supabase
        .from('words')
        .select('*')
        .eq('user_id', actualUserId)
        .order('created_at', { ascending: false })
      
      if (fetchError) {
        console.warn('Fetch after insert failed:', fetchError)
      }
      
      set({ words: updatedWords || [], loading: false })
      
      return { success: true, count: data?.length || words.length }
    } catch (error) {
      console.error('Add words error:', error)
      set({ error: error.message, loading: false })
      return { success: false, error: error.message }
    }
  },

  // Get words due for review
  getWordsForReview: (limit = 20) => {
    const { words } = get()
    const now = new Date()
    
    return words
      .filter(w => new Date(w.next_review_at) <= now)
      .sort((a, b) => {
        // Prioritize: new > learning > almost_mastered
        const statusOrder = { new: 0, learning: 1, almost_mastered: 2, mastered: 3 }
        return statusOrder[a.status] - statusOrder[b.status]
      })
      .slice(0, limit)
  },

  // Get words by status
  getWordsByStatus: (status) => {
    const { words } = get()
    return words.filter(w => w.status === status)
  },

  // Update word after practice
  updateWordProgress: async (wordId, quality) => {
    const { words } = get()
    const word = words.find(w => w.id === wordId)
    if (!word) return

    const updates = calculateNextReview(word, quality)
    
    // Update statistics
    if (quality >= 4) {
      updates.times_correct = word.times_correct + 1
    } else if (quality === 3) {
      updates.times_almost = word.times_almost + 1
    } else {
      updates.times_incorrect = word.times_incorrect + 1
    }

    try {
      const { error } = await supabase
        .from('words')
        .update(updates)
        .eq('id', wordId)

      if (error) throw error

      // Update local state
      set((state) => ({
        words: state.words.map(w =>
          w.id === wordId ? { ...w, ...updates } : w
        ),
      }))

      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  // Delete word
  deleteWord: async (wordId) => {
    try {
      const { error } = await supabase
        .from('words')
        .delete()
        .eq('id', wordId)

      if (error) throw error
      set((state) => ({
        words: state.words.filter(w => w.id !== wordId),
      }))
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  },

  // Clear error
  clearError: () => set({ error: null }),
}))

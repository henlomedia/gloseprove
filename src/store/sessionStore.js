import { create } from 'zustand'
import { supabase } from '../lib/supabase'

// Calculate grade from score (Norwegian 1-6 scale)
const calculateGrade = (correct, total) => {
  if (total === 0) return 1
  const percentage = (correct / total) * 100
  
  if (percentage >= 92) return 6
  if (percentage >= 77) return 5
  if (percentage >= 60) return 4
  if (percentage >= 43) return 3
  if (percentage >= 25) return 2
  return 1
}

// Calculate XP earned
const calculateXP = (correct, almost, total, sessionType) => {
  const baseXP = correct * 10 + almost * 5
  const bonusMultiplier = sessionType === 'quiz' ? 1.5 : 1
  const streakBonus = correct === total ? 1.2 : 1 // Perfect score bonus
  
  return Math.round(baseXP * bonusMultiplier * streakBonus)
}

export const useSessionStore = create((set, get) => ({
  currentSession: null,
  sessionWords: [],
  currentWordIndex: 0,
  answers: [],
  sessionComplete: false,
  loading: false,

  // Start a new training session
  startSession: async (userId, words, sessionType, listId = null, timeLimitSeconds = null) => {
    set({ loading: true })
    
    try {
      // Create session in database
      const { data: session, error } = await supabase
        .from('training_sessions')
        .insert({
          user_id: userId,
          list_id: listId,
          session_type: sessionType,
          words_total: words.length,
          time_limit_seconds: timeLimitSeconds,
        })
        .select()
        .single()

      if (error) throw error

      // Shuffle words for variety
      const shuffledWords = [...words].sort(() => Math.random() - 0.5)

      set({
        currentSession: session,
        sessionWords: shuffledWords,
        currentWordIndex: 0,
        answers: [],
        sessionComplete: false,
      })

      return { success: true, session }
    } catch (error) {
      return { success: false, error: error.message }
    } finally {
      set({ loading: false })
    }
  },

  // Get current word
  getCurrentWord: () => {
    const { sessionWords, currentWordIndex } = get()
    return sessionWords[currentWordIndex] || null
  },

  // Submit answer for current word
  submitAnswer: async (userAnswer, timeSpentMs = null) => {
    const { currentSession, sessionWords, currentWordIndex, answers } = get()
    const word = sessionWords[currentWordIndex]
    
    if (!word || !currentSession) return null

    // Import checkAnswer from wordStore
    const { checkAnswer } = await import('./wordStore')
    const { result, quality } = checkAnswer(userAnswer, word.word)

    const answer = {
      session_id: currentSession.id,
      word_id: word.id,
      user_answer: userAnswer,
      correct_answer: word.word,
      result,
      time_spent_ms: timeSpentMs,
    }

    // Save answer to database
    try {
      await supabase.from('session_answers').insert(answer)
    } catch (error) {
      console.error('Failed to save answer:', error)
    }

    // Update word progress
    const { updateWordProgress } = await import('./wordStore')
    const wordStore = (await import('./wordStore')).useWordStore.getState()
    await wordStore.updateWordProgress(word.id, quality)

    const newAnswers = [...answers, { ...answer, word }]
    const isComplete = currentWordIndex >= sessionWords.length - 1

    set({
      answers: newAnswers,
      currentWordIndex: isComplete ? currentWordIndex : currentWordIndex + 1,
      sessionComplete: isComplete,
    })

    return { result, quality, answer }
  },

  // Complete session
  completeSession: async (userId) => {
    const { currentSession, answers } = get()
    if (!currentSession) return null

    const correct = answers.filter(a => a.result === 'correct').length
    const almost = answers.filter(a => a.result === 'almost').length
    const incorrect = answers.filter(a => a.result === 'incorrect').length
    const total = answers.length

    const grade = calculateGrade(correct, total)
    const xpEarned = calculateXP(correct, almost, total, currentSession.session_type)

    // Update session in database
    try {
      const { error } = await supabase
        .from('training_sessions')
        .update({
          words_correct: correct,
          words_almost: almost,
          words_incorrect: incorrect,
          grade,
          xp_earned: xpEarned,
          completed_at: new Date().toISOString(),
          duration_seconds: Math.round(
            (new Date() - new Date(currentSession.started_at)) / 1000
          ),
        })
        .eq('id', currentSession.id)

      if (error) throw error

      // Update daily progress
      await get().updateDailyProgress(userId, total, xpEarned)

      return {
        correct,
        almost,
        incorrect,
        total,
        grade,
        xpEarned,
        answers,
      }
    } catch (error) {
      console.error('Failed to complete session:', error)
      return null
    }
  },

  // Update daily progress
  updateDailyProgress: async (userId, wordsPracticed, xpEarned) => {
    const today = new Date().toISOString().split('T')[0]

    try {
      // Try to update existing record
      const { data: existing } = await supabase
        .from('daily_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('date', today)
        .single()

      if (existing) {
        await supabase
          .from('daily_progress')
          .update({
            words_practiced: existing.words_practiced + wordsPracticed,
            xp_earned: existing.xp_earned + xpEarned,
            sessions_completed: existing.sessions_completed + 1,
          })
          .eq('id', existing.id)
      } else {
        await supabase.from('daily_progress').insert({
          user_id: userId,
          date: today,
          words_practiced: wordsPracticed,
          xp_earned: xpEarned,
          sessions_completed: 1,
        })
      }
    } catch (error) {
      console.error('Failed to update daily progress:', error)
    }
  },

  // Get session history
  fetchSessionHistory: async (userId, limit = 10) => {
    try {
      const { data, error } = await supabase
        .from('training_sessions')
        .select('*')
        .eq('user_id', userId)
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(limit)

      if (error) throw error
      return data
    } catch (error) {
      console.error('Failed to fetch history:', error)
      return []
    }
  },

  // Reset session state
  resetSession: () => {
    set({
      currentSession: null,
      sessionWords: [],
      currentWordIndex: 0,
      answers: [],
      sessionComplete: false,
    })
  },
}))

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '../lib/supabase'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      loading: true,
      error: null,

      // Initialize auth state
      initialize: async () => {
        try {
          const { data: { session } } = await supabase.auth.getSession()
          
          if (session?.user) {
            set({ user: session.user })
            await get().fetchProfile()
          }
          
          // Listen for auth changes
          supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' && session?.user) {
              set({ user: session.user })
              await get().fetchProfile()
            } else if (event === 'SIGNED_OUT') {
              set({ user: null, profile: null })
            }
          })
        } catch (error) {
          console.error('Auth initialization error:', error)
          set({ error: error.message })
        } finally {
          set({ loading: false })
        }
      },

      // Fetch user profile (creates one if it doesn't exist)
      fetchProfile: async () => {
        const { user } = get()
        if (!user) return

        try {
          // Try to fetch existing profile
          let { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single()

          // If profile doesn't exist, create it
          if (error && error.code === 'PGRST116') {
            console.log('Profile not found, creating new one...')
            const { data: newProfile, error: createError } = await supabase
              .from('profiles')
              .insert({
                id: user.id,
                username: user.email,
              })
              .select()
              .single()

            if (createError) {
              console.error('Failed to create profile:', createError)
              // Still set a default profile locally so app works
              set({ 
                profile: {
                  id: user.id,
                  username: user.email,
                  xp: 0,
                  level: 1,
                  streak_current: 0,
                  streak_longest: 0,
                  daily_goal: 10,
                }
              })
              return
            }
            data = newProfile
          } else if (error) {
            throw error
          }

          set({ profile: data })
        } catch (error) {
          console.error('Profile fetch error:', error)
          // Set default profile so app still works
          set({ 
            profile: {
              id: user.id,
              username: user.email,
              xp: 0,
              level: 1,
              streak_current: 0,
              streak_longest: 0,
              daily_goal: 10,
            }
          })
        }
      },

      // Sign up
      signUp: async (email, password) => {
        set({ loading: true, error: null })
        try {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
          })
          if (error) throw error
          return { success: true, data }
        } catch (error) {
          set({ error: error.message })
          return { success: false, error: error.message }
        } finally {
          set({ loading: false })
        }
      },

      // Sign in
      signIn: async (email, password) => {
        set({ loading: true, error: null })
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          })
          if (error) throw error
          set({ user: data.user })
          await get().fetchProfile()
          return { success: true }
        } catch (error) {
          set({ error: error.message })
          return { success: false, error: error.message }
        } finally {
          set({ loading: false })
        }
      },

      // Sign out
      signOut: async () => {
        await supabase.auth.signOut()
        set({ user: null, profile: null })
      },

      // Update profile
      updateProfile: async (updates) => {
        const { user } = get()
        if (!user) return { success: false, error: 'Not authenticated' }

        try {
          const { data, error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', user.id)
            .select()
            .single()

          if (error) throw error
          set({ profile: data })
          return { success: true }
        } catch (error) {
          return { success: false, error: error.message }
        }
      },

      // Add XP
      addXP: async (amount) => {
        const { profile } = get()
        if (!profile) return

        const newXP = profile.xp + amount
        const newLevel = Math.floor(newXP / 1000) + 1 // 1000 XP per level

        await get().updateProfile({ xp: newXP, level: newLevel })
      },

      // Clear error
      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user }),
    }
  )
)

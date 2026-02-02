import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase credentials!')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
})

// Debug: Log connection status on load
supabase.auth.getSession().then(({ data, error }) => {
  if (error) {
    console.error('Auth error:', error)
  } else if (data.session) {
    console.log('Logged in as:', data.session.user.email)
  } else {
    console.log('Not logged in')
  }
})

// Helper to get current user
export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

// Helper to get session
export const getSession = async () => {
  const { data: { session } } = await supabase.auth.getSession()
  return session
}

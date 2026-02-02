import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'

export default function TestConnection() {
  const { user } = useAuthStore()
  const [results, setResults] = useState([])
  const [testing, setTesting] = useState(false)

  const addResult = (test, success, message) => {
    setResults(prev => [...prev, { test, success, message, time: new Date().toLocaleTimeString() }])
  }

  const runTests = async () => {
    setResults([])
    setTesting(true)

    // Test 0: Check env vars
    const url = import.meta.env.VITE_SUPABASE_URL
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY
    addResult('Env vars', !!url && !!key, `URL: ${url ? url.substring(0, 30) + '...' : 'MISSING'}, Key: ${key ? 'Present' : 'MISSING'}`)

    // Test 1: Check auth
    addResult('Auth', !!user, user ? `Logged in as ${user.email}` : 'Not logged in')

    // Test 2: Simple fetch to Supabase
    try {
      const response = await fetch(`${url}/rest/v1/`, {
        headers: {
          'apikey': key,
          'Authorization': `Bearer ${key}`
        }
      })
      addResult('API reachable', response.ok, `Status: ${response.status} ${response.statusText}`)
    } catch (e) {
      addResult('API reachable', false, `Network error: ${e.message}`)
    }

    // Test 3: Check if words table exists (with timeout)
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000)
      
      const { data, error } = await supabase
        .from('words')
        .select('id')
        .limit(1)
        .abortSignal(controller.signal)
      
      clearTimeout(timeoutId)
      
      if (error) {
        addResult('Words table', false, `Error: ${error.message} (Code: ${error.code})`)
      } else {
        addResult('Words table', true, `Table exists! Found ${data?.length || 0} rows`)
      }
    } catch (e) {
      if (e.name === 'AbortError') {
        addResult('Words table', false, 'Timeout - request took too long')
      } else {
        addResult('Words table', false, `Exception: ${e.message}`)
      }
    }

    // Test 4: Try to insert a test word
    if (user) {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 10000)
        
        const testWord = {
          user_id: user.id,
          word: 'test_' + Date.now(),
          translation: 'test_translation',
          source_language: 'en',
          target_language: 'no',
          next_review_at: new Date().toISOString(),
        }

        const { data, error } = await supabase
          .from('words')
          .insert(testWord)
          .select()
          .single()
          .abortSignal(controller.signal)

        clearTimeout(timeoutId)

        if (error) {
          addResult('Insert word', false, `Error: ${error.message} (Code: ${error.code})`)
        } else {
          addResult('Insert word', true, `Success! Word ID: ${data.id}`)
          
          // Clean up
          await supabase.from('words').delete().eq('id', data.id)
          addResult('Cleanup', true, 'Test word deleted')
        }
      } catch (e) {
        if (e.name === 'AbortError') {
          addResult('Insert word', false, 'Timeout - request took too long')
        } else {
          addResult('Insert word', false, `Exception: ${e.message}`)
        }
      }
    }

    setTesting(false)
  }

  // Auto-run on mount
  useEffect(() => {
    runTests()
  }, [])

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-dark-100 mb-4">Database Connection Test</h1>
      
      <button
        onClick={runTests}
        disabled={testing}
        className="btn-primary mb-6"
      >
        {testing ? 'Testing...' : 'Run Tests Again'}
      </button>

      <div className="space-y-3">
        {results.map((result, i) => (
          <div
            key={i}
            className={`card py-3 ${
              result.success ? 'border-green-500/30' : 'border-red-500/30'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={result.success ? 'text-green-400' : 'text-red-400'}>
                {result.success ? '✓' : '✗'}
              </span>
              <div className="flex-1">
                <div className="font-medium text-dark-200">{result.test}</div>
                <div className="text-sm text-dark-400 break-all">{result.message}</div>
              </div>
              <span className="text-xs text-dark-600">{result.time}</span>
            </div>
          </div>
        ))}
      </div>

      {testing && (
        <div className="mt-4 text-center text-dark-400">
          <div className="animate-spin w-6 h-6 border-2 border-accent-primary border-t-transparent rounded-full mx-auto mb-2" />
          Testing...
        </div>
      )}

      <div className="mt-6 p-4 bg-dark-800 rounded-xl">
        <h3 className="font-medium text-dark-300 mb-2">Debug info</h3>
        <pre className="text-xs text-dark-500 overflow-auto">
          {JSON.stringify({
            url: import.meta.env.VITE_SUPABASE_URL,
            hasKey: !!import.meta.env.VITE_SUPABASE_ANON_KEY,
            userId: user?.id,
            userEmail: user?.email,
          }, null, 2)}
        </pre>
      </div>

      <div className="mt-4 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
        <h3 className="font-medium text-amber-400 mb-2">Åpne nettleserkonsollen (F12)</h3>
        <p className="text-sm text-dark-300">
          Se etter feilmeldinger i Console-fanen. Kopier dem hit hvis du ser noe rødt.
        </p>
      </div>
    </div>
  )
}

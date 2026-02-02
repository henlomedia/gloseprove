import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import {
  User,
  Mail,
  Target,
  Flame,
  Zap,
  Trophy,
  Calendar,
  Save,
  Loader2,
} from 'lucide-react'

// Level names
const levelNames = ['Nybegynner', 'Viderekommen', 'Avansert', 'Mester']

export default function Profile() {
  const { user, profile, updateProfile, signOut } = useAuthStore()
  const [dailyGoal, setDailyGoal] = useState(profile?.daily_goal || 10)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    await updateProfile({ daily_goal: dailyGoal })
    setSaving(false)
  }

  const levelName = levelNames[Math.min((profile?.level || 1) - 1, 3)]
  const levelProgress = profile ? (profile.xp % 1000) / 10 : 0

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-dark-100 mb-2">Profil</h1>
          <p className="text-dark-400">Administrer kontoen din</p>
        </div>

        {/* User info card */}
        <div className="card">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-gradient-primary rounded-2xl flex items-center justify-center">
              <User size={32} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-dark-100">
                {profile?.username || user?.email?.split('@')[0]}
              </h2>
              <p className="text-dark-400 flex items-center gap-2">
                <Mail size={16} />
                {user?.email}
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-dark-700 rounded-xl p-4 text-center">
              <Zap className="text-accent-primary mx-auto mb-2" size={24} />
              <div className="text-2xl font-bold text-dark-100">{profile?.xp || 0}</div>
              <div className="text-sm text-dark-400">XP</div>
            </div>
            <div className="bg-dark-700 rounded-xl p-4 text-center">
              <Trophy className="text-amber-400 mx-auto mb-2" size={24} />
              <div className="text-2xl font-bold text-dark-100">{profile?.level || 1}</div>
              <div className="text-sm text-dark-400">{levelName}</div>
            </div>
            <div className="bg-dark-700 rounded-xl p-4 text-center">
              <Flame className="text-orange-400 mx-auto mb-2" size={24} />
              <div className="text-2xl font-bold text-dark-100">{profile?.streak_current || 0}</div>
              <div className="text-sm text-dark-400">Streak</div>
            </div>
            <div className="bg-dark-700 rounded-xl p-4 text-center">
              <Calendar className="text-emerald-400 mx-auto mb-2" size={24} />
              <div className="text-2xl font-bold text-dark-100">{profile?.streak_longest || 0}</div>
              <div className="text-sm text-dark-400">Beste streak</div>
            </div>
          </div>

          {/* Level progress */}
          <div className="mt-6">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-dark-300">Nivå {profile?.level || 1}</span>
              <span className="text-dark-500">{1000 - (profile?.xp % 1000 || 0)} XP til neste</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill bg-gradient-primary"
                style={{ width: `${levelProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Settings card */}
        <div className="card">
          <h3 className="text-lg font-semibold text-dark-200 mb-4 flex items-center gap-2">
            <Target size={20} />
            Daglig mål
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-dark-400 mb-2">
                Antall ord per dag
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="5"
                  max="50"
                  step="5"
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                  className="flex-1 accent-accent-primary"
                />
                <div className="w-16 text-center">
                  <span className="text-2xl font-bold text-accent-primary">{dailyGoal}</span>
                  <span className="text-dark-500 text-sm"> ord</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={saving || dailyGoal === profile?.daily_goal}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {saving ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  <Save size={20} />
                  Lagre endringer
                </>
              )}
            </button>
          </div>
        </div>

        {/* Danger zone */}
        <div className="card border-red-500/20">
          <h3 className="text-lg font-semibold text-red-400 mb-4">
            Logg ut
          </h3>
          <p className="text-dark-400 mb-4">
            Du kan alltid logge inn igjen med samme konto.
          </p>
          <button
            onClick={signOut}
            className="btn bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20"
          >
            Logg ut
          </button>
        </div>
      </motion.div>
    </div>
  )
}

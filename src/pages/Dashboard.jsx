import { useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthStore } from '../store/authStore'
import { useWordStore } from '../store/wordStore'
import {
  Plus,
  Target,
  BookOpen,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Play,
  Trophy,
  Brain,
} from 'lucide-react'

// Circular progress component
const ReadinessCircle = ({ percentage, total, mastered }) => {
  const radius = 80
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percentage / 100) * circumference
  
  const getColor = () => {
    if (percentage >= 90) return '#22c55e' // green
    if (percentage >= 70) return '#3b82f6' // blue
    if (percentage >= 50) return '#f59e0b' // amber
    return '#ef4444' // red
  }

  const getMessage = () => {
    if (total === 0) return 'Legg til gloser'
    if (percentage >= 90) return 'Klar for prøven!'
    if (percentage >= 70) return 'Nesten klar'
    if (percentage >= 50) return 'Halvveis'
    if (percentage >= 25) return 'God start'
    return 'Fortsett å øve'
  }

  return (
    <div className="relative w-48 h-48 mx-auto">
      <svg className="w-full h-full transform -rotate-90">
        {/* Background circle */}
        <circle
          cx="96"
          cy="96"
          r={radius}
          stroke="currentColor"
          strokeWidth="12"
          fill="none"
          className="text-dark-700"
        />
        {/* Progress circle */}
        <circle
          cx="96"
          cy="96"
          r={radius}
          stroke={getColor()}
          strokeWidth="12"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold text-dark-100">{percentage}%</span>
        <span className="text-sm text-dark-400">{getMessage()}</span>
        <span className="text-xs text-dark-500 mt-1">{mastered}/{total} ord</span>
      </div>
    </div>
  )
}

// Word category card
const CategoryCard = ({ icon: Icon, title, count, total, color, description, action, actionLabel }) => (
  <div className="card">
    <div className="flex items-start justify-between mb-3">
      <div className={`p-2 rounded-lg ${color}`}>
        <Icon size={20} />
      </div>
      <div className="text-right">
        <span className="text-2xl font-bold text-dark-100">{count}</span>
        <span className="text-dark-500 text-sm">/{total}</span>
      </div>
    </div>
    <h3 className="font-medium text-dark-200 mb-1">{title}</h3>
    <p className="text-sm text-dark-500 mb-3">{description}</p>
    {count > 0 && action && (
      <Link
        to={action}
        className="text-sm text-accent-primary font-medium flex items-center gap-1 hover:underline"
      >
        {actionLabel}
        <ChevronRight size={14} />
      </Link>
    )}
  </div>
)

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { words, fetchWords } = useWordStore()

  useEffect(() => {
    if (user) {
      fetchWords(user.id)
    }
  }, [user, fetchWords])

  // Calculate stats
  const stats = useMemo(() => {
    const mastered = words.filter(w => w.status === 'mastered').length
    const almostMastered = words.filter(w => w.status === 'almost_mastered').length
    const learning = words.filter(w => w.status === 'learning').length
    const newWords = words.filter(w => w.status === 'new').length
    const total = words.length
    
    // Words that need work (not mastered)
    const needWork = total - mastered
    
    // Percentage ready for test (mastered + almost = "safe")
    const readyPercentage = total > 0 ? Math.round((mastered / total) * 100) : 0
    
    // Weak words (high error rate or few correct answers)
    const weakWords = words.filter(w => 
      w.times_incorrect > w.times_correct || 
      (w.status !== 'mastered' && w.times_correct < 3)
    )

    return {
      total,
      mastered,
      almostMastered,
      learning,
      newWords,
      needWork,
      readyPercentage,
      weakWords,
    }
  }, [words])

  // Main action based on state
  const getMainAction = () => {
    if (stats.total === 0) {
      return {
        label: 'Legg til gloser',
        path: '/add',
        icon: Plus,
        color: 'bg-gradient-primary',
      }
    }
    if (stats.readyPercentage >= 90) {
      return {
        label: 'Ta gloseprøven',
        path: '/train/quiz',
        icon: Trophy,
        color: 'bg-gradient-to-r from-amber-500 to-orange-500',
      }
    }
    if (stats.needWork > 0) {
      return {
        label: `Øv på ${stats.needWork} ord`,
        path: '/train/write',
        icon: Brain,
        color: 'bg-gradient-to-r from-indigo-500 to-purple-500',
      }
    }
    return {
      label: 'Fortsett å øve',
      path: '/train/spaced',
      icon: Play,
      color: 'bg-gradient-primary',
    }
  }

  const mainAction = getMainAction()
  const MainIcon = mainAction.icon

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-2xl lg:text-3xl font-bold text-dark-100 mb-2">
          Gloseprøve
        </h1>
        <p className="text-dark-400">
          {stats.total === 0 
            ? 'Legg til ordene du skal lære'
            : `${stats.mastered} av ${stats.total} ord mestret`
          }
        </p>
      </motion.div>

      {/* Readiness circle */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="card py-8"
      >
        <ReadinessCircle 
          percentage={stats.readyPercentage}
          total={stats.total}
          mastered={stats.mastered}
        />
      </motion.div>

      {/* Main action button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Link
          to={mainAction.path}
          className={`${mainAction.color} w-full py-4 px-6 rounded-2xl text-white font-semibold text-lg flex items-center justify-center gap-3 hover:opacity-90 transition-opacity`}
        >
          <MainIcon size={24} />
          {mainAction.label}
        </Link>
      </motion.div>

      {/* Word categories */}
      {stats.total > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-2 gap-4"
        >
          <CategoryCard
            icon={CheckCircle2}
            title="Mestret"
            count={stats.mastered}
            total={stats.total}
            color="bg-green-500/20 text-green-400"
            description="Disse kan du"
            action="/words?status=mastered"
            actionLabel="Se ord"
          />
          <CategoryCard
            icon={Target}
            title="Nesten"
            count={stats.almostMastered}
            total={stats.total}
            color="bg-blue-500/20 text-blue-400"
            description="Litt til"
            action="/train/write"
            actionLabel="Øv mer"
          />
          <CategoryCard
            icon={BookOpen}
            title="Lærer"
            count={stats.learning}
            total={stats.total}
            color="bg-amber-500/20 text-amber-400"
            description="Under arbeid"
            action="/train/write"
            actionLabel="Fortsett"
          />
          <CategoryCard
            icon={AlertCircle}
            title="Nye"
            count={stats.newWords}
            total={stats.total}
            color="bg-purple-500/20 text-purple-400"
            description="Ikke startet"
            action="/train/write"
            actionLabel="Start"
          />
        </motion.div>
      )}

      {/* Weak words alert */}
      {stats.weakWords.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card bg-red-500/10 border-red-500/20"
        >
          <div className="flex items-start gap-4">
            <div className="p-2 bg-red-500/20 rounded-lg text-red-400">
              <AlertCircle size={20} />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-red-400 mb-1">
                {stats.weakWords.length} svake ord
              </h3>
              <p className="text-sm text-dark-400 mb-3">
                Disse ordene trenger ekstra øving
              </p>
              <div className="flex flex-wrap gap-2 mb-3">
                {stats.weakWords.slice(0, 5).map(w => (
                  <span key={w.id} className="px-2 py-1 bg-dark-700 rounded text-sm text-dark-300">
                    {w.word}
                  </span>
                ))}
                {stats.weakWords.length > 5 && (
                  <span className="px-2 py-1 text-sm text-dark-500">
                    +{stats.weakWords.length - 5} til
                  </span>
                )}
              </div>
              <Link
                to="/train/write"
                className="text-sm text-red-400 font-medium flex items-center gap-1 hover:underline"
              >
                Øv på svake ord
                <ChevronRight size={14} />
              </Link>
            </div>
          </div>
        </motion.div>
      )}

      {/* Quick actions */}
      {stats.total > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex gap-3"
        >
          <Link
            to="/add"
            className="flex-1 btn-secondary flex items-center justify-center gap-2"
          >
            <Plus size={18} />
            Legg til ord
          </Link>
          <Link
            to="/words"
            className="flex-1 btn-secondary flex items-center justify-center gap-2"
          >
            <BookOpen size={18} />
            Se alle ord
          </Link>
        </motion.div>
      )}

      {/* Empty state */}
      {stats.total === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card text-center py-8"
        >
          <div className="text-4xl mb-4">📝</div>
          <h3 className="text-lg font-semibold text-dark-200 mb-2">
            Klar for å starte?
          </h3>
          <p className="text-dark-400 mb-4 max-w-sm mx-auto">
            Lim inn glosene dine i formatet:<br />
            <code className="text-dark-300">ord – oversettelse</code>
          </p>
        </motion.div>
      )}
    </div>
  )
}

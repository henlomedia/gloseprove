import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import {
  Home,
  Plus,
  BookOpen,
  PenTool,
  Brain,
  Trophy,
  User,
  LogOut,
  Flame,
  Zap,
} from 'lucide-react'

const navItems = [
  { path: '/', icon: Home, label: 'Dashboard' },
  { path: '/add', icon: Plus, label: 'Legg til' },
  { path: '/words', icon: BookOpen, label: 'Mine ord' },
  { path: '/profile', icon: User, label: 'Profil' },
]

const NavItem = ({ path, icon: Icon, label }) => {
  return (
    <NavLink
      to={path}
      className={({ isActive }) =>
        `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
          isActive
            ? 'bg-accent-primary text-white'
            : 'text-dark-400 hover:text-dark-100 hover:bg-dark-800'
        }`
      }
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </NavLink>
  )
}

export default function Layout() {
  const { profile, signOut } = useAuthStore()
  const location = useLocation()
  
  // Check if we're in a training session
  const isTraining = location.pathname.startsWith('/train/')
  
  // If training, show minimal layout
  if (isTraining) {
    return (
      <div className="min-h-screen bg-dark-900">
        <Outlet />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark-900 flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-dark-800 p-4">
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-4 mb-6">
          <div className="w-10 h-10 bg-gradient-primary rounded-xl flex items-center justify-center">
            <span className="text-white font-bold text-lg">G</span>
          </div>
          <span className="text-xl font-bold text-dark-100">Gloseprøve</span>
        </div>

        {/* Stats bar */}
        {profile && (
          <div className="flex items-center gap-4 px-4 py-3 mb-6 bg-dark-800 rounded-xl">
            <div className="flex items-center gap-1 text-amber-400">
              <Flame size={18} />
              <span className="font-semibold">{profile.streak_current || 0}</span>
            </div>
            <div className="flex items-center gap-1 text-accent-primary">
              <Zap size={18} />
              <span className="font-semibold">{profile.xp || 0}</span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <NavItem key={item.path} {...item} />
          ))}
        </nav>

        {/* Sign out */}
        <button
          onClick={signOut}
          className="flex items-center gap-3 px-4 py-3 text-dark-500 hover:text-dark-300 transition-colors mt-auto"
        >
          <LogOut size={20} />
          <span>Logg ut</span>
        </button>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-h-screen">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between p-4 border-b border-dark-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">G</span>
            </div>
            <span className="font-bold text-dark-100">Gloseprøve</span>
          </div>
          
          {profile && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-amber-400">
                <Flame size={16} />
                <span className="font-semibold text-sm">{profile.streak_current || 0}</span>
              </div>
              <div className="flex items-center gap-1 text-accent-primary">
                <Zap size={16} />
                <span className="font-semibold text-sm">{profile.xp || 0}</span>
              </div>
            </div>
          )}
        </header>

        {/* Page content */}
        <div className="flex-1 p-4 lg:p-8 pb-24 lg:pb-8">
          <Outlet />
        </div>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-dark-900 border-t border-dark-800 px-2 py-2 flex justify-around safe-area-bottom">
          {navItems.map(({ path, icon: Icon, label }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
                  isActive ? 'text-accent-primary' : 'text-dark-500'
                }`
              }
            >
              <Icon size={22} />
              <span className="text-xs">{label}</span>
            </NavLink>
          ))}
        </nav>
      </main>
    </div>
  )
}

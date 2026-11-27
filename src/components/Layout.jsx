import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { Menu, X, Sun, Moon, User, LogOut, Settings, Shield, List, Package, Globe, Users, Plus, BadgePercent } from 'lucide-react'
import { cn } from '../lib/utils'
import { useState, useEffect } from 'react'

export function Layout() {
  const { user, logout, isStaff, isAdmin } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const navItems = [
    { href: '/list', label: 'List', icon: List },
    { href: '/packs', label: 'Packs', icon: Package },
    { href: '/countries', label: 'Countries', icon: Globe },
    { href: '/clans', label: 'Clans', icon: Users },
  ]

  const staffNavItems = [
    { href: '/admin/dashboard', label: 'Dashboard', icon: Shield, adminOnly: false },
    { href: '/admin/submissions', label: 'Submissions', icon: List, adminOnly: false },
    { href: '/admin/verifications', label: 'Verifications', icon: BadgePercent, adminOnly: false },
    { href: '/admin/levels', label: 'Levels', icon: List, adminOnly: true },
    { href: '/admin/users', label: 'Users', icon: Users, adminOnly: true },
    { href: '/admin/packs', label: 'Packs', icon: Package, adminOnly: true },
    { href: '/admin/countries', label: 'Countries', icon: Globe, adminOnly: true },
    { href: '/admin/clans', label: 'Clans', icon: Users, adminOnly: true },
    { href: '/admin/badges', label: 'Badges', icon: BadgePercent, adminOnly: true },
    { href: '/admin/settings', label: 'Settings', icon: Settings, adminOnly: true },
  ]

  return (
    <div className="min-h-screen flex flex-col">
      <header className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-200',
        scrolled ? 'bg-dark-950/95 backdrop-blur-lg border-b border-dark-800 shadow-lg' : 'bg-transparent'
      )}>
        <nav className="container-main" aria-label="Main navigation">
          <div className="flex h-16 items-center justify-between">
            <NavLink to="/" className="flex items-center gap-2 text-xl font-bold text-gradient" aria-label="Ship Challenge List Home">
              <svg className="w-8 h-8 text-primary-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
              <span className="hidden sm:block">Ship Challenge List</span>
            </NavLink>

            <div className="hidden md:flex items-center gap-1">
              {navItems.map(({ href, label, icon: Icon }) => (
                <NavLink
                  key={href}
                  to={href}
                  className={({ isActive }) => cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-500/20 text-primary-300'
                      : 'text-dark-400 hover:text-dark-100 hover:bg-dark-800'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </NavLink>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg text-dark-400 hover:text-dark-100 hover:bg-dark-800 transition-colors"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {user ? (
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-dark-300 hover:text-dark-100 hover:bg-dark-800 transition-colors"
                    aria-expanded={userMenuOpen}
                    aria-haspopup="true"
                  >
                    <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 font-medium">
                      {user.username[0].toUpperCase()}
                    </div>
                    <span className="hidden sm:block">{user.username}</span>
                    {isStaff && <Shield className="w-4 h-4 text-primary-400" />}
                  </button>

                  {userMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-56 glass-strong rounded-xl border border-dark-700 py-2 shadow-lg z-50 animate-in">
                        <div className="px-4 py-2 border-b border-dark-700">
                          <p className="text-sm font-medium text-dark-100">{user.username}</p>
                          <p className="text-xs text-dark-500 capitalize">{user.role}</p>
                        </div>
                        <NavLink
                          to={`/profile/${user.username}`}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-dark-300 hover:text-dark-100 hover:bg-dark-800"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <User className="w-4 h-4" />
                          Profile
                        </NavLink>
                        {isStaff && (
                          <NavLink
                            to="/admin/dashboard"
                            className="flex items-center gap-2 px-4 py-2 text-sm text-dark-300 hover:text-dark-100 hover:bg-dark-800"
                            onClick={() => setUserMenuOpen(false)}
                          >
                            <Shield className="w-4 h-4" />
                            Admin Panel
                          </NavLink>
                        )}
                        <NavLink
                          to="/submit"
                          className="flex items-center gap-2 px-4 py-2 text-sm text-dark-300 hover:text-dark-100 hover:bg-dark-800"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <Plus className="w-4 h-4" />
                          Submit Level
                        </NavLink>
                        <NavLink
                          to="/verify"
                          className="flex items-center gap-2 px-4 py-2 text-sm text-dark-300 hover:text-dark-100 hover:bg-dark-800"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <BadgePercent className="w-4 h-4" />
                          Submit Verification
                        </NavLink>
                        <hr className="my-2 border-dark-700" />
                        <button
                          onClick={logout}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        >
                          <LogOut className="w-4 h-4" />
                          Logout
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <NavLink
                  to="/login"
                  className="btn-primary hidden sm:flex"
                >
                  Sign In
                </NavLink>
              )}

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-dark-400 hover:text-dark-100 hover:bg-dark-800 transition-colors"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div id="mobile-menu" className="md:hidden py-4 border-t border-dark-800 animate-in">
              <div className="flex flex-col gap-1">
                {navItems.map(({ href, label, icon: Icon }) => (
                  <NavLink
                    key={href}
                    to={href}
                    className={({ isActive }) => cn(
                      'flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium',
                      isActive
                        ? 'bg-primary-500/20 text-primary-300'
                        : 'text-dark-400 hover:text-dark-100 hover:bg-dark-800'
                    )}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
                  </NavLink>
                ))}
                {user ? (
                  <>
                    <hr className="my-2 border-dark-700" />
                    <NavLink
                      to={`/profile/${user.username}`}
                      className="flex items-center gap-3 px-4 py-3 text-dark-300 hover:text-dark-100 hover:bg-dark-800 rounded-lg"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <User className="w-5 h-5" />
                      Profile
                    </NavLink>
                    {isStaff && (
                      <NavLink
                        to="/admin/dashboard"
                        className="flex items-center gap-3 px-4 py-3 text-dark-300 hover:text-dark-100 hover:bg-dark-800 rounded-lg"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Shield className="w-5 h-5" />
                        Admin Panel
                      </NavLink>
                    )}
                    <NavLink
                      to="/submit"
                      className="flex items-center gap-3 px-4 py-3 text-dark-300 hover:text-dark-100 hover:bg-dark-800 rounded-lg"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Plus className="w-5 h-5" />
                      Submit Level
                    </NavLink>
                    <NavLink
                      to="/verify"
                      className="flex items-center gap-3 px-4 py-3 text-dark-300 hover:text-dark-100 hover:bg-dark-800 rounded-lg"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <BadgePercent className="w-5 h-5" />
                      Submit Verification
                    </NavLink>
                    <button
                      onClick={logout}
                      className="flex items-center gap-3 px-4 py-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg"
                    >
                      <LogOut className="w-5 h-5" />
                      Logout
                    </button>
                  </>
                ) : (
                  <NavLink
                    to="/login"
                    className="btn-primary mx-4 mt-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Login with Discord
                  </NavLink>
                )}
              </div>
            </div>
          )}
        </nav>
      </header>

      <main className="flex-1 pt-16">
        <Outlet />
      </main>

      <footer className="border-t border-dark-800 bg-dark-900/50 backdrop-blur-sm">
        <div className="container-main py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-dark-500 text-sm">
              Ship Challenge List - Built for the community
            </p>
            <div className="flex items-center gap-4">
              <a href="https://discord.gg" target="_blank" rel="noopener noreferrer" className="text-dark-500 hover:text-primary-400 transition-colors" aria-label="Discord">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.083.083 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.007-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.645.745 1.255 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.418-4.535-.364-9.03-3.254-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>
              </a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="text-dark-500 hover:text-primary-400 transition-colors" aria-label="GitHub">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
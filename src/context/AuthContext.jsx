import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api'

const AuthContext = createContext(null)

const OWNER_USERNAME = 'notdarnex'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Check for existing session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const data = await api.get('/api/auth/me')
        setUser(data.user)
      } catch (err) {
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    checkSession()
  }, [])

  const login = useCallback(async (email, password) => {
    try {
      setError(null)
      const data = await api.post('/api/auth/login', { email, password })
      setUser(data.user)
      return { success: true }
    } catch (err) {
      setError(err.message)
      return { success: false, error: err.message }
    }
  }, [])

  const register = useCallback(async (username, email, password) => {
    try {
      setError(null)
      const data = await api.post('/api/auth/register', { username, email, password })
      setUser(data.user)
      return { success: true }
    } catch (err) {
      setError(err.message)
      return { success: false, error: err.message }
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout')
      setUser(null)
      window.location.href = '/'
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const hasRole = useCallback((...roles) => {
    if (!user) return false
    return roles.includes(user.role)
  }, [user])

  const isOwner = user?.username === OWNER_USERNAME
  const isAdmin = user?.role === 'admin' || isOwner
  const isModerator = user?.role === 'moderator' || isAdmin
  const isStaff = isModerator

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    fetchUser: () => api.get('/api/auth/me').then(d => setUser(d.user)),
    hasRole,
    isOwner,
    isAdmin,
    isModerator,
    isStaff,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function Callback() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { fetchUser } = useAuth()
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code')
      const errorParam = searchParams.get('error')

      if (errorParam) {
        setStatus('error')
        setError(errorParam === 'access_denied' ? 'You denied the authorization request' : 'Authentication failed')
        return
      }

      if (!code) {
        setStatus('error')
        setError('No authorization code received')
        return
      }

      // Use browser redirect to properly handle cookies
      window.location.href = `/api/auth/discord/callback?code=${encodeURIComponent(code)}`
    }

    handleCallback()
  }, [searchParams, navigate])

  // This component won't actually render since we redirect
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 mx-auto mb-6 border-4 border-primary-400 border-t-transparent rounded-full animate-spin" />
        <h2 className="text-2xl font-bold text-dark-1 mb-2">Completing Sign In</h2>
        <p className="text-dark-400">Please wait while we authenticate you...</p>
      </div>
    </div>
  )
}
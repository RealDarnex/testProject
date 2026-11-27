import { Link } from 'react-router-dom'
import { Home, Search, RotateCcw, ArrowLeft } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'

export function NotFound() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="mb-8">
          <span className="text-9xl font-bold text-primary-500/20">404</span>
        </div>
        <h1 className="text-4xl font-bold text-dark-1 mb-4">Page Not Found</h1>
        <p className="text-dark-400 mb-8 max-w-lg mx-auto">
          Sorry, we couldn't find the page you're looking for. It might have been moved,
          deleted, or never existed in the first place.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button asChild>
            <Link to="/">
              <Home className="w-4 h-4 mr-2" />
              Go Home
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/list">
              <Search className="w-4 h-4 mr-2" />
              Browse Levels
            </Link>
          </Button>
          {user && (
            <Button variant="outline" onClick={() => window.history.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          )}
        </div>
        <div className="mt-12 grid grid-cols-3 gap-4 text-center">
          <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700">
            <RotateCcw className="mx-auto w-6 h-6 text-primary-400 mb-2" />
            <p className="text-sm font-medium text-dark-1">Refresh</p>
            <p className="text-xs text-dark-500">Try reloading the page</p>
          </div>
          <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700">
            <Search className="mx-auto w-6 h-6 text-green-400 mb-2" />
            <p className="text-sm font-medium text-dark-1">Search</p>
            <p className="text-xs text-dark-500">Find what you need</p>
          </div>
          <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700">
            <Home className="mx-auto w-6 h-6 text-yellow-400 mb-2" />
            <p className="text-sm font-medium text-dark-1">Home</p>
            <p className="text-xs text-dark-500">Start from the beginning</p>
          </div>
        </div>
      </div>
    </div>
  )
}
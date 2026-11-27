import { cn } from '../../lib/utils'

export function LoadingSpinner({ size = 'md', className, ...props }) {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  }

  return (
    <svg
      className={cn('animate-spin text-primary-500', sizeClasses[size], className)}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      {...props}
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  )
}

export function LoadingOverlay({ children, isLoading }) {
  if (!isLoading) return children

  return (
    <div className="relative">
      {children}
      <div className="absolute inset-0 bg-dark-950/80 backdrop-blur-sm flex items-center justify-center z-10">
        <LoadingSpinner size="lg" />
      </div>
    </div>
  )
}

export function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn('animate-pulse bg-dark-700 rounded', className)}
      {...props}
    />
  )
}
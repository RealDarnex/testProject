import { cn } from '../../lib/utils'
import { forwardRef } from 'react'

export const Card = forwardRef(function Card({ className, children, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn('card', className)}
      {...props}
    >
      {children}
    </div>
  )
})

Card.displayName = 'Card'

export const CardHeader = forwardRef(function CardHeader({ className, children, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn('px-6 py-4 border-b border-dark-800', className)}
      {...props}
    >
      {children}
    </div>
  )
})

CardHeader.displayName = 'CardHeader'

export const CardTitle = forwardRef(function CardTitle({ className, children, ...props }, ref) {
  return (
    <h3
      ref={ref}
      className={cn('text-lg font-semibold text-dark-100', className)}
      {...props}
    >
      {children}
    </h3>
  )
})

CardTitle.displayName = 'CardTitle'

export const CardDescription = forwardRef(function CardDescription({ className, children, ...props }, ref) {
  return (
    <p
      ref={ref}
      className={cn('mt-1 text-sm text-dark-400', className)}
      {...props}
    >
      {children}
    </p>
  )
})

CardDescription.displayName = 'CardDescription'

export const CardContent = forwardRef(function CardContent({ className, children, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn('p-6', className)}
      {...props}
    >
      {children}
    </div>
  )
})

CardContent.displayName = 'CardContent'

export const CardFooter = forwardRef(function CardFooter({ className, children, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn('px-6 py-4 border-t border-dark-800 flex items-center gap-3', className)}
      {...props}
    >
      {children}
    </div>
  )
})

CardFooter.displayName = 'CardFooter'

export function LevelCard({ level, onClick, showRank = true, compact = false }) {
  const creator = level.creator || level.author
  const difficulty = level.difficulty || 'medium'
  const isListed = level.status === 'listed'

  return (
    <Card className={cn('card-hover overflow-hidden transition-all', compact && 'p-4', !compact && 'p-0')} onClick={onClick}>
      {!compact && level.thumbnail && (
        <div className="relative aspect-video overflow-hidden bg-dark-800">
          <img
            src={level.thumbnail}
            alt={level.name}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-dark-950/80 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-2">
            <DifficultyBadge difficulty={difficulty} size="sm" />
            {level.pack && <Badge variant="info" size="sm">{level.pack}</Badge>}
            {level.country && <Badge variant="outline" size="sm">{level.country}</Badge>}
          </div>
        </div>
      )}

      <div className={cn('p-4', compact && 'pt-0')}>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-dark-100 truncate">{level.name}</h3>
            <p className="text-sm text-dark-500 truncate">by {creator}</p>
          </div>
          {showRank && level.rank && (
            <div className="flex-shrink-0 w-12 text-center">
              <span className="text-2xl font-bold text-primary-400">#{level.rank}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm text-dark-400">
          {level.id && <span>ID: {level.id}</span>}
          {level.verifier && <span>Verified by {level.verifier}</span>}
          {level.points && <span className="text-primary-400 font-medium">{level.points} pts</span>}
          {level.createdAt && <span>{formatRelativeTime(level.createdAt)}</span>}
        </div>

        {level.description && !compact && (
          <p className="mt-3 text-sm text-dark-500 line-clamp-2">{level.description}</p>
        )}

        {!compact && level.tags?.length && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {level.tags.slice(0, 5).map(tag => (
              <Badge key={tag} variant="outline" size="sm">{tag}</Badge>
            ))}
            {level.tags.length > 5 && (
              <Badge variant="outline" size="sm">+{level.tags.length - 5} more</Badge>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}

import { Badge, DifficultyBadge } from './Badge'
import { formatRelativeTime } from '../../lib/utils'
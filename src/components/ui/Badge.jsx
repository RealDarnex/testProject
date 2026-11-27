import { cn } from '../../lib/utils'

const variants = {
  default: 'badge bg-dark-700 text-dark-300 border border-dark-600',
  primary: 'badge-primary',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  info: 'badge-info',
  outline: 'badge border border-dark-600 text-dark-400 hover:border-dark-500 hover:text-dark-200',
}

const sizes = {
  sm: 'px-2 py-0.5 text-[10px]',
  md: 'px-2.5 py-0.5 text-xs',
  lg: 'px-3 py-1 text-sm',
}

export function Badge({ children, variant = 'default', size = 'md', className, ...props }) {
  return (
    <span
      className={cn(variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </span>
  )
}

export function RoleBadge({ role, className }) {
  const roleStyles = {
    owner: 'bg-gradient-to-r from-yellow-500 to-orange-500 text-yellow-50 border-yellow-500/30',
    admin: 'bg-red-500/20 text-red-300 border-red-500/30',
    moderator: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    user: 'bg-dark-700 text-dark-300 border-dark-600',
    verified: 'bg-green-500/20 text-green-300 border-green-500/30',
  }

  const icons = {
    owner: '★',
    admin: '◆',
    moderator: '●',
    user: '',
    verified: '✓',
  }

  return (
    <Badge variant="default" className={cn(roleStyles[role] || roleStyles.user, className)}>
      {icons[role] && <span aria-hidden="true">{icons[role]}</span>}
      {role.charAt(0).toUpperCase() + role.slice(1)}
    </Badge>
  )
}

export function StatusBadge({ status, className }) {
  const statusStyles = {
    pending: 'badge-warning',
    approved: 'badge-success',
    rejected: 'badge-danger',
    'under review': 'badge-info',
    'needs changes': 'badge-warning',
    listed: 'badge-success',
    unlisted: 'badge-danger',
    verified: 'badge-success',
    unverified: 'badge-warning',
    disputed: 'badge-danger',
  }

  return (
    <Badge variant="default" className={cn(statusStyles[status] || 'badge', className)}>
      {status}
    </Badge>
  )
}

export function DifficultyBadge({ difficulty, className }) {
  const diffStyles = {
    easy: 'bg-green-500/20 text-green-300 border-green-500/30',
    medium: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    hard: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
    extreme: 'bg-red-500/20 text-red-300 border-red-500/30',
    insane: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    impossible: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white border-purple-500/30',
  }

  return (
    <Badge variant="default" className={cn(diffStyles[difficulty] || diffStyles.medium, className)}>
      {difficulty}
    </Badge>
  )
}
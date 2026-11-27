import { clsx } from 'clsx'

interface CardProps {
  children: React.ReactNode
  className?: string
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={clsx('bg-white rounded-xl shadow-sm border border-slate-200 p-6', className)}>
      {children}
    </div>
  )
}

interface StatusBadgeProps {
  status: string
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const styles: Record<string, string> = {
    DEFICIT: 'bg-red-100 text-red-700 border border-red-200',
    HEALTHY: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
    SURPLUS: 'bg-amber-100 text-amber-700 border border-amber-200',
  }
  return (
    <span className={clsx('px-2.5 py-0.5 rounded-full text-xs font-semibold', styles[status] ?? 'bg-slate-100 text-slate-600')}>
      {status}
    </span>
  )
}

interface BloodGroupBadgeProps {
  group: string
}

export function BloodGroupBadge({ group }: BloodGroupBadgeProps) {
  return (
    <span className="bg-red-600 text-white px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide">
      {group}
    </span>
  )
}

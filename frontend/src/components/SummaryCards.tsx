import { Droplets, Hospital, TrendingUp, ArrowLeftRight } from 'lucide-react'
import { Card } from './ui'
import type { DashboardSummary } from '../types'

interface SummaryCardsProps {
  summary: DashboardSummary | null
  loading: boolean
}

export function SummaryCards({ summary, loading }: SummaryCardsProps) {
  const cards = [
    {
      label: 'Total Units Available',
      value: summary?.total_units_available ?? '—',
      icon: Droplets,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      bgLight: 'bg-blue-50',
    },
    {
      label: 'Banks in Shortage',
      value: summary?.banks_in_shortage ?? '—',
      icon: Hospital,
      color: 'bg-red-500',
      textColor: 'text-red-600',
      bgLight: 'bg-red-50',
    },
    {
      label: 'Surplus Units Ready',
      value: summary?.surplus_units_ready ?? '—',
      icon: TrendingUp,
      color: 'bg-emerald-500',
      textColor: 'text-emerald-600',
      bgLight: 'bg-emerald-50',
    },
    {
      label: 'Pending Transfers',
      value: summary?.pending_recommendations ?? '—',
      icon: ArrowLeftRight,
      color: 'bg-amber-500',
      textColor: 'text-amber-600',
      bgLight: 'bg-amber-50',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(({ label, value, icon: Icon, textColor, bgLight }) => (
        <Card key={label} className="flex items-start gap-4">
          <div className={`${bgLight} rounded-lg p-3`}>
            <Icon className={`w-5 h-5 ${textColor}`} />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">{label}</p>
            <p className={`text-3xl font-bold mt-0.5 ${textColor}`}>
              {loading ? <span className="text-slate-300">…</span> : value}
            </p>
          </div>
        </Card>
      ))}
    </div>
  )
}

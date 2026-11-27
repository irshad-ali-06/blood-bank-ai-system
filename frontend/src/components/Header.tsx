import { Droplets, Activity, AlertCircle, CheckCircle } from 'lucide-react'
import type { DashboardSummary, HealthResponse } from '../types'

interface HeaderProps {
  health: HealthResponse | null
  summary: DashboardSummary | null
}

export function Header({ health, summary }: HeaderProps) {
  const now = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

  return (
    <header className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shadow-lg">
      <div className="flex items-center gap-3">
        <div className="bg-red-600 rounded-xl p-2.5">
          <Droplets className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight">BloodAI</h1>
          <p className="text-slate-400 text-xs">Multi-Bank Inventory Prediction System</p>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-6 text-sm">
        <span className="text-slate-300">{now}</span>

        <div className="flex items-center gap-2">
          {health?.database_connected ? (
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400" />
          )}
          <span className={health?.database_connected ? 'text-emerald-300' : 'text-red-300'}>
            Database {health?.database_connected ? 'Connected' : 'Offline'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {health?.model_loaded ? (
            <Activity className="w-4 h-4 text-teal-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-400" />
          )}
          <span className={health?.model_loaded ? 'text-teal-300' : 'text-amber-300'}>
            {health?.model_loaded
              ? `AI Model Active${summary?.model_mae ? ` (MAE ${summary.model_mae})` : ''}`
              : 'AI Model Offline'}
          </span>
        </div>
      </div>
    </header>
  )
}

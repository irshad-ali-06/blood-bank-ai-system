import { useState } from 'react'
import { clsx } from 'clsx'
import { ArrowRight, MapPin, RefreshCw, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react'
import { Card, BloodGroupBadge } from './ui'
import type { DashboardSummary, PredictionResponse, TransferRecommendation } from '../types'
import { api } from '../services/api'

interface RecommendationsProps {
  recommendations: TransferRecommendation[]
  predictions: PredictionResponse[]
  summary: DashboardSummary | null
  loading: boolean
  error: string | null
  onRefresh: () => void
  onNotify: (msg: string, type: 'success' | 'error') => void
}

export function Recommendations({
  recommendations,
  predictions,
  summary,
  loading,
  error,
  onRefresh,
  onNotify,
}: RecommendationsProps) {
  const [approving, setApproving] = useState<string | null>(null)
  const [approved, setApproved] = useState<Set<string>>(new Set())

  const deficits = predictions.filter(p => p.status === 'DEFICIT')
  const hasDeficits = deficits.length > 0 || (summary?.banks_in_shortage ?? 0) > 0
  const statusKnown = summary !== null || predictions.length > 0

  const coveredPairs = new Set(
    recommendations.map(r => `${r.receiver_hospital}::${r.blood_group}`)
  )
  const uncoveredDeficits = deficits.filter(
    d => !coveredPairs.has(`${d.hospital_name}::${d.blood_group}`)
  )

  const approve = async (rec: TransferRecommendation) => {
    setApproving(rec.id)
    try {
      await api.transfers.approve(
        rec.donor_hospital,
        rec.receiver_hospital,
        rec.blood_group,
        rec.units_to_transfer
      )
      setApproved(prev => new Set([...prev, rec.id]))
      onNotify(
        `Transferred ${rec.units_to_transfer} units of ${rec.blood_group} from ${rec.donor_hospital} to ${rec.receiver_hospital}.`,
        'success'
      )
      onRefresh()
    } catch (e: any) {
      onNotify(e.message ?? 'Transfer failed.', 'error')
    } finally {
      setApproving(null)
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Redistribution Recommendations</h2>
          <p className="text-sm text-slate-500">AI-generated transfer suggestions</p>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={clsx('w-4 h-4', loading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Unable to load redistribution recommendations</p>
            <p className="text-xs mt-1 text-red-600">{error}</p>
          </div>
        </div>
      )}

      {!error && loading && recommendations.length === 0 && (
        <div className="text-center py-10 text-slate-400">
          <RefreshCw className="w-8 h-8 mx-auto mb-2 animate-spin opacity-50" />
          <p className="text-sm">Evaluating hospital inventory and demand…</p>
        </div>
      )}

      {!error && !loading && recommendations.length === 0 && hasDeficits && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-900">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-sm">
                Shortage detected, but no eligible surplus donor is currently available.
              </p>
              <p className="text-xs text-amber-800 mt-1">
                Transfers require a donor hospital with the exact same blood group and more than 5 surplus units above predicted 7-day demand.
              </p>
              {deficits.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {deficits.map(d => (
                    <span
                      key={`${d.hospital_name}-${d.blood_group}`}
                      className="inline-flex items-center gap-1.5 bg-white border border-amber-200 rounded-lg px-2.5 py-1 text-xs text-slate-700"
                    >
                      <BloodGroupBadge group={d.blood_group} />
                      <span>{d.hospital_name}</span>
                      <strong className="text-red-600">({Math.round(d.net_gap)} units)</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!error && !loading && recommendations.length === 0 && !hasDeficits && statusKnown && (
        <div className="text-center py-10 text-slate-400">
          <CheckCircle className="w-12 h-12 mx-auto mb-2 opacity-30 text-emerald-400" />
          <p className="font-medium text-slate-500">All hospitals are balanced. No transfers needed.</p>
        </div>
      )}

      <div className="space-y-4">
        {recommendations.map(rec => {
          const isApproved = approved.has(rec.id)
          const isApproving = approving === rec.id

          return (
            <div
              key={rec.id}
              className={clsx(
                'rounded-xl border p-5 transition-all',
                isApproved
                  ? 'border-emerald-200 bg-emerald-50'
                  : 'border-red-200 bg-red-50'
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                    <span className="text-sm font-semibold text-red-700">
                      Shortage at {rec.receiver_hospital}
                    </span>
                    <BloodGroupBadge group={rec.blood_group} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700 font-medium">
                    <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg">{rec.donor_hospital}</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                    <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg">{rec.receiver_hospital}</span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                    <span>Transfer: <strong className="text-slate-700">{rec.units_to_transfer} units</strong></span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Distance: <strong className="text-slate-700">{rec.distance_km} km</strong>
                    </span>
                    <span>Donor Stock: <strong className="text-slate-700">{rec.donor_current_stock}</strong></span>
                    <span>Receiver Stock: <strong className="text-slate-700">{rec.receiver_current_stock}</strong></span>
                    <span>Predicted Demand: <strong className="text-red-600">{Math.round(rec.predicted_demand)}</strong></span>
                    <span>Net Gap: <strong className="text-red-600">{Math.round(rec.net_gap)}</strong></span>
                  </div>
                </div>

                <div className="shrink-0">
                  {isApproved ? (
                    <span className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-100 text-emerald-700 text-sm font-medium">
                      <CheckCircle className="w-4 h-4" /> Approved
                    </span>
                  ) : (
                    <button
                      onClick={() => approve(rec)}
                      disabled={isApproving}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
                    >
                      {isApproving ? 'Processing…' : 'Approve & Transfer'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {!error && recommendations.length > 0 && uncoveredDeficits.length > 0 && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Additional shortages without an eligible surplus donor:{' '}
            {uncoveredDeficits
              .map(d => `${d.blood_group} at ${d.hospital_name} (${Math.round(d.net_gap)} units)`)
              .join(', ')}
            .
          </span>
        </div>
      )}
    </Card>
  )
}

import { RefreshCw, ArrowRight } from 'lucide-react'
import { clsx } from 'clsx'
import { Card, BloodGroupBadge } from './ui'
import type { TransferHistoryItem } from '../types'

interface TransferHistoryProps {
  history: TransferHistoryItem[]
  loading: boolean
  onRefresh: () => void
}

export function TransferHistory({ history, loading, onRefresh }: TransferHistoryProps) {
  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Transfer History</h2>
          <p className="text-sm text-slate-500">All completed transfer transactions</p>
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

      {history.length === 0 && !loading ? (
        <div className="text-center py-10 text-slate-400">
          <p>No transfer history yet.</p>
          <p className="text-sm">Approve a recommendation to see it here.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 pr-3 font-semibold text-slate-600">#</th>
                <th className="text-left py-2 pr-3 font-semibold text-slate-600">Donor → Receiver</th>
                <th className="text-center py-2 px-3 font-semibold text-slate-600">Group</th>
                <th className="text-center py-2 px-3 font-semibold text-slate-600">Units</th>
                <th className="text-center py-2 px-3 font-semibold text-slate-600">Distance</th>
                <th className="text-left py-2 pl-3 font-semibold text-slate-600">Date & Time</th>
                <th className="text-center py-2 px-3 font-semibold text-slate-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-3 text-slate-400 font-mono text-xs">{idx + 1}</td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                      <span className="max-w-[120px] truncate" title={item.donor_hospital}>{item.donor_hospital}</span>
                      <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="max-w-[120px] truncate" title={item.receiver_hospital}>{item.receiver_hospital}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <BloodGroupBadge group={item.blood_group} />
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-slate-700">{item.units_transferred}</td>
                  <td className="py-3 px-3 text-center text-slate-500">{item.distance_km} km</td>
                  <td className="py-3 pl-3 text-slate-500 text-xs whitespace-nowrap">
                    {new Date(item.timestamp).toLocaleString('en-IN', {
                      day: '2-digit', month: 'short', year: 'numeric',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-xs font-semibold capitalize">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

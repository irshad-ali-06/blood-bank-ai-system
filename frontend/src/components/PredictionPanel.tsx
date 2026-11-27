import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Brain, Zap } from 'lucide-react'
import { Card, StatusBadge } from './ui'
import type { PredictionResponse } from '../types'
import { HOSPITALS, BLOOD_GROUPS } from '../types'
import { api } from '../services/api'

interface PredictionPanelProps {
  onNotify: (msg: string, type: 'success' | 'error') => void
  refreshKey?: number
}

export function PredictionPanel({ onNotify, refreshKey = 0 }: PredictionPanelProps) {
  const [hospital, setHospital] = useState(HOSPITALS[0])
  const [bloodGroup, setBloodGroup] = useState(BLOOD_GROUPS[0])
  const [result, setResult] = useState<PredictionResponse | null>(null)
  const [loading, setLoading] = useState(false)

  const predict = async (targetHospital = hospital, targetGroup = bloodGroup) => {
    setLoading(true)
    try {
      const r = await api.predictions.predict(targetHospital, targetGroup)
      setResult(r)
    } catch (e: any) {
      onNotify(e.message ?? 'Prediction failed.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (result && refreshKey > 0) {
      predict(result.hospital_name as typeof HOSPITALS[number], result.blood_group as typeof BLOOD_GROUPS[number])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey])

  const chartData = result
    ? [
        { name: 'Current Stock', value: result.current_stock, fill: '#3b82f6' },
        { name: 'Predicted 7-Day Demand', value: Math.round(result.predicted_demand_7_days), fill: '#f59e0b' },
      ]
    : []

  return (
    <Card>
      <div className="flex items-center gap-2 mb-4">
        <Brain className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-slate-800">AI Demand Prediction</h2>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-500 mb-1">Hospital</label>
          <select
            value={hospital}
            onChange={e => setHospital(e.target.value as any)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            {HOSPITALS.map(h => <option key={h}>{h}</option>)}
          </select>
        </div>

        <div className="w-32">
          <label className="block text-xs font-medium text-slate-500 mb-1">Blood Group</label>
          <select
            value={bloodGroup}
            onChange={e => setBloodGroup(e.target.value as any)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            {BLOOD_GROUPS.map(g => <option key={g}>{g}</option>)}
          </select>
        </div>

        <div className="flex items-end">
          <button
            onClick={() => predict()}
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            <Zap className="w-4 h-4" />
            {loading ? 'Predicting…' : 'Predict Next 7 Days'}
          </button>
        </div>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-blue-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Current Stock</p>
              <p className="text-2xl font-bold text-blue-700">{result.current_stock}</p>
              <p className="text-xs text-slate-400">units</p>
            </div>
            <div className="bg-amber-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">7-Day Demand</p>
              <p className="text-2xl font-bold text-amber-700">{Math.round(result.predicted_demand_7_days)}</p>
              <p className="text-xs text-slate-400">units</p>
            </div>
            <div className={`rounded-lg p-3 ${result.net_gap >= 0 ? 'bg-emerald-50' : 'bg-red-50'}`}>
              <p className="text-xs text-slate-500">Net Gap</p>
              <p className={`text-2xl font-bold ${result.net_gap >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                {result.net_gap > 0 ? '+' : ''}{Math.round(result.net_gap)}
              </p>
              <p className="text-xs text-slate-400">units</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3 flex flex-col justify-between">
              <p className="text-xs text-slate-500">Status</p>
              <StatusBadge status={result.status} />
            </div>
          </div>

          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barCategoryGap="40%">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <rect key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {!result && !loading && (
        <div className="text-center py-10 text-slate-400">
          <Brain className="w-12 h-12 mx-auto mb-2 opacity-30" />
          <p>Select a hospital and blood group, then click Predict.</p>
        </div>
      )}
    </Card>
  )
}

import { useState } from 'react'
import { clsx } from 'clsx'
import { RefreshCw, Edit3, Check, X } from 'lucide-react'
import { Card, BloodGroupBadge } from './ui'
import type { InventoryItem } from '../types'
import { HOSPITALS, BLOOD_GROUPS } from '../types'
import { api } from '../services/api'

interface InventoryTableProps {
  inventory: InventoryItem[]
  loading: boolean
  onRefresh: () => void
  onNotify: (msg: string, type: 'success' | 'error') => void
}

function getStatus(units: number, predicted?: number): 'DEFICIT' | 'HEALTHY' | 'SURPLUS' {
  // Simple display classification based on stock level
  if (units <= 5) return 'DEFICIT'
  if (units >= 30) return 'SURPLUS'
  return 'HEALTHY'
}

function cellStyle(units: number) {
  if (units <= 5) return 'bg-red-50 text-red-700 border-red-200'
  if (units >= 30) return 'bg-amber-50 text-amber-700 border-amber-200'
  return 'bg-emerald-50 text-emerald-700 border-emerald-200'
}

export function InventoryTable({ inventory, loading, onRefresh, onNotify }: InventoryTableProps) {
  const [editing, setEditing] = useState<{ hospital: string; bg: string } | null>(null)
  const [editValue, setEditValue] = useState('')
  const [saving, setSaving] = useState(false)

  const getUnits = (hospital: string, bg: string) =>
    inventory.find(r => r.hospital_name === hospital && r.blood_group === bg)?.available_units ?? 0

  const startEdit = (hospital: string, bg: string) => {
    setEditing({ hospital, bg })
    setEditValue(String(getUnits(hospital, bg)))
  }

  const cancelEdit = () => setEditing(null)

  const saveEdit = async () => {
    if (!editing) return
    const val = parseInt(editValue, 10)
    if (isNaN(val) || val < 0) {
      onNotify('Enter a valid non-negative number.', 'error')
      return
    }
    setSaving(true)
    try {
      await api.inventory.update(editing.hospital, editing.bg, val)
      onNotify(`Updated ${editing.bg} at ${editing.hospital} to ${val} units.`, 'success')
      setEditing(null)
      onRefresh()
    } catch (e: any) {
      onNotify(e.message ?? 'Update failed.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Live Inventory</h2>
          <p className="text-sm text-slate-500">Stock levels across all hospitals</p>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={clsx('w-4 h-4', loading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="text-left py-3 pr-4 font-semibold text-slate-600">Hospital</th>
              {BLOOD_GROUPS.map(bg => (
                <th key={bg} className="text-center py-3 px-3 font-semibold text-slate-600">
                  <BloodGroupBadge group={bg} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {HOSPITALS.map(hospital => (
              <tr key={hospital} className="hover:bg-slate-50 transition-colors">
                <td className="py-3 pr-4 font-medium text-slate-700 whitespace-nowrap">{hospital}</td>
                {BLOOD_GROUPS.map(bg => {
                  const units = getUnits(hospital, bg)
                  const isEditing = editing?.hospital === hospital && editing?.bg === bg
                  return (
                    <td key={bg} className="text-center py-2 px-2">
                      {isEditing ? (
                        <div className="flex items-center gap-1 justify-center">
                          <input
                            type="number"
                            value={editValue}
                            onChange={e => setEditValue(e.target.value)}
                            className="w-16 border border-blue-400 rounded px-1 py-0.5 text-center text-sm focus:outline-none"
                            min={0}
                            autoFocus
                          />
                          <button onClick={saveEdit} disabled={saving} className="text-emerald-600 hover:text-emerald-700">
                            <Check className="w-4 h-4" />
                          </button>
                          <button onClick={cancelEdit} className="text-red-500 hover:text-red-600">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startEdit(hospital, bg)}
                          className={clsx(
                            'inline-flex items-center gap-1 px-3 py-1 rounded-lg border font-semibold transition-all hover:opacity-80 cursor-pointer',
                            cellStyle(units)
                          )}
                          title="Click to edit"
                        >
                          {units}
                          <Edit3 className="w-3 h-3 opacity-50" />
                        </button>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-200 inline-block" /> ≤5 units (Shortage)</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-200 inline-block" /> 6–29 units (Healthy)</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-200 inline-block" /> ≥30 units (Surplus)</span>
        <span className="ml-auto italic">Click any cell to update stock.</span>
      </div>
    </Card>
  )
}

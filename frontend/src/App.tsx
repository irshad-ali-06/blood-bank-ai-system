import { useState, useEffect, useCallback } from 'react'
import { Header } from './components/Header'
import { Sidebar, type Section } from './components/Sidebar'
import { SummaryCards } from './components/SummaryCards'
import { InventoryTable } from './components/InventoryTable'
import { PredictionPanel } from './components/PredictionPanel'
import { Recommendations } from './components/Recommendations'
import { TransferHistory } from './components/TransferHistory'
import { ToastContainer, useToast } from './components/Toast'
import { api } from './services/api'
import type {
  DashboardSummary,
  HealthResponse,
  InventoryItem,
  PredictionResponse,
  TransferRecommendation,
  TransferHistoryItem,
} from './types'

export default function App() {
  const [section, setSection] = useState<Section>('dashboard')
  const { toasts, notify, remove } = useToast()

  // Data state
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [predictions, setPredictions] = useState<PredictionResponse[]>([])
  const [recommendations, setRecommendations] = useState<TransferRecommendation[]>([])
  const [history, setHistory] = useState<TransferHistoryItem[]>([])

  // Loading & error state
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [loadingInventory, setLoadingInventory] = useState(false)
  const [loadingRecs, setLoadingRecs] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [recsError, setRecsError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const fetchHealth = useCallback(async () => {
    try { setHealth(await api.health()) } catch { /* handled by indicator */ }
  }, [])

  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true)
    try { setSummary(await api.dashboard()) } catch { /* handled below */ } finally { setLoadingSummary(false) }
  }, [])

  const fetchInventory = useCallback(async () => {
    setLoadingInventory(true)
    try { setInventory(await api.inventory.list()) } catch { /* silent */ } finally { setLoadingInventory(false) }
  }, [])

  const fetchPredictions = useCallback(async () => {
    try { setPredictions(await api.predictions.all()) } catch { /* silent */ }
  }, [])

  const fetchRecs = useCallback(async () => {
    setLoadingRecs(true)
    setRecsError(null)
    try {
      setRecommendations(await api.transfers.recommendations())
    } catch (e: any) {
      setRecsError(e?.message ?? 'Failed to load recommendations.')
    } finally {
      setLoadingRecs(false)
    }
  }, [])

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true)
    try { setHistory(await api.transfers.history()) } catch { /* silent */ } finally { setLoadingHistory(false) }
  }, [])

  const refreshAll = useCallback(() => {
    fetchHealth()
    fetchSummary()
    fetchInventory()
    fetchPredictions()
    fetchRecs()
    fetchHistory()
    setRefreshKey(k => k + 1)
  }, [fetchHealth, fetchSummary, fetchInventory, fetchPredictions, fetchRecs, fetchHistory])

  useEffect(() => { refreshAll() }, [refreshAll])

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header health={health} summary={summary} />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar active={section} onChange={setSection} />

        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">

            {/* Always show summary cards */}
            <SummaryCards summary={summary} loading={loadingSummary} />

            {/* Dashboard overview */}
            {section === 'dashboard' && (
              <>
                <InventoryTable
                  inventory={inventory}
                  loading={loadingInventory}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <PredictionPanel onNotify={notify} refreshKey={refreshKey} />
                  <Recommendations
                    recommendations={recommendations}
                    predictions={predictions}
                    summary={summary}
                    loading={loadingRecs}
                    error={recsError}
                    onRefresh={refreshAll}
                    onNotify={notify}
                  />
                </div>
              </>
            )}

            {section === 'inventory' && (
              <InventoryTable
                inventory={inventory}
                loading={loadingInventory}
                onRefresh={refreshAll}
                onNotify={notify}
              />
            )}

            {section === 'predictions' && (
              <PredictionPanel onNotify={notify} refreshKey={refreshKey} />
            )}

            {section === 'recommendations' && (
              <Recommendations
                recommendations={recommendations}
                predictions={predictions}
                summary={summary}
                loading={loadingRecs}
                error={recsError}
                onRefresh={refreshAll}
                onNotify={notify}
              />
            )}

            {section === 'history' && (
              <TransferHistory
                history={history}
                loading={loadingHistory}
                onRefresh={fetchHistory}
              />
            )}
          </div>
        </main>
      </div>

      <ToastContainer toasts={toasts} onRemove={remove} />
    </div>
  )
}

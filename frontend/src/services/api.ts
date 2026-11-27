import type {
  DashboardSummary,
  HealthResponse,
  InventoryItem,
  PredictionResponse,
  TransferHistoryItem,
  TransferRecommendation,
} from '../types'

const BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL ?? ''

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${BASE_URL}${path}`
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body?.detail ?? `HTTP ${res.status}: ${res.statusText}`)
  }
  return res.json() as Promise<T>
}

export const api = {
  health: () => request<HealthResponse>('/api/health'),

  dashboard: () => request<DashboardSummary>('/api/dashboard/summary'),

  inventory: {
    list: () => request<InventoryItem[]>('/api/inventory'),
    update: (hospital_name: string, blood_group: string, available_units: number) =>
      request<InventoryItem>('/api/inventory/update', {
        method: 'PUT',
        body: JSON.stringify({ hospital_name, blood_group, available_units }),
      }),
  },

  predictions: {
    all: () => request<PredictionResponse[]>('/api/predictions'),
    predict: (hospital_name: string, blood_group: string) =>
      request<PredictionResponse>('/api/predictions/predict', {
        method: 'POST',
        body: JSON.stringify({ hospital_name, blood_group }),
      }),
  },

  transfers: {
    recommendations: () => request<TransferRecommendation[]>('/api/transfers/recommendations'),
    approve: (
      donor_hospital: string,
      receiver_hospital: string,
      blood_group: string,
      units_to_transfer: number
    ) =>
      request('/api/transfers/approve', {
        method: 'POST',
        body: JSON.stringify({ donor_hospital, receiver_hospital, blood_group, units_to_transfer }),
      }),
    history: () => request<TransferHistoryItem[]>('/api/transfers/history'),
  },
}
